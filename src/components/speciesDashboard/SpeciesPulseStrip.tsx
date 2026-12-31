/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The four-number pulse strip and the row of shortcut cards at the top of the
 * species hub. It moved out of the screen so the screen reads as sections instead of 500 lines of
 * tiles, and it looks and behaves exactly as it did.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational section of `SpeciesDashboardScreen`, lifted out verbatim. It reads no store and makes
 * no decisions: every number, route gate input and callback arrives as a prop, and the markup — class
 * names, ids, route gates included — is the same markup the screen rendered
 * inline. Keep it that way when editing: a new decision belongs in the screen, a new tile belongs here.
 */
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  DollarSign,
  Gavel,
  HeartPulse,
  Package,
  StickyNote,
  Users,
} from 'lucide-react';
import { isAppRouteEnabled } from '@app/ModuleHider';
import type {
  Animal,
  BreedingRecord,
  CageLocation,
  ShowEvent,
  SpeciesProfile,
  WorkspaceSettings,
} from '../../domain/models';
import type { ActiveSpeciesData, WorkspaceRoute } from '../../hooks/workspaceStore/storeFacades';
import type { evaluateCrmFollowUpReminders } from '@askkim/pedigree-crm/clientCrm';
import type { evaluateFeedInventorySummary } from '@askkim/pedigree-feed/feedInventory';

const SHARED_CELL_CLASS =
  'grow shrink-0 min-h-11 px-1 sm:px-2.5 py-1 rounded-lg flex items-center justify-between gap-0.5 sm:gap-1.5 text-left hover:bg-[var(--workspace-subtle)] focus-visible:outline-2 focus-visible:outline-[var(--workspace-sage)] transition-colors';
const SHARED_LABEL_CLASS = 'text-[11px] text-[var(--workspace-muted)] whitespace-nowrap';
const SHARED_VALUE_CLASS = 'font-mono text-xs font-semibold tabular-nums whitespace-nowrap';
const SHARED_CLASS_5 = 'w-4 h-4 text-[var(--workspace-sage)] shrink-0';

const SPECIES_PULSE_ACTION_CLASS =
  'bg-[var(--workspace-surface)] border border-[var(--workspace-border)] hover:border-[var(--workspace-sage)] hover:bg-[var(--workspace-subtle)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors';
const SPECIES_PULSE_ICON_CLASS =
  'w-7 h-7 rounded-lg bg-[var(--workspace-canvas)] border border-[var(--workspace-border)] text-[var(--workspace-sage)] inline-flex items-center justify-center shrink-0';
const SPECIES_PULSE_TITLE_CLASS =
  'block text-xs font-bold text-[var(--workspace-ink)] leading-tight';
const SPECIES_PULSE_TEXT_GROUP_CLASS =
  'inline-flex items-center gap-2.5 min-w-0';
const SPECIES_PULSE_SAGE_BADGE_CLASS =
  'w-7 h-7 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] inline-flex items-center justify-center shrink-0';
const SPECIES_PULSE_LABEL_CLASS =
  'block text-[11px] text-[var(--workspace-muted)] leading-tight';
const SPECIES_PULSE_MONO_LABEL_CLASS =
  'block text-[11px] text-[var(--workspace-muted)] leading-tight font-mono tabular-nums';
const SPECIES_PULSE_ARROW_CLASS =
  'w-4 h-4 text-[var(--workspace-muted)] shrink-0';

interface SpeciesPulseStripProps {
  onNavigate: (route: WorkspaceRoute) => void;
  onOpenHealthReference?: ((section?: 'all' | 'wikis' | 'pdfs') => void) | undefined;
  openBinder?: (() => void) | undefined;
  speciesProfile: SpeciesProfile;
  animals: Animal[];
  activeHerdCount: number;
  activeGestations: BreedingRecord[];
  openTasksCount: number;
  cages: CageLocation[];
  upcomingShows: ShowEvent[];
  feedSummary: ReturnType<typeof evaluateFeedInventorySummary>;
  crmSummary: ReturnType<typeof evaluateCrmFollowUpReminders>;
  activeData: ActiveSpeciesData;
  settings: WorkspaceSettings;
}

