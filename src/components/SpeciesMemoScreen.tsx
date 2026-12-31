/** @license SPDX-License-Identifier: AGPL-3.0-or-later */
/**
 *
 * PART 1 — FOR HUMANS: Species Memo screen: composes the memo editor and list parts and the state hook, with lazy FeedRunListSheet support.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Presentational component module; state and handlers stay in its host or hook.
 */
import { Check, BookOpen, Eye, Pencil, Save } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { BackControl } from './BackControl';
import { SpeciesMemoEditor } from './speciesMemo/SpeciesMemoEditor';
import { CLASSES, type SpeciesMemoScreenFields } from './speciesMemo/shared';
import { useSpeciesMemoScreen } from './speciesMemo/useSpeciesMemoScreen';
export { renderInlineTokens } from './speciesMemo/inlineTokens';
const FeedRunListSheet = lazy(() => import('./FeedRunListSheet'));
interface SpeciesMemoScreenProps extends SpeciesMemoScreenFields {}
export function SpeciesMemoScreen(props: SpeciesMemoScreenProps) {
  const state = useSpeciesMemoScreen(props);
  const [speciesProfile, isAllSpecies, targetName, scopeOptions, draft, viewMode, setViewMode, runListOpen, setRunListOpen, pinToDashboard, saveError, hasUnsavedChanges, flushSaveNow] = state;
  return (
    <div className="space-y-4">
      {/* Page Header & Back Link */}
      <section className={`${CLASSES.b} ${CLASSES.a} rounded-2xl p-3 sm:p-4 space-y-2.5`}>
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0">
            <BackControl
              place={isAllSpecies ? 'All Species' : `${speciesProfile.name} Hub`}
              onBack={() => {
                void flushSaveNow(true); props.onBackToHub();
              }}
            />
            <h1
              id="page-title"
              className="font-display text-xl sm:text-2xl font-semibold tracking-tight"
            >
              Memo Pad
            </h1>
            <p className={CLASSES.k}>
              {isAllSpecies
                ? 'Shared local scratch pad across every species. Auto-saved on this device.'
                : `Local scratch pad for ${speciesProfile.name.toLowerCase()} notes. Auto-saved on this device.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 max-w-full">
            <div className={CLASSES.o}>
              <label
                htmlFor="memo-pad-scope"
                className="sr-only sm:not-sr-only sm:text-xs sm:text-[var(--workspace-muted)]"
              >
                Memo pad:
              </label>
              <select
                id="memo-pad-scope"
                aria-label="Memo pad scope"
                value={isAllSpecies ? CLASSES.r : speciesProfile.name}
                onChange={(e) => {
                  const value = e.target.value; props.onSelectMemoScope?.(value === CLASSES.r ? 'all' : value);
                }}
                className={`min-h-8 min-w-0 px-2.5 py-1 rounded-lg ${CLASSES.c} ${CLASSES.a} text-xs font-semibold`}
              >
                {scopeOptions.map((sp) => (
                  <option key={sp.id} value={sp.name}>
                    {sp.name}
                  </option>
                ))}
                <option value={CLASSES.r}>All Species</option>
              </select>
            </div>
            <div
              role="group"
              aria-label="Memo view mode"
              className={`${CLASSES.o} p-0.5 rounded-lg ${CLASSES.c} ${CLASSES.a}`}
            >
              <button
                type="button"
                aria-pressed={viewMode === 'edit'}
                onClick={() => setViewMode('edit')}
                className={`min-h-7 px-2.5 py-0.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                  viewMode === 'edit'
                    ? CLASSES.i
                    : CLASSES.j
                }`}
              >
                <Pencil className={CLASSES.l} aria-hidden="true" />
                Write
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'preview'}
                onClick={() => setViewMode('preview')}
                className={`min-h-7 px-2.5 py-0.5 rounded-md text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                  viewMode === 'preview'
                    ? CLASSES.i
                    : CLASSES.j
                }`}
              >
                <Eye className={CLASSES.l} aria-hidden="true" />
                Formatted
              </button>
            </div>
            <button
              type="button"
              onClick={() => void flushSaveNow(false)}
              className="min-h-8 px-2.5 py-1 rounded-lg bg-[var(--workspace-sage)] text-[var(--workspace-on-sage)] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap"
            >
              {hasUnsavedChanges ? (
                <>
                  <Save className={CLASSES.l} aria-hidden="true" />
                  Save Memo
                </>
              ) : (
                <>
                  <Check className={CLASSES.l} aria-hidden="true" />
                  Saved
                </>
              )}
            </button>
            {props.onOpenJournal && !isAllSpecies && (
              <button
                type="button"
                onClick={() => {
                  void flushSaveNow(true); props.onOpenJournal!();
                }}
                className={`min-h-8 px-2.5 py-1 rounded-lg ${CLASSES.a} ${CLASSES.c} ${CLASSES.d} text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap`}
              >
                <BookOpen className="w-3.5 h-3.5 text-[var(--workspace-sage)]" aria-hidden="true" />
                Journal
              </button>
            )}
          </div>
        </div>
      </section>
      {saveError && (
        <p role="alert" className="text-xs font-medium text-(--workspace-danger)">
          {saveError}
        </p>
      )}
      {SpeciesMemoEditor(state)}
      {runListOpen && (
        <Suspense fallback={null}>
          <FeedRunListSheet
            speciesName={targetName}
            feedBatches={props.feedBatches}
            memoText={draft}
            memoPinned={!isAllSpecies && pinToDashboard}
            onClose={() => setRunListOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

