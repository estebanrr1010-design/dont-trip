import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { SUITCASE_FINISHES, SUITCASE_SIZES } from '../../engine/suitcaseConfig';
import { ItemThumbnail } from './ItemThumbnail';
import type { PackingItem, Trip } from '../../types';

interface TripsSheetProps {
  open: boolean;
  trips: Trip[];
  activeTripId: number | null;
  allTripItems: Record<number, PackingItem[]>;
  onSelectTrip: (tripId: number) => void;
  onDeleteTrip: (tripId: number) => void;
  onStartNewTrip: () => void;
  onClose: () => void;
}

function formatTripDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

/**
 * Serene, Apple-native "My Trips" history & suitcase review view.
 * Lets users browse every trip they've taken, preview the suitcase style/color and
 * packed item thumbnails, and tap any trip to review its packed 3D suitcase live!
 */
export function TripsSheet({
  open,
  trips,
  activeTripId,
  allTripItems,
  onSelectTrip,
  onDeleteTrip,
  onStartNewTrip,
  onClose,
}: TripsSheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.section
          key="trips-sheet"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-40 flex flex-col bg-[#FAFAFC]/96 backdrop-blur-2xl"
        >
          {/* Minimalist Header */}
          <div className="safe-top safe-x mx-auto flex w-full max-w-xl items-center justify-between">
            <div className="w-10" aria-hidden="true" />
            <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
              My Trips
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close trips"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-black/[0.05] text-[#1D1D1F]/80 transition-colors hover:bg-black/[0.09] active:scale-95"
            >
              <X className="h-5 w-5" strokeWidth={1.9} />
            </button>
          </div>

          <p className="mx-auto mt-1 max-w-xl px-6 text-center text-[13.5px] text-[#6E6E73]">
            Tap any trip to review its packed 3D suitcase.
          </p>

          {/* Trips List */}
          <div className="subtle-scroll mx-auto mt-4 w-full max-w-xl flex-1 overflow-y-auto px-5 pb-6">
            {trips.length === 0 ? (
              <div className="mt-16 flex flex-col items-center text-center">
                <p className="text-[15px] font-medium text-[#1D1D1F]">No trips yet</p>
                <p className="mt-1 text-[13.5px] text-[#6E6E73]">
                  Start your first packing list to save it here.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3 px-1 py-1">
                {trips.map((trip) => {
                  const finish = SUITCASE_FINISHES[trip.suitcaseColor];
                  const style = SUITCASE_SIZES[trip.suitcaseSize];
                  const tripItems = allTripItems[trip.id] ?? [];
                  const packedCount = tripItems.filter((i) => i.packed).length;
                  const isActive = trip.id === activeTripId;

                  return (
                    <div
                      key={trip.id}
                      className={[
                        'group relative flex flex-col gap-3 rounded-[24px] bg-white p-4 transition-all',
                        isActive
                          ? 'ring-2 ring-[#1D1D1F] shadow-[0_8px_28px_rgba(0,0,0,0.06)]'
                          : 'shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_4px_16px_rgba(0,0,0,0.03)] hover:shadow-[0_0_0_0.5px_rgba(0,0,0,0.12),0_6px_22px_rgba(0,0,0,0.055)]',
                      ].join(' ')}
                    >
                      <div className="flex items-center gap-3.5">
                        {/* Miniature visual suitcase swatch badge */}
                        <button
                          type="button"
                          onClick={() => onSelectTrip(trip.id)}
                          className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                        >
                          <span
                            className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-inner ring-1 ring-black/10"
                            style={{
                              background: `linear-gradient(135deg, ${finish.swatch} 0%, ${finish.swatchRing} 100%)`,
                            }}
                          >
                            {/* Subtle style glyph inside swatch */}
                            {trip.suitcaseSize === 'trunk' ? (
                              <span className="flex h-7 w-7 items-center justify-between px-1">
                                <span className="h-full w-1 rounded-full bg-[#C68E5A]" />
                                <span className="h-full w-1 rounded-full bg-[#C68E5A]" />
                              </span>
                            ) : trip.suitcaseSize === 'softshell' ? (
                              <span className="h-5 w-7 rounded-md border border-white/45 bg-black/15" />
                            ) : (
                              <span className="flex h-6 w-7 items-center justify-evenly">
                                <span className="h-full w-[2.5px] rounded-full bg-white/40" />
                                <span className="h-full w-[2.5px] rounded-full bg-white/40" />
                                <span className="h-full w-[2.5px] rounded-full bg-white/40" />
                              </span>
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-[16px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                                {trip.name}
                              </span>
                              {trip.isCompleted ? (
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#34C759]/14 px-2 py-0.5 text-[11px] font-semibold text-[#248A3D]">
                                  <Check className="h-3 w-3" strokeWidth={2.7} />
                                  Packed
                                </span>
                              ) : (
                                <span className="shrink-0 rounded-full bg-black/[0.05] px-2 py-0.5 text-[11px] font-medium text-[#6E6E73] tabular-nums">
                                  {packedCount}/{tripItems.length}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[12.5px] text-[#6E6E73]">
                              <span>{finish.name}</span>
                              <span aria-hidden="true">·</span>
                              <span>{style.name}</span>
                              {trip.createdAt && (
                                <span className="whitespace-nowrap">
                                  · {formatTripDate(trip.createdAt)}
                                </span>
                              )}
                            </div>
                          </div>

                          <ChevronRight className="h-4 w-4 shrink-0 text-[#8E8E93] transition-transform group-hover:translate-x-0.5" />
                        </button>

                        {trips.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteTrip(trip.id);
                            }}
                            aria-label={`Delete ${trip.name}`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8E8E93] transition-colors hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                          </button>
                        )}
                      </div>

                      {/* Packed Items Picture Strip (instant visual suitcase review!) */}
                      {tripItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onSelectTrip(trip.id)}
                          className="flex flex-wrap items-center gap-1.5 pt-0.5 text-left"
                        >
                          {tripItems.slice(0, 5).map((item) => (
                            <div
                              key={item.id}
                              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F5F5F8] py-1 pl-1 pr-2.5"
                            >
                              <div className="scale-[0.72] -m-1.5">
                                <ItemThumbnail category={item.category} />
                              </div>
                              <span className="text-[11.5px] font-medium text-[#1D1D1F]/85">
                                {item.label}
                              </span>
                            </div>
                          ))}
                          {tripItems.length > 5 && (
                            <span className="shrink-0 rounded-xl bg-black/[0.05] px-2.5 py-1.5 text-[11.5px] font-medium text-[#6E6E73]">
                              +{tripItems.length - 5} more
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bottom CTA */}
          <div className="safe-bottom mx-auto w-full max-w-xl px-5 pt-2">
            <button
              type="button"
              onClick={onStartNewTrip}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#1D1D1F] py-3 text-[15px] font-semibold tracking-[-0.015em] text-white transition-all hover:bg-[#323236] active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.4} />
              <span>Pack New Suitcase</span>
            </button>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
