import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ListChecks, Lock, Plus, Trash2, X } from 'lucide-react';
import { QUICK_ADD_PRESETS } from '../../engine/itemCatalog';
import type { PackingItem, SuitcasePhase } from '../../types';

interface PackingHudProps {
  items: PackingItem[];
  phase: SuitcasePhase;
  hasDraggedBefore: boolean;
  isDraggingItem: boolean;
  hidden: boolean;
  onAddItem: (label: string) => void;
  onRemoveItem: (itemId: number) => void;
  onTogglePackItem: (itemId: number, packed: boolean) => void;
  onZipCase: () => void;
}

export function PackingHud({
  items,
  phase,
  hasDraggedBefore,
  isDraggingItem,
  hidden,
  onAddItem,
  onRemoveItem,
  onTogglePackItem,
  onZipCase,
}: PackingHudProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addInputOpen, setAddInputOpen] = useState(false);
  const [draftLabel, setDraftLabel] = useState('');

  // Reset transient drawers whenever leaving the open packing state (prevents stale pop-open on Reopen!)
  useEffect(() => {
    if (phase !== 'open' || hidden) {
      setDrawerOpen(false);
      setAddInputOpen(false);
    }
  }, [phase, hidden]);

  const total = items.length;
  const packedCount = items.filter((i) => i.packed).length;
  const allPackedOpen = total > 0 && packedCount === total && phase === 'open';
  const progress = total === 0 ? 0 : packedCount / total;
  const showDragHint =
    !hasDraggedBefore &&
    !isDraggingItem &&
    phase === 'open' &&
    total > 0 &&
    packedCount === 0 &&
    !drawerOpen &&
    !addInputOpen;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftLabel.trim();
    if (!cleaned) return;
    onAddItem(cleaned);
    setDraftLabel('');
  };

  if (hidden || phase !== 'open') {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 safe-bottom safe-x">
      <div className="mx-auto flex max-w-md flex-col items-center gap-2.5">
        {/* Whisper-quiet initial gesture hint (fades instantly the moment user begins dragging) */}
        <AnimatePresence>
          {showDragHint && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.22 }}
              className="rounded-full bg-white/80 px-3.5 py-1 text-[12px] font-medium tracking-[-0.01em] text-[#6E6E73] backdrop-blur-md shadow-[0_0_0_0.5px_rgba(0,0,0,0.08)]"
            >
              Drag floating items into your suitcase
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expandable minimalist Liquid Glass Checklist Drawer */}
        <AnimatePresence>
          {drawerOpen && (
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="liquid-glass-strong pointer-events-auto w-full overflow-hidden rounded-3xl p-3.5"
            >
              <div className="mb-2.5 flex items-center justify-between px-1">
                <div>
                  <h2 className="text-[14px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
                    Packing List
                  </h2>
                  <p className="text-[11.5px] text-[#6E6E73]">
                    Tap an item to pack or drag it in 3D
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close packing list"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#6E6E73] hover:bg-black/[0.09] hover:text-[#1D1D1F]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {items.length === 0 ? (
                <div className="rounded-2xl bg-black/[0.03] px-4 py-5 text-center text-[13px] text-[#6E6E73]">
                  Add items below to see them appear above your suitcase.
                </div>
              ) : (
                <div className="subtle-scroll max-h-[210px] space-y-1 overflow-y-auto pr-0.5">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-2xl px-2.5 py-1.5 transition-colors hover:bg-black/[0.035]"
                    >
                      <button
                        type="button"
                        onClick={() => onTogglePackItem(item.id, !item.packed)}
                        className="flex min-h-[36px] min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className={[
                            'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all',
                            item.packed
                              ? 'border-[#1D1D1F] bg-[#1D1D1F] text-white'
                              : 'border-black/20 bg-white/80',
                          ].join(' ')}
                        >
                          {item.packed && <Check className="h-3 w-3" strokeWidth={2.6} />}
                        </span>
                        <span
                          className={[
                            'truncate text-[13.5px] font-medium transition-colors',
                            item.packed ? 'text-[#8E8E93] line-through' : 'text-[#1D1D1F]',
                          ].join(' ')}
                        >
                          {item.label}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.label}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#8E8E93] transition-colors hover:bg-black/[0.06] hover:text-[#1D1D1F]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick-add preset suggestions */}
              <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-black/[0.06] pt-2.5">
                {QUICK_ADD_PRESETS.filter(
                  (preset) =>
                    !items.some(
                      (i) => i.label.toLowerCase() === preset.label.toLowerCase(),
                    ),
                )
                  .slice(0, 5)
                  .map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onAddItem(preset.label)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-black/[0.045] px-2.5 py-1 text-[11.5px] font-medium text-[#1D1D1F]/80 transition-colors hover:bg-black/[0.085]"
                    >
                      <Plus className="h-3 w-3 opacity-60" />
                      {preset.label}
                    </button>
                  ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Inline minimalist Quick-Add pill */}
        <AnimatePresence>
          {addInputOpen && (
            <motion.form
              initial={{ opacity: 0, y: 10, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              onSubmit={handleSubmit}
              className="liquid-glass-strong pointer-events-auto flex w-full items-center gap-2 rounded-full p-1.5 pl-4"
            >
              <input
                type="text"
                value={draftLabel}
                onChange={(e) => setDraftLabel(e.target.value)}
                placeholder="Add item (e.g., Sunglasses, Charger)…"
                autoFocus
                className="min-w-0 flex-1 bg-transparent text-[14px] text-[#1D1D1F] placeholder:text-[#8E8E93] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draftLabel.trim()}
                className="min-h-[36px] rounded-full bg-[#1D1D1F] px-4 py-1.5 text-[12.5px] font-medium text-white transition-opacity disabled:opacity-35"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddInputOpen(false);
                  setDraftLabel('');
                }}
                aria-label="Close add item input"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#6E6E73] hover:bg-black/[0.06]"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Primary Floating Bottom Liquid Glass Status Capsule */}
        <div className="liquid-glass pointer-events-auto flex items-center gap-1.5 rounded-full py-1.5 pl-3.5 pr-1.5">
          {/* Progress ring + tabular counter */}
          <div className="flex items-center gap-2.5 pr-1">
            <div className="relative h-5 w-5 shrink-0">
              <svg viewBox="0 0 20 20" className="h-5 w-5 -rotate-90">
                <circle
                  cx="10"
                  cy="10"
                  r="7.5"
                  fill="none"
                  stroke="rgba(29,29,31,0.1)"
                  strokeWidth="2.2"
                />
                <circle
                  cx="10"
                  cy="10"
                  r="7.5"
                  fill="none"
                  stroke={allPackedOpen ? '#34C759' : '#1D1D1F'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeDasharray={47.12}
                  strokeDashoffset={47.12 * (1 - progress)}
                  className="transition-all duration-300 ease-out"
                />
              </svg>
            </div>
            <div className="text-[13px] font-medium tracking-[-0.01em] text-[#1D1D1F] tabular-nums">
              {total === 0 ? (
                <span className="text-[#6E6E73]">Empty list</span>
              ) : (
                <>
                  <span>{packedCount}</span>
                  <span className="text-[#8E8E93]"> / {total} packed</span>
                </>
              )}
            </div>
          </div>

          <div className="h-4 w-px bg-black/[0.08]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              setDrawerOpen((prev) => !prev);
              setAddInputOpen(false);
            }}
            aria-label="Toggle packing list drawer"
            className={[
              'flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition-colors',
              drawerOpen
                ? 'bg-[#1D1D1F] text-white'
                : 'text-[#1D1D1F]/85 hover:bg-black/[0.055]',
            ].join(' ')}
          >
            <ListChecks className="h-3.5 w-3.5" strokeWidth={2} />
            <span>List</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAddInputOpen((prev) => !prev);
              setDrawerOpen(false);
            }}
            aria-label="Add packing item"
            className={[
              'flex h-9 items-center gap-1 rounded-full px-3 text-[12.5px] font-medium transition-colors',
              addInputOpen
                ? 'bg-[#0071E3] text-white'
                : 'bg-black/[0.06] text-[#1D1D1F] hover:bg-black/[0.1]',
            ].join(' ')}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
            <span>Item</span>
          </button>

          {/* Eliminates post-Reopen dead end: lets user cleanly re-zip a fully packed reopened case! */}
          {allPackedOpen && (
            <button
              type="button"
              onClick={onZipCase}
              aria-label="Zip and close suitcase"
              className="flex h-9 items-center gap-1.5 rounded-full bg-[#1D1D1F] px-3.5 text-[12.5px] font-semibold tracking-[-0.01em] text-white transition-all hover:bg-[#323236] active:scale-[0.97]"
            >
              <Lock className="h-3.5 w-3.5" strokeWidth={2.1} />
              <span>Zip</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
