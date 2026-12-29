import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Plus, Sparkles, X } from 'lucide-react';
import {
  SUITCASE_FINISH_LIST,
  SUITCASE_SIZE_LIST,
} from '../../engine/suitcaseConfig';
import { QUICK_ADD_PRESETS, STARTER_TRIP_TEMPLATES } from '../../engine/itemCatalog';
import type { SuitcaseColorId, SuitcaseSizeId } from '../../types';

export interface CustomizeDrawerProps {
  open: boolean;
  colorId: SuitcaseColorId;
  sizeId: SuitcaseSizeId;
  onChangeColor: (color: SuitcaseColorId) => void;
  onChangeSize: (size: SuitcaseSizeId) => void;
  onClose: () => void;
}

/**
 * Compact, unobtrusive Liquid Glass Studio Bar floating at the bottom
 * so users watch their live 3D suitcase shift colorways & cosmetic sizes unobstructed.
 */
export function CustomizeDrawer({
  open,
  colorId,
  sizeId,
  onChangeColor,
  onChangeSize,
  onClose,
}: CustomizeDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.98 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-x-0 bottom-0 z-30 safe-bottom safe-x"
        >
          <div className="liquid-glass-strong pointer-events-auto mx-auto max-w-md rounded-3xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-[14.5px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
                  Suitcase Finish
                </h2>
                <p className="text-[11.5px] text-[#6E6E73]">
                  Cosmetic shell material &amp; proportion
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Done customizing"
                className="min-h-[34px] rounded-full bg-[#1D1D1F] px-4 py-1 text-[12.5px] font-medium text-white transition-colors hover:bg-[#323236]"
              >
                Done
              </button>
            </div>

            {/* Tactile colorway swatches (crisp border on Alpine Chalk for light-glass contrast) */}
            <div className="mb-3.5 flex items-center justify-between gap-2">
              {SUITCASE_FINISH_LIST.map((finish) => {
                const selected = finish.id === colorId;
                return (
                  <button
                    key={finish.id}
                    type="button"
                    onClick={() => onChangeColor(finish.id)}
                    aria-label={finish.name}
                    aria-pressed={selected}
                    className="group flex flex-1 flex-col items-center gap-1.5 rounded-2xl py-1.5 transition-colors hover:bg-black/[0.03]"
                  >
                    <span
                      className={[
                        'relative flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-150',
                        selected
                          ? 'scale-105 ring-2 ring-[#1D1D1F] ring-offset-2 ring-offset-white'
                          : finish.id === 'chalk'
                            ? 'ring-1 ring-black/25 group-hover:scale-105'
                            : 'ring-1 ring-black/15 group-hover:scale-105',
                      ].join(' ')}
                      style={{
                        background:
                          finish.finishType === 'metallic'
                            ? `linear-gradient(135deg, #ECEEF2 0%, ${finish.swatch} 55%, #B0B4BC 100%)`
                            : finish.swatch,
                      }}
                    >
                      {selected && (
                        <Check
                          className={[
                            'h-3.5 w-3.5',
                            finish.id === 'obsidian' || finish.id === 'pine'
                              ? 'text-white'
                              : 'text-[#1D1D1F]',
                          ].join(' ')}
                          strokeWidth={2.6}
                        />
                      )}
                    </span>
                    <span
                      className={[
                        'text-[10.5px] font-medium leading-tight',
                        selected ? 'text-[#1D1D1F]' : 'text-[#6E6E73]',
                      ].join(' ')}
                    >
                      {finish.name.split(' ')[1] ?? finish.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Segmented cosmetic size selector */}
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-black/[0.055] p-1">
              {SUITCASE_SIZE_LIST.map((size) => {
                const selected = size.id === sizeId;
                return (
                  <button
                    key={size.id}
                    type="button"
                    onClick={() => onChangeSize(size.id)}
                    aria-pressed={selected}
                    className={[
                      'min-h-[42px] rounded-xl py-1.5 text-center transition-all duration-150',
                      selected
                        ? 'bg-white text-[#1D1D1F] shadow-sm'
                        : 'text-[#6E6E73] hover:text-[#1D1D1F]',
                    ].join(' ')}
                  >
                    <div className="text-[12.5px] font-semibold tracking-[-0.01em]">
                      {size.name}
                    </div>
                    <div className="text-[10px] opacity-70">{size.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const DEFAULT_NEW_TRIP_ITEMS = ['Passport', 'Headphones', 'Sunglasses', 'USB-C Charger'];

interface TripSetupSheetProps {
  open: boolean;
  onClose: () => void;
  onCreateTrip: (data: {
    name: string;
    suitcaseColor: SuitcaseColorId;
    suitcaseSize: SuitcaseSizeId;
    itemLabels: string[];
  }) => void;
}

/**
 * Minimalist Liquid Glass Trip Creator Sheet.
 * Cleanly resets form state each time it opens and deduplicates items on submit.
 */
export function TripSetupSheet({
  open,
  onClose,
  onCreateTrip,
}: TripSetupSheetProps) {
  const [name, setName] = useState('');
  const [colorId, setColorId] = useState<SuitcaseColorId>('titanium');
  const [sizeId, setSizeId] = useState<SuitcaseSizeId>('carry-on');
  const [draftItem, setDraftItem] = useState('');
  const [itemList, setItemList] = useState<string[]>(DEFAULT_NEW_TRIP_ITEMS);

  // Reset form cleanly every time the sheet opens
  useEffect(() => {
    if (open) {
      setName('');
      setColorId('titanium');
      setSizeId('carry-on');
      setDraftItem('');
      setItemList([...DEFAULT_NEW_TRIP_ITEMS]);
    }
  }, [open]);

  const addDraftItem = () => {
    const trimmed = draftItem.trim();
    if (!trimmed) return;
    if (!itemList.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      setItemList((prev) => [...prev, trimmed]);
    }
    setDraftItem('');
  };

  const togglePreset = (label: string) => {
    setItemList((prev) => {
      const exists = prev.some((i) => i.toLowerCase() === label.toLowerCase());
      if (exists) {
        return prev.filter((i) => i.toLowerCase() !== label.toLowerCase());
      }
      return [...prev, label];
    });
  };

  const applyTemplate = (idx: number) => {
    const tpl = STARTER_TRIP_TEMPLATES[idx];
    if (!tpl) return;
    setName(tpl.name);
    setColorId(tpl.suitcaseColor);
    setSizeId(tpl.suitcaseSize);
    setItemList([...tpl.items]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pending = draftItem.trim();
    const merged =
      pending && !itemList.some((i) => i.toLowerCase() === pending.toLowerCase())
        ? [...itemList, pending]
        : itemList;

    onCreateTrip({
      name: name.trim() || 'Weekend Escape',
      suitcaseColor: colorId,
      suitcaseSize: sizeId,
      itemLabels: merged.length > 0 ? merged : ['Passport', 'Headphones', 'USB-C Charger'],
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/[0.14] backdrop-blur-[3px]"
          />

          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 22, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            className="liquid-glass-strong relative z-10 flex max-h-[86dvh] w-full max-w-[440px] flex-col overflow-hidden rounded-t-[28px] sm:rounded-[28px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-black/[0.06] px-5 pb-3.5 pt-4">
              <div>
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                  New Trip
                </h2>
                <p className="text-[12px] text-[#6E6E73]">
                  Choose a case and list what you need to remember
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cancel new trip"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/[0.05] text-[#6E6E73] transition-colors hover:bg-black/[0.09] hover:text-[#1D1D1F]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="subtle-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Trip Name + Starter Templates */}
              <div className="space-y-2">
                <label
                  htmlFor="trip-name-input"
                  className="block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#6E6E73]"
                >
                  Destination or Trip Name
                </label>
                <input
                  id="trip-name-input"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Lisbon, Alpine Ski, Weekend Away"
                  className="w-full rounded-2xl border border-black/[0.09] bg-white/85 px-3.5 py-2.5 text-[14.5px] text-[#1D1D1F] placeholder:text-[#A1A1A6] transition-all focus:border-[#0071E3]/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0071E3]/15"
                />
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <Sparkles className="h-3 w-3 text-[#8E8E93]" />
                  {STARTER_TRIP_TEMPLATES.map((tpl, idx) => (
                    <button
                      key={tpl.name}
                      type="button"
                      onClick={() => applyTemplate(idx)}
                      className="rounded-full bg-black/[0.045] px-2.5 py-1 text-[11px] font-medium text-[#6E6E73] transition-colors hover:bg-black/[0.09] hover:text-[#1D1D1F]"
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Suitcase Variant: Colorway & Cosmetic Size */}
              <div className="space-y-2.5">
                <span className="block text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#6E6E73]">
                  Suitcase Style
                </span>

                <div className="flex items-center justify-between gap-1.5 rounded-2xl bg-black/[0.03] p-2">
                  {SUITCASE_FINISH_LIST.map((finish) => {
                    const selected = finish.id === colorId;
                    return (
                      <button
                        key={finish.id}
                        type="button"
                        onClick={() => setColorId(finish.id)}
                        className="flex flex-1 flex-col items-center gap-1 rounded-xl py-1 transition-colors hover:bg-white/60"
                      >
                        <span
                          className={[
                            'flex h-7 w-7 items-center justify-center rounded-full transition-transform',
                            selected
                              ? 'scale-105 ring-2 ring-[#1D1D1F] ring-offset-2 ring-offset-white'
                              : finish.id === 'chalk'
                                ? 'ring-1 ring-black/25'
                                : 'ring-1 ring-black/15',
                          ].join(' ')}
                          style={{
                            background:
                              finish.finishType === 'metallic'
                                ? `linear-gradient(135deg, #ECEEF2 0%, ${finish.swatch} 55%, #B0B4BC 100%)`
                                : finish.swatch,
                          }}
                        >
                          {selected && (
                            <Check
                              className={[
                                'h-3 w-3',
                                finish.id === 'obsidian' || finish.id === 'pine'
                                  ? 'text-white'
                                  : 'text-[#1D1D1F]',
                              ].join(' ')}
                              strokeWidth={2.8}
                            />
                          )}
                        </span>
                        <span className="text-[10px] font-medium text-[#6E6E73]">
                          {finish.name.split(' ')[1]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-2xl bg-black/[0.05] p-1">
                  {SUITCASE_SIZE_LIST.map((size) => {
                    const selected = size.id === sizeId;
                    return (
                      <button
                        key={size.id}
                        type="button"
                        onClick={() => setSizeId(size.id)}
                        className={[
                          'min-h-[36px] rounded-xl py-1.5 text-center transition-all',
                          selected
                            ? 'bg-white text-[#1D1D1F] shadow-sm'
                            : 'text-[#6E6E73] hover:text-[#1D1D1F]',
                        ].join(' ')}
                      >
                        <div className="text-[12px] font-semibold">{size.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Simple Item List Entry */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[#6E6E73]">
                    Packing Items
                  </span>
                  <span className="text-[11.5px] font-medium text-[#8E8E93] tabular-nums">
                    {itemList.length} selected
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={draftItem}
                    onChange={(e) => setDraftItem(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addDraftItem();
                      }
                    }}
                    placeholder="Type an item & press Enter…"
                    className="min-w-0 flex-1 rounded-2xl border border-black/[0.09] bg-white/85 px-3.5 py-2 text-[13.5px] text-[#1D1D1F] placeholder:text-[#A1A1A6] focus:border-[#0071E3]/50 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addDraftItem}
                    disabled={!draftItem.trim()}
                    aria-label="Add item to trip"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#1D1D1F] text-white transition-opacity disabled:opacity-30"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>

                {itemList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {itemList.map((label) => (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1 rounded-full bg-[#1D1D1F] py-1 pl-3 pr-2 text-[12px] font-medium text-white"
                      >
                        {label}
                        <button
                          type="button"
                          onClick={() => togglePreset(label)}
                          aria-label={`Remove ${label}`}
                          className="rounded-full p-0.5 text-white/70 hover:bg-white/15 hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {QUICK_ADD_PRESETS.filter(
                    (preset) =>
                      !itemList.some(
                        (i) => i.toLowerCase() === preset.label.toLowerCase(),
                      ),
                  )
                    .slice(0, 8)
                    .map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => togglePreset(preset.label)}
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-full border border-black/[0.08] bg-white/75 px-2.5 py-1 text-[11.5px] font-medium text-[#1D1D1F]/80 transition-colors hover:bg-white"
                      >
                        <Plus className="h-3 w-3 text-[#8E8E93]" />
                        {preset.label}
                      </button>
                    ))}
                </div>
              </div>
            </div>

            {/* Footer CTA */}
            <div className="border-t border-black/[0.06] bg-white/55 px-5 py-3.5 safe-bottom">
              <button
                type="submit"
                className="min-h-[46px] w-full rounded-full bg-[#1D1D1F] py-3 text-[14.5px] font-semibold tracking-[-0.01em] text-white transition-all hover:bg-[#2F2F33] active:scale-[0.99]"
              >
                Start Packing
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
