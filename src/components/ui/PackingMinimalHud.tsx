import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Plus, Volume2, VolumeX } from 'lucide-react';
import { AppLogo } from './AppLogo';
import type { PackingItem, SuitcasePhase } from '../../types';

interface PackingMinimalHudProps {
  tripName: string;
  tripCount: number;
  items: PackingItem[];
  phase: SuitcasePhase;
  soundEnabled: boolean;
  hasDraggedBefore: boolean;
  isDraggingItem: boolean;
  zipProgress: number;
  onOpenTrips: () => void;
  onStartNewSetup: () => void;
  onEditItems: () => void;
  onToggleSound: () => void;
  onConfirmClose: () => void;
  onDeclineClose: () => void;
  onOpenConfirmPrompt: () => void;
}

/**
 * Ultra-decluttered Apple minimalist chrome for the main Packing Stage:
 * - Top: quiet Trips history button (+ compact New button) on left, single sound icon on right.
 * - Bottom (`open`): single feather-light progress pill + `+` button to edit items.
 * - Bottom (`confirm_close`): serene "Are you ready to close your suitcase?" confirmation card!
 * - Bottom (`zipping`): subtle hairline progress bar during the macro close-up closing zip animation!
 */
export function PackingMinimalHud({
  tripName,
  tripCount,
  items,
  phase,
  soundEnabled,
  hasDraggedBefore,
  isDraggingItem,
  zipProgress,
  onOpenTrips,
  onStartNewSetup,
  onEditItems,
  onToggleSound,
  onConfirmClose,
  onDeclineClose,
  onOpenConfirmPrompt,
}: PackingMinimalHudProps) {
  const total = items.length;
  const packedCount = items.filter((i) => i.packed).length;
  const progress = total === 0 ? 0 : packedCount / total;
  const allPackedOpen = total > 0 && packedCount === total && phase === 'open';
  const showDragHint =
    !hasDraggedBefore && !isDraggingItem && phase === 'open' && total > 0 && packedCount === 0;
  const showTopNav = phase === 'open' || phase === 'confirm_close' || phase === 'completed';

  return (
    <>
      {/* Ultra-minimal top corner triggers */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 safe-top safe-x">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          {showTopNav ? (
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenTrips}
                aria-label="View saved trips"
                className="liquid-glass flex h-10 items-center gap-2 rounded-full pl-2 pr-3.5 text-[13px] font-medium tracking-[-0.01em] text-[#1D1D1F] transition-all hover:bg-white/90 active:scale-[0.97]"
              >
                <AppLogo className="h-6 w-6" />
                <span className="max-w-[120px] truncate">{tripName || 'Trips'}</span>
                {tripCount > 1 && (
                  <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-black/[0.08] px-1 text-[10.5px] font-semibold text-[#1D1D1F]/75 tabular-nums">
                    {tripCount}
                  </span>
                )}
              </button>

              {phase !== 'completed' && (
                <button
                  type="button"
                  onClick={onStartNewSetup}
                  aria-label="Choose a new suitcase"
                  className="liquid-glass flex h-10 w-10 items-center justify-center rounded-full text-[#1D1D1F]/75 transition-all hover:bg-white/90 hover:text-[#1D1D1F] active:scale-95"
                >
                  <Plus className="h-[18px] w-[18px]" strokeWidth={2} />
                </button>
              )}
            </div>
          ) : (
            <div className="h-10 w-10" aria-hidden="true" />
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            className="liquid-glass pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full text-[#1D1D1F]/75 transition-all hover:bg-white/90 hover:text-[#1D1D1F] active:scale-95"
          >
            {soundEnabled ? (
              <Volume2 className="h-[17px] w-[17px]" strokeWidth={1.85} />
            ) : (
              <VolumeX className="h-[17px] w-[17px] text-[#8E8E93]" strokeWidth={1.85} />
            )}
          </button>
        </div>
      </header>

      {/* Whisper-quiet open-stage bottom status capsule */}
      <AnimatePresence>
        {phase === 'open' && (
          <motion.div
            key="open-hud"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.24 }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-20 safe-bottom safe-x"
          >
            <div className="mx-auto flex flex-col items-center gap-1.5">
              <AnimatePresence>
                {showDragHint && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-full bg-white/80 px-3 py-1 text-[11.5px] font-medium text-[#6E6E73] backdrop-blur-md shadow-[0_0_0_0.5px_rgba(0,0,0,0.07)]"
                  >
                    Drag items into your suitcase
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="liquid-glass pointer-events-auto flex items-center gap-1.5 rounded-full py-1.5 pl-3.5 pr-1.5">
                <div className="flex items-center gap-2 pr-1.5">
                  <svg viewBox="0 0 20 20" className="h-4 w-4 -rotate-90">
                    <circle
                      cx="10"
                      cy="10"
                      r="7.5"
                      fill="none"
                      stroke="rgba(29,29,31,0.12)"
                      strokeWidth="2.4"
                    />
                    <circle
                      cx="10"
                      cy="10"
                      r="7.5"
                      fill="none"
                      stroke={allPackedOpen ? '#34C759' : '#1D1D1F'}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeDasharray={47.12}
                      strokeDashoffset={47.12 * (1 - progress)}
                      className="transition-all duration-300 ease-out"
                    />
                  </svg>
                  <span className="text-[13px] font-medium tracking-[-0.01em] text-[#1D1D1F] tabular-nums">
                    {packedCount} <span className="text-[#8E8E93]">/ {total}</span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onEditItems}
                  aria-label="Edit packing items"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-black/[0.055] text-[#1D1D1F] transition-colors hover:bg-black/[0.1] active:scale-95"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.1} />
                </button>

                {allPackedOpen && (
                  <button
                    type="button"
                    onClick={onOpenConfirmPrompt}
                    aria-label="Close suitcase"
                    className="flex h-8 items-center rounded-full bg-[#1D1D1F] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#323236] active:scale-[0.97]"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* "Are you ready to close the suitcase?" Liquid Glass Prompt */}
      <AnimatePresence>
        {phase === 'confirm_close' && (
          <motion.div
            key="confirm-close-prompt"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-30 safe-bottom safe-x"
          >
            <div className="liquid-glass-strong pointer-events-auto mx-auto max-w-[360px] rounded-[28px] p-5 text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-[#1D1D1F]/[0.07] text-[#1D1D1F]">
                <Briefcase className="h-5 w-5" strokeWidth={1.85} />
              </div>

              <h2 className="text-[18px] font-semibold tracking-[-0.025em] text-[#1D1D1F]">
                Are you ready to close the suitcase?
              </h2>
              <p className="mt-1 text-[13.5px] text-[#6E6E73]">
                All {total} {total === 1 ? 'item is' : 'items are'} packed neatly inside.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onDeclineClose}
                  className="min-h-[46px] rounded-full bg-black/[0.055] px-4 py-2.5 text-[14px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.09] active:scale-[0.98]"
                >
                  Not Yet
                </button>
                <button
                  type="button"
                  onClick={onConfirmClose}
                  className="min-h-[46px] rounded-full bg-[#1D1D1F] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#323236] active:scale-[0.98]"
                >
                  Close &amp; Zip
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle macro close-up zipping progress indicator */}
      <AnimatePresence>
        {(phase === 'closing_lid' || phase === 'zipping') && (
          <motion.div
            key="zipping-bar"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-20 safe-bottom safe-x"
          >
            <div className="liquid-glass mx-auto flex max-w-[230px] flex-col gap-1.5 rounded-full px-5 py-2.5 text-center">
              <div className="flex items-center justify-between text-[12px] font-medium tracking-[-0.01em] text-[#1D1D1F]">
                <span>{phase === 'closing_lid' ? 'Closing lid…' : 'Zipping closed…'}</span>
                <span className="tabular-nums text-[#6E6E73]">
                  {phase === 'closing_lid' ? '' : `${Math.round(zipProgress * 100)}%`}
                </span>
              </div>
              <div className="h-1 w-full overflow-hidden rounded-full bg-black/[0.08]">
                <div
                  className="h-full rounded-full bg-[#1D1D1F] transition-[width] duration-75 ease-out"
                  style={{
                    width: `${phase === 'closing_lid' ? 12 : Math.max(12, Math.round(zipProgress * 100))}%`,
                  }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
