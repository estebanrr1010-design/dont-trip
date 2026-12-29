import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus, Trash2 } from 'lucide-react';
import { SUITCASE_FINISHES, SUITCASE_SIZES } from '../../engine/suitcaseConfig';
import type { Trip } from '../../types';

interface TripListPopoverProps {
  open: boolean;
  trips: Trip[];
  activeTripId: number | null;
  onSelectTrip: (tripId: number) => void;
  onDeleteTrip: (tripId: number) => void;
  onNewTrip: () => void;
  onClose: () => void;
}

export function TripListPopover({
  open,
  trips,
  activeTripId,
  onSelectTrip,
  onDeleteTrip,
  onNewTrip,
  onClose,
}: TripListPopoverProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 z-30"
          />

          {/* Aligned directly underneath TopBar's max-w-5xl left trip pill across all viewports */}
          <div
            className="pointer-events-none fixed inset-x-0 z-40 safe-x"
            style={{ top: 'calc(max(14px, env(safe-area-inset-top)) + 56px)' }}
          >
            <div className="mx-auto max-w-5xl">
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="liquid-glass-strong pointer-events-auto w-[288px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl p-2"
              >
                <div className="px-2.5 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8E8E93]">
                  Your Trips
                </div>

                <div className="subtle-scroll max-h-[260px] space-y-0.5 overflow-y-auto">
                  {trips.map((trip) => {
                    const isActive = trip.id === activeTripId;
                    const finish = SUITCASE_FINISHES[trip.suitcaseColor];
                    const size = SUITCASE_SIZES[trip.suitcaseSize];

                    return (
                      <div
                        key={trip.id}
                        className={[
                          'group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 transition-colors',
                          isActive ? 'bg-black/[0.06]' : 'hover:bg-black/[0.035]',
                        ].join(' ')}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTrip(trip.id);
                            onClose();
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span
                            className="h-5 w-5 shrink-0 rounded-full ring-1 ring-black/20"
                            style={{ backgroundColor: finish.swatch }}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[13.5px] font-medium text-[#1D1D1F]">
                                {trip.name}
                              </span>
                              {trip.isCompleted && (
                                <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#34C759]/15 text-[#248A3D]">
                                  <Check className="h-2.5 w-2.5" strokeWidth={2.8} />
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#6E6E73]">
                              {finish.name} · {size.name}
                            </div>
                          </div>
                        </button>

                        {trips.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteTrip(trip.id)}
                            aria-label={`Delete ${trip.name}`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8E8E93] opacity-75 transition-all hover:bg-red-500/10 hover:text-red-600 group-hover:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-1.5 border-t border-black/[0.06] pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNewTrip();
                    }}
                    className="flex min-h-[40px] w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[13px] font-medium text-[#0071E3] transition-colors hover:bg-[#0071E3]/[0.08]"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.1} />
                    Create New Trip
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
