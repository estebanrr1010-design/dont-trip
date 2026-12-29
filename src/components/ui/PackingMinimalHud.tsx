import { AnimatePresence, motion } from 'framer-motion';
import { LockOpen, Plus, Volume2, VolumeX } from 'lucide-react';
import { AppLogo } from './AppLogo';
import type { PackingItem, SuitcasePhase } from '../../types';

interface PackingMinimalHudProps {
  items: PackingItem[];
  phase: SuitcasePhase;
  soundEnabled: boolean;
  hasDraggedBefore: boolean;
  isDraggingItem: boolean;
  zipProgress: number;
  isDraggingZipper: boolean;
  onStartNewSetup: () => void;
  onEditItems: () => void;
  onToggleSound: () => void;
  onCloseToZip: () => void;
  onReopen: () => void;
}

/**
 * Ultra-decluttered Apple minimalist chrome for the main Packing Stage:
 * - Top: quiet logo/new trigger (hidden during completed & transitions) and single sound icon.
 * - Bottom (`open`): single feather-light progress pill + `+` button to edit items.
 * - Bottom (`ready_to_zip`): whisper-quiet live hairline zip bar + quiet Reopen escape button
 *   (no duplicate instruction text — the floating "Slide →" pill sits right on the 3D zipper!).
 */
export function PackingMinimalHud({
  items,
  phase,
  soundEnabled,
  hasDraggedBefore,
  isDraggingItem,
  zipProgress,
  isDraggingZipper,
  onStartNewSetup,
  onEditItems,
  onToggleSound,
  onCloseToZip,
  onReopen,
}: PackingMinimalHudProps) {
  const total = items.length;
  const packedCount = items.filter((i) => i.packed).length;
  const progress = total === 0 ? 0 : packedCount / total;
  const allPackedOpen = total > 0 && packedCount === total && phase === 'open';
  const showDragHint =
    !hasDraggedBefore && !isDraggingItem && phase === 'open' && total > 0 && packedCount === 0;
  const showNewButton = phase === 'open' || phase === 'ready_to_zip';

  return (
    <>
      {/* Ultra-minimal top corner triggers */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 safe-top safe-x">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          {showNewButton ? (
            <button
              type="button"
              onClick={onStartNewSetup}
              aria-label="Choose a new suitcase"
              className="liquid-glass pointer-events-auto flex h-10 items-center gap-2 rounded-full pl-2.5 pr-3.5 text-[13px] font-medium tracking-[-0.01em] text-[#1D1D1F] transition-all hover:bg-white/90 active:scale-[0.97]"
            >
              <AppLogo className="h-5 w-5" />
              <span>New</span>
            </button>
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
            <div className="mx-auto flex flex-col items-center gap-2">
              <AnimatePresence>
                {showDragHint && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-full bg-white/75 px-3 py-1 text-[11.5px] font-medium text-[#6E6E73] backdrop-blur-md shadow-[0_0_0_0.5px_rgba(0,0,0,0.07)]"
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
                    onClick={onCloseToZip}
                    aria-label="Close lid to zip"
                    className="flex h-8 items-center rounded-full bg-[#1D1D1F] px-3.5 text-[12.5px] font-medium text-white transition-colors hover:bg-[#323236] active:scale-[0.97]"
                  >
                    Zip
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Whisper-quiet Physical Zip Bar + Reopen escape hatch (no redundant duplicate prompt text!) */}
      <AnimatePresence>
        {phase === 'ready_to_zip' && (
          <motion.div
            key="zip-prompt"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none fixed inset-x-0 bottom-0 z-20 safe-bottom safe-x"
          >
            <div className="mx-auto flex max-w-[310px] items-center justify-center gap-2">
              <div className="liquid-glass-strong pointer-events-auto flex flex-1 items-center gap-3 rounded-full py-2 pl-4 pr-2">
                <div className="flex flex-1 flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[12px] font-medium tracking-[-0.01em] text-[#1D1D1F]">
                    <span>
                      {isDraggingZipper
                        ? zipProgress > 0.72
                          ? 'Almost sealed…'
                          : 'Zipping closed'
                        : 'Zip closed'}
                    </span>
                    <span className="tabular-nums text-[#6E6E73]">
                      {Math.round(zipProgress * 100)}%
                    </span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-black/[0.08]">
                    <div
                      className="h-full rounded-full bg-[#0071E3] transition-[width] duration-75 ease-out"
                      style={{ width: `${Math.round(zipProgress * 100)}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onReopen}
                  aria-label="Reopen suitcase"
                  className="flex h-8 items-center gap-1 rounded-full bg-black/[0.05] px-3 text-[12px] font-medium text-[#1D1D1F]/80 transition-colors hover:bg-black/[0.09] hover:text-[#1D1D1F] active:scale-95"
                >
                  <LockOpen className="h-3.5 w-3.5" strokeWidth={1.9} />
                  <span>Open</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
