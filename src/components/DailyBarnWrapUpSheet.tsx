/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The calm "Today's Wrap-Up" sheet: what was logged today, what slipped to
 * tomorrow, and one Back Up Now button. Opening it changes nothing.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * WO-84 lazy sheet. Loaded on demand by `TodaysWrapUpLauncher` through dynamic `import()` and kept
 * out of the service-worker precache in vite.config.ts. The summary is built read-only from the
 * species data already on the dashboard; the one button calls the existing `saveBackupNowAction`.
 * Escape closes the dialog and focus returns to the opener button.
 */
import { useId, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useAccessibleDialog } from '@utils/useAccessibleDialog';
import { saveBackupNowAction } from '../app/backupNowAction';
import {
  buildDailyBarnWrapUp,
  MAX_ITEMS_PER_GROUP,
  type DailyBarnWrapUpGroup,
} from '../domain/dailyBarnWrapUp';
import type { SpeciesDashboardState } from './speciesDashboard/useSpeciesDashboardState';
import type { WorkspaceRoute } from '../hooks/workspaceStore/storeFacades';

export interface DailyBarnWrapUpSheetProps {
  state: SpeciesDashboardState;
  onClose: () => void;
  onNavigate?: (route: WorkspaceRoute) => void;
}

const YMD_PREFIX = /^(\d{4})-(\d{2})-(\d{2})/;

