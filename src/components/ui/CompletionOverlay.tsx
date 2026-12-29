import { AnimatePresence, motion } from 'framer-motion';
import { Check, FolderPlus, LockOpen, RotateCcw } from 'lucide-react';
import type { SuitcasePhase, Trip } from '../../types';

interface CompletionOverlayProps {
  trip: Trip | null;
  itemCount: number;
  phase: SuitcasePhase;
  hidden: boolean;
  onReopen: () => void;
  onUnpackAll: () => void;
  onNewTrip: () => void;
}

/**
 * Refined, understated Apple-style notification overlay that gently appears
 * once the suitcase lid closes and both metallic zipper pulls dock at the front TSA lock.
 * Automatically yields cleanly whenever CustomizeDrawer or New Trip sheet is opened.
 */
export function CompletionOverlay({
  trip,
  itemCount,
  phase,
  hidden,
  onReopen,
  onUnpackAll,
  onNewTrip,
}: CompletionOverlayProps) {
  const isVisible = phase === 'completed' && trip !== null && !hidden;

  return (
    <AnimatePresence>
      {isVisible && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 safe-bottom safe-x">
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass-strong pointer-events-auto mx-auto max-w-[380px] rounded-[28px] p-5 text-center"
          >
            <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#34C759]/14 text-[#248A3D] ring-1 ring-[#34C759]/22">
              <Check className="h-5 w-5" strokeWidth={2.5} />
            </div>

            <h2 className="text-[18px] font-semibold tracking-[-0.025em] text-[#1D1D1F]">
              Packed &amp; Ready
            </h2>
            <p className="mt-1 text-[13.5px] leading-snug text-[#6E6E73]">
              {trip.name} · {itemCount} {itemCount === 1 ? 'item' : 'items'} zipped and ready to go.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onReopen}
                className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl bg-black/[0.045] px-2 py-2.5 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.085] active:scale-[0.98]"
              >
                <LockOpen className="h-4 w-4 text-[#1D1D1F]/80" strokeWidth={1.9} />
                <span>Reopen</span>
              </button>

              <button
                type="button"
                onClick={onUnpackAll}
                className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl bg-black/[0.045] px-2 py-2.5 text-[12px] font-medium text-[#1D1D1F] transition-colors hover:bg-black/[0.085] active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4 text-[#1D1D1F]/80" strokeWidth={1.9} />
                <span>Unpack</span>
              </button>

              <button
                type="button"
                onClick={onNewTrip}
                className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl bg-[#1D1D1F] px-2 py-2.5 text-[12px] font-medium text-white transition-colors hover:bg-[#323236] active:scale-[0.98]"
              >
                <FolderPlus className="h-4 w-4" strokeWidth={1.9} />
                <span>New Trip</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