export function SpeciesPulseStrip({
  onNavigate,
  onOpenHealthReference,
  openBinder,
  speciesProfile,
  animals,
  activeHerdCount,
  activeGestations,
  openTasksCount,
  cages,
  upcomingShows,
  feedSummary,
  crmSummary,
  activeData,
  settings,
}: SpeciesPulseStripProps) {
  const cagesEnabled = isAppRouteEnabled('cages');
  const youth4hBooksEnabled = isAppRouteEnabled('youth-4h-books');
  const youthFfaBooksEnabled = isAppRouteEnabled('youth-ffa-books');
  const youthBooksEnabled = youth4hBooksEnabled || youthFfaBooksEnabled;
  const youthBooksLabel = youth4hBooksEnabled
    ? youthFfaBooksEnabled
      ? '4-H / FFA'
      : '4-H'
    : 'FFA';
  const visibleYouthBookCount = activeData.youthProjectBooks.filter((book) =>
    book.organization === '4-H' ? youth4hBooksEnabled : youthFfaBooksEnabled
  ).length;
  return (
    <>
      {/* Compact 4-Metric Species Pulse Strip + Memo Pad Link */}
        <div className="flex flex-col lg:flex-row lg:flex-wrap lg:items-stretch gap-2">
          <div className="flex-1 min-w-0 lg:min-w-[20rem] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <section className="flex-1 min-w-0 bg-[var(--workspace-surface)] border border-[var(--workspace-border)] rounded-xl px-0.5 py-1 flex flex-wrap items-stretch gap-0.5 sm:gap-1">
              {isAppRouteEnabled('herd') && (
              <button
                type="button"
                onClick={() => onNavigate('herd')}
                className={SHARED_CELL_CLASS}
              >
                <span className={SHARED_LABEL_CLASS}>
                  {speciesProfile.name} Herd
                </span>
                <span className={SHARED_VALUE_CLASS}>
                  {animals.length} ({activeHerdCount} active)
                </span>
              </button>
              )}

              {isAppRouteEnabled('breeding') && (
              <button
                type="button"
                onClick={() => onNavigate('breeding')}
                className={SHARED_CELL_CLASS}
              >
                <span className={SHARED_LABEL_CLASS}>
                  {speciesProfile.birthEventLabel}s
                </span>
                <span className={SHARED_VALUE_CLASS}>
                  {activeGestations.length} active
                </span>
              </button>
              )}

              {isAppRouteEnabled('tasks') && (
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className={SHARED_CELL_CLASS}
              >
                <span className={SHARED_LABEL_CLASS}>Open Tasks</span>
                <span className={SHARED_VALUE_CLASS}>
                  {openTasksCount}
                </span>
              </button>
              )}

              {isAppRouteEnabled('shows') && (
              <button
                type="button"
                onClick={() => onNavigate('shows')}
                className={SHARED_CELL_CLASS}
              >
                <span className={SHARED_LABEL_CLASS}>
                  {cagesEnabled ? 'Cages / Shows' : 'Shows'}
                </span>
                <span className={SHARED_VALUE_CLASS}>
                  {cagesEnabled ? `${cages.length} / ${upcomingShows.length}` : upcomingShows.length}
                </span>
              </button>
              )}
            </section>

          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap lg:flex-col xl:flex-row lg:flex-1 lg:min-w-0 items-stretch gap-2 max-w-full">
            {isAppRouteEnabled('bench') && (
            <button
              type="button"
              onClick={() => onNavigate('bench')}
              className="bg-[var(--workspace-surface)] border-2 border-[var(--workspace-sage)] hover:bg-[var(--workspace-sage-tint)] rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-colors shadow-sm"
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_SAGE_BADGE_CLASS}>
                  <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Bench Mode
                  </span>
                  <span className={SPECIES_PULSE_LABEL_CLASS}>
                    Fast row weights, BCS &amp; trims
                  </span>
                </span>
              </span>
              <ArrowRight className={SHARED_CLASS_5} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('memo') && (
            <button
              type="button"
              onClick={() => onNavigate('memo')}
              className="bg-[var(--workspace-sage-tint)] border-2 border-[var(--workspace-sage)] hover:brightness-105 rounded-xl px-4 py-2.5 text-left inline-flex items-center justify-between gap-3 max-w-full transition-all shadow-sm"
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_SAGE_BADGE_CLASS}>
                  <StickyNote className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Memo Pad
                  </span>
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Open the permanent Memo Pad
                  </span>
                </span>
              </span>
              <ArrowRight className={SHARED_CLASS_5} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('journal') && (
            <button
              type="button"
              onClick={() => onNavigate('journal')}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Personal Journal
                  </span>
                  <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                    {activeData.journalEntries.length} entr{activeData.journalEntries.length === 1 ? 'y' : 'ies'}
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('feed') && (
            <button
              type="button"
              onClick={() => onNavigate('feed')}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <Package className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Feed &amp; Lot Ledger
                  </span>
                  <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                    {feedSummary.activeBatches} active lot{feedSummary.activeBatches === 1 ? '' : 's'}
                    {feedSummary.recallFlaggedBatches.length > 0
                      ? ` · ${feedSummary.recallFlaggedBatches.length} flagged`
                      : ''}
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('economics') && (
            <button
              type="button"
              onClick={() => onNavigate('economics')}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <DollarSign className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    {youthBooksEnabled
                      ? `Economics & ${youthBooksLabel} Ledger`
                      : 'Economics & Yields'}
                  </span>
                  <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                    {activeData.ledgerEntries.length} ledger · {activeData.processingLogs.length} yield
                    {youthBooksEnabled ? ` · ${visibleYouthBookCount} ${youthBooksLabel}` : ''}
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('crm') && (
            <button
              type="button"
              onClick={() => onNavigate('crm')}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <Users className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Client CRM &amp; Deposits
                  </span>
                  <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                    {crmSummary.activeWaitlistCount} waitlist · {crmSummary.activeReservationsCount} holds
                    {crmSummary.overdueReminderCount + crmSummary.dueSoonReminderCount > 0
                      ? ` · ${crmSummary.overdueReminderCount + crmSummary.dueSoonReminderCount} due`
                      : ''}
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('judge') && (
              <button
                type="button"
                onClick={() => onNavigate('judge')}
                className={SPECIES_PULSE_ACTION_CLASS}
              >
                <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                  <span className={SPECIES_PULSE_ICON_CLASS}>
                    <Gavel className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className={SPECIES_PULSE_TITLE_CLASS}>
                      Judge&apos;s Notebook
                    </span>
                    <span className={SPECIES_PULSE_MONO_LABEL_CLASS}>
                      {activeData.judgeAssignments.length} show{activeData.judgeAssignments.length === 1 ? '' : 's'} · {activeData.judgeClubs.length} club{activeData.judgeClubs.length === 1 ? '' : 's'}
                    </span>
                  </span>
                </span>
                <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
              </button>
            )}

            {openBinder && (
            <button
              type="button"
              onClick={openBinder}
              className={SPECIES_PULSE_ACTION_CLASS}
            >
              <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                <span className={SPECIES_PULSE_ICON_CLASS}>
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className={SPECIES_PULSE_TITLE_CLASS}>
                    Printable Binder
                  </span>
                  <span className={SPECIES_PULSE_LABEL_CLASS}>
                    Print, PDF or .HTM book
                  </span>
                </span>
              </span>
              <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
            </button>
            )}

            {isAppRouteEnabled('healthReference') &&
            onOpenHealthReference && (
              <button
                type="button"
                onClick={() => onOpenHealthReference('all')}
                className={SPECIES_PULSE_ACTION_CLASS}
              >
                <span className={SPECIES_PULSE_TEXT_GROUP_CLASS}>
                  <span className={SPECIES_PULSE_ICON_CLASS}>
                    <HeartPulse className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className={SPECIES_PULSE_TITLE_CLASS}>
                      Health Wikis &amp; Vet PDFs
                    </span>
                    <span className={SPECIES_PULSE_LABEL_CLASS}>
                      Care guides &amp; local PDF folder
                    </span>
                  </span>
                </span>
                <ArrowRight className={SPECIES_PULSE_ARROW_CLASS} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
    </>
  );
}