function utcDayKey(value: string | undefined): string | null {
  if (typeof value !== 'string') return null;
  const match = YMD_PREFIX.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function WrapUpGroupBlock({
  label,
  group,
  emptyText,
}: {
  label: string;
  group: DailyBarnWrapUpGroup;
  emptyText: string;
}) {
  return (
    <section className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-1">
      <h3 className="text-sm font-semibold text-[var(--workspace-ink)] flex items-center justify-between gap-2">
        <span>{label}</span>
        <span className="text-xs text-[var(--workspace-muted)]">{group.count}</span>
      </h3>
      {group.count === 0 ? (
        <p className="text-xs text-[var(--workspace-muted)]">{emptyText}</p>
      ) : (
        <>
          <ul className="list-disc pl-5 text-xs text-[var(--workspace-ink)] space-y-0.5">
            {group.items.map((item, index) => (
              <li key={`${item}-${index}`}>{item}</li>
            ))}
          </ul>
          {group.moreCount > 0 && (
            <p className="text-xs text-[var(--workspace-muted)]">+{group.moreCount} more</p>
          )}
        </>
      )}
    </section>
  );
}

export default function DailyBarnWrapUpSheet({
  state,
  onClose,
  onNavigate,
}: DailyBarnWrapUpSheetProps) {
  const { today: todayIso, activeData, snapshot: liveSnapshot, store, visibleBlockIds } = state;
  const { animals, tasks, breedings, careLogs } = activeData;
  const titleId = useId();
  const dialogRef = useAccessibleDialog<HTMLDivElement>({ isOpen: true, onClose });
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupStatus, setBackupStatus] = useState('');
  const [backupError, setBackupError] = useState('');

  const wrapUp = useMemo(
    () =>
      buildDailyBarnWrapUp({
        todayIso,
        animals,
        tasks,
        breedings,
        careEntries: careLogs,
        weightLogs: careLogs.filter((log) => log.type === 'Weight Check'),
      }),
    [todayIso, animals, tasks, breedings, careLogs]
  );

  const slippedTasks = useMemo(() => {
    const todayKey = utcDayKey(todayIso);
    if (!todayKey) return [];
    const items: Array<{ id: string; title: string }> = [];
    for (const task of tasks) {
      if (task.completed) continue;
      const dueKey = utcDayKey(task.dueDateIso);
      if (!dueKey || dueKey >= todayKey) continue;
      items.push({
        id: task.id,
        title: (task.title || 'Open task').trim(),
      });
      if (items.length >= MAX_ITEMS_PER_GROUP) break;
    }
    return items;
  }, [tasks, todayIso]);

  const handleOpenSlippedTask = (taskId: string) => {
    store.setHighlightedTaskId(taskId);
    onClose();
    if (!visibleBlockIds.includes('tasks') && onNavigate) {
      onNavigate('tasks');
      return;
    }
    requestAnimationFrame(() => {
      document.getElementById(`pedigree-task-${taskId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  };

  const handleBackupNow = async () => {
    if (backupBusy) return;
    setBackupBusy(true);
    setBackupError('');
    setBackupStatus('');
    try {
      const result = await saveBackupNowAction({
        liveSnapshot,
        hydrateSnapshotForExport: () => store.hydrateSnapshotForExport(liveSnapshot),
      });
      setBackupStatus(
        `Saved full .JSON backup ${result.filename} (${result.animals} animal${result.animals === 1 ? '' : 's'}, ${result.photos} photo${result.photos === 1 ? '' : 's'}).`
      );
    } catch (error) {
      // The failure is shown to the keeper in this sheet's error line.
      setBackupError(
        error instanceof Error && error.message
          ? error.message
          : 'Could not save a workspace backup.'
      );
    } finally {
      setBackupBusy(false);
    }
  };

  const { weights, tasksCompleted, breedings: breedingGroup, treatments } = wrapUp.loggedToday;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-[var(--workspace-border)] bg-[var(--workspace-surface)] text-[var(--workspace-ink)] p-4 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 id={titleId} className="font-display text-lg font-semibold">
              Today's Wrap-Up
            </h2>
            <p className="text-xs text-[var(--workspace-muted)]">
              A calm look at what was logged today and what slipped to tomorrow.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Today's Wrap-Up"
            className="min-h-11 min-w-11 px-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] text-xs font-semibold shrink-0"
          >
            Close
          </button>
        </div>

        {wrapUp.isQuietDay ? (
          <p className="text-sm text-[var(--workspace-muted)]">Quiet day in the barn</p>
        ) : (
          <div className="space-y-3">
            <WrapUpGroupBlock
              label="Weights"
              group={weights}
              emptyText="No weights logged today."
            />
            <WrapUpGroupBlock
              label="Tasks completed"
              group={tasksCompleted}
              emptyText="No tasks completed today."
            />
            <WrapUpGroupBlock
              label="Breedings & births"
              group={breedingGroup}
              emptyText="No breedings or births today."
            />
            <WrapUpGroupBlock
              label="Treatments"
              group={treatments}
              emptyText="No treatments logged today."
            />
          </div>
        )}

        <section className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2">
          <h3 className="text-sm font-semibold text-[var(--workspace-ink)] flex items-center justify-between gap-2">
            <span>Slipped to tomorrow</span>
            <span className="text-xs text-[var(--workspace-muted)]">
              {wrapUp.slippedToTomorrow.count}
            </span>
          </h3>
          {slippedTasks.length === 0 ? (
            <p className="text-xs text-[var(--workspace-muted)]">Nothing slipped to tomorrow.</p>
          ) : (
            <>
              <ul className="space-y-1.5">
                {slippedTasks.map((task) => (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => handleOpenSlippedTask(task.id)}
                      className="w-full min-h-11 px-3 py-2 rounded-lg border border-[var(--workspace-border)] bg-[var(--workspace-surface)] hover:bg-[var(--workspace-subtle)] text-left text-xs font-medium text-[var(--workspace-ink)] flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
                    >
                      <span className="min-w-0 break-words">{task.title}</span>
                      <ChevronRight
                        className="w-4 h-4 text-[var(--workspace-muted)] shrink-0"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
              {wrapUp.slippedToTomorrow.moreCount > 0 && (
                <p className="text-xs text-[var(--workspace-muted)]">
                  +{wrapUp.slippedToTomorrow.moreCount} more
                </p>
              )}
            </>
          )}
        </section>

        <section className="rounded-xl border border-[var(--workspace-border)] bg-[var(--workspace-canvas)] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[var(--workspace-ink)]">Save a backup</h3>
              <p className="text-xs text-[var(--workspace-muted)]">
                One press saves a full workspace backup (.JSON) with all records and embedded photos on this device. For a .ZIP archive with separate photo files and CSVs, use Import / Export.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleBackupNow()}
              disabled={backupBusy}
              className="min-h-11 min-w-11 px-4 py-2 rounded-xl bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--workspace-sage)]"
            >
              {backupBusy ? 'Backing Up…' : 'Back Up Now'}
            </button>
          </div>
          {backupStatus && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-[var(--workspace-ink)]"
            >
              {backupStatus}
            </p>
          )}
          {backupError && (
            <p role="alert" className="text-xs font-medium text-[var(--workspace-terracotta)]">
              {backupError}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
