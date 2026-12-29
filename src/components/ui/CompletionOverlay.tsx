import { AnimatePresence, motion } from 'framer-motion';
import { Check, LockOpen, Plus, RotateCcw } from 'lucide-react';
import type { SuitcasePhase } from '../../types';

interface CompletionOverlayProps {
  itemCount: number;
  phase: SuitcasePhase;
  onReopen: () => void;
  onUnpackAll: () => void;
  onNewSuitcase: () => void;
}

/**
 * Refined, understated Apple-style notification fading in cleanly
 * ONLY after the user physically zips their suitcase closed.
 */
export function CompletionOverlay({
  itemCount,
  phase,
  onReopen,
  onUnpackAll,
  onNewSuitcase,
}: CompletionOverlayProps) {
  const isVisible = phase === 'completed';

  return (
    <AnimatePresence>
      {isVisible && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 safe-bottom safe-x">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass-strong pointer-events-auto mx-auto max-w-[360px] rounded-[28px] p-5 text-center"
          >
            <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#34C759]/14 text-[#248A3D] ring-1 ring-[#34C759]/22">
              <Check className="h-5 w-5" strokeWidth={2.5} />
            </div>

            <h2 className="text-[19px] font-semibold tracking-[-0.025em] text-[#1D1D1F]">
              Packed &amp; Ready
            </h2>
            <p className="mt-1 text-[13.5px] text-[#6E6E73]">
              {itemCount} {itemCount === 1 ? 'item' : 'items'} zipped and ready to go.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onReopen}
                className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl bg-black/[0.045] px-2 py-2.5 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.085] active:scale-[0.98]"
              >
                <LockOpen className="h-4 w-4 text-[#1D1D1F]/80" strokeWidth={1.9} />
                <span>Reopen</span>
              </button>

              <button
                type="button"
                onClick={onUnpackAll}
                className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl bg-black/[0.045] px-2 py-2.5 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.085] active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4 text-[#1D1D1F]/80" strokeWidth={1.9} />
                <span>Unpack</span>
              </button>

              <button
                type="button"
                onClick={onNewSuitcase}
                className="flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#1D1D1F] px-2 py-2.5 text-[12px] font-medium text-white transition-colors hover:bg-[#323236] active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" strokeWidth={2.1} />
                <span>New Trip</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
