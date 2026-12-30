import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
} from 'lucide-react';
import {
  SUITCASE_FINISHES,
  SUITCASE_FINISH_LIST,
  SUITCASE_SIZES,
  SUITCASE_SIZE_LIST,
} from '../../engine/suitcaseConfig';
import {
  ITEM_GROUP_TABS,
  QUICK_ADD_PRESETS,
  inferAssetCategory,
  type ItemGroupId,
} from '../../engine/itemCatalog';
import { soundEngine } from '../../engine/soundEngine';
import { AppLogo } from './AppLogo';
import { ItemThumbnail } from './ItemThumbnail';
import type { AppScreen, SuitcaseColorId, SuitcaseSizeId } from '../../types';

interface SetupFlowProps {
  screen: AppScreen;
  canDismissToPacking: boolean;
  tripCount: number;
  editingItemsOnly: boolean;
  tripName: string;
  sizeId: SuitcaseSizeId;
  colorId: SuitcaseColorId;
  selectedItems: string[];
  carouselDragSlotsRef: React.MutableRefObject<number>;
  onTripNameChange: (name: string) => void;
  onStepSize: (next: SuitcaseSizeId) => void;
  onStepColor: (next: SuitcaseColorId) => void;
  onToggleItem: (label: string) => void;
  onAddCustomItem: (label: string) => void;
  onOpenTrips: () => void;
  onNext: () => void;
  onBack: () => void;
  onDismiss: () => void;
  onStartPacking: () => void;
}

/**
 * Ultra-minimalist, Apple-native interactive 3-screen setup flow:
 * - Screen 1 (`setup_style`): "What suitcase will you carry?" — silky 1:1 horizontal side-swipe across 3 distinct suitcases
 * - Screen 2 (`setup_color`): "What color is your suitcase?" — silky 1:1 horizontal side-swipe across Red, Blue & Black
 * - Screen 3 (`setup_items`): "What will you carry with you?" — expanded 28-item visual catalog with colorful picture thumbnails
 */
export function SetupFlow({
  screen,
  canDismissToPacking,
  tripCount,
  editingItemsOnly,
  tripName,
  sizeId,
  colorId,
  selectedItems,
  carouselDragSlotsRef,
  onTripNameChange,
  onStepSize,
  onStepColor,
  onToggleItem,
  onAddCustomItem,
  onOpenTrips,
  onNext,
  onBack,
  onDismiss,
  onStartPacking,
}: SetupFlowProps) {
  const [customDraft, setCustomDraft] = useState('');
  const [activeGroup, setActiveGroup] = useState<ItemGroupId>('all');
  const [sessionCustomItems, setSessionCustomItems] = useState<string[]>([]);
  const [slideDir, setSlideDir] = useState(1);

  const swipeStateRef = useRef<{
    pointerId: number;
    startX: number;
    startTime: number;
    lastX: number;
  } | null>(null);

  const sizeIdx = Math.max(
    0,
    SUITCASE_SIZE_LIST.findIndex((s) => s.id === sizeId),
  );
  const colorIdx = Math.max(
    0,
    SUITCASE_FINISH_LIST.findIndex((c) => c.id === colorId),
  );
  const activeSize = SUITCASE_SIZES[sizeId];
  const activeFinish = SUITCASE_FINISHES[colorId];

  const selectSizeByIndex = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(SUITCASE_SIZE_LIST.length - 1, nextIdx));
      if (clamped === sizeIdx) return;
      setSlideDir(clamped > sizeIdx ? 1 : -1);
      soundEngine.playDropZoneHover();
      onStepSize(SUITCASE_SIZE_LIST[clamped].id);
    },
    [sizeIdx, onStepSize],
  );

  const selectColorByIndex = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(SUITCASE_FINISH_LIST.length - 1, nextIdx));
      if (clamped === colorIdx) return;
      setSlideDir(clamped > colorIdx ? 1 : -1);
      soundEngine.playDropZoneHover();
      onStepColor(SUITCASE_FINISH_LIST[clamped].id);
    },
    [colorIdx, onStepColor],
  );

  const stepCarousel = useCallback(
    (dir: number) => {
      if (screen === 'setup_style') {
        const next = (sizeIdx + dir + SUITCASE_SIZE_LIST.length) % SUITCASE_SIZE_LIST.length;
        setSlideDir(dir);
        soundEngine.playDropZoneHover();
        onStepSize(SUITCASE_SIZE_LIST[next].id);
      } else if (screen === 'setup_color') {
        const next = (colorIdx + dir + SUITCASE_FINISH_LIST.length) % SUITCASE_FINISH_LIST.length;
        setSlideDir(dir);
        soundEngine.playDropZoneHover();
        onStepColor(SUITCASE_FINISH_LIST[next].id);
      }
    },
    [screen, sizeIdx, colorIdx, onStepSize, onStepColor],
  );

  useEffect(() => {
    if (screen !== 'setup_style' && screen !== 'setup_color') {
      carouselDragSlotsRef.current = 0;
      swipeStateRef.current = null;
    }
  }, [screen, carouselDragSlotsRef]);

  // Desktop keyboard navigation
  useEffect(() => {
    if (screen !== 'setup_style' && screen !== 'setup_color') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        stepCarousel(1);
      } else if (e.key === 'ArrowLeft') {
        stepCarousel(-1);
      } else if (e.key === 'Enter') {
        soundEngine.playPickup();
        onNext();
      } else if (e.key === 'Escape') {
        if (screen === 'setup_color') onBack();
        else if (canDismissToPacking) onDismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, stepCarousel, onNext, onBack, onDismiss, canDismissToPacking]);

  if (screen === 'packing') return null;

  const stepIndex =
    screen === 'setup_style' ? 0 : screen === 'setup_color' ? 1 : 2;

  const activeIdx = screen === 'setup_style' ? sizeIdx : colorIdx;
  const maxIdx =
    (screen === 'setup_style' ? SUITCASE_SIZE_LIST.length : SUITCASE_FINISH_LIST.length) - 1;

  // Continuous 1:1 horizontal side-swipe gesture directly driving the 3D carousel rail!
  const handleSwipeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    swipeStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startTime: performance.now(),
      lastX: e.clientX,
    };
    carouselDragSlotsRef.current = 0;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  };

  const handleSwipeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = swipeStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    state.lastX = e.clientX;
    const dx = e.clientX - state.startX;
    const widthScale = Math.max(200, Math.min(340, window.innerWidth * 0.62));
    // Dragging left (dx < 0) advances rail forward (+slots) so suitcases follow finger 1:1!
    let slotDelta = -dx / widthScale;

    // Tactile iOS rubber-band resistance past first or last item on rail
    const projected = activeIdx + slotDelta;
    if (projected < 0) {
      slotDelta = -activeIdx + projected * 0.28;
    } else if (projected > maxIdx) {
      slotDelta = maxIdx - activeIdx + (projected - maxIdx) * 0.28;
    }
    carouselDragSlotsRef.current = slotDelta;
  };

  const handleSwipeEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = swipeStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    const elapsed = Math.max(16, performance.now() - state.startTime);
    const velocity = dx / elapsed; // px/ms
    swipeStateRef.current = null;
    carouselDragSlotsRef.current = 0;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }

    const shouldAdvance = dx < -38 || velocity < -0.35;
    const shouldRetreat = dx > 38 || velocity > 0.35;
    if (shouldAdvance && activeIdx < maxIdx) {
      if (screen === 'setup_style') selectSizeByIndex(activeIdx + 1);
      else selectColorByIndex(activeIdx + 1);
    } else if (shouldRetreat && activeIdx > 0) {
      if (screen === 'setup_style') selectSizeByIndex(activeIdx - 1);
      else selectColorByIndex(activeIdx - 1);
    }
  };

  const handleSwipeCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = swipeStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    swipeStateRef.current = null;
    carouselDragSlotsRef.current = 0;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  };

  const submitCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customDraft.trim();
    if (!cleaned) return;
    soundEngine.playPickup();
    setSessionCustomItems((prev) =>
      prev.some((i) => i.toLowerCase() === cleaned.toLowerCase())
        ? prev
        : [cleaned, ...prev],
    );
    onAddCustomItem(cleaned);
    setCustomDraft('');
  };

  // =========================================================================
  // SCREEN 3: EXPANDED VISUAL ITEM PICKER WITH PICTURES NEXT TO EVERY ITEM
  // =========================================================================
  if (screen === 'setup_items') {
    const presetLabelsLower = new Set(QUICK_ADD_PRESETS.map((p) => p.label.toLowerCase()));
    const customLabels: string[] = [];
    const seenCustom = new Set<string>();
    for (const label of [...sessionCustomItems, ...selectedItems]) {
      const low = label.toLowerCase();
      if (!presetLabelsLower.has(low) && !seenCustom.has(low)) {
        seenCustom.add(low);
        customLabels.push(label);
      }
    }

    const filteredPresets =
      activeGroup === 'all'
        ? QUICK_ADD_PRESETS
        : QUICK_ADD_PRESETS.filter((p) => p.group === activeGroup);

    const visibleItems = [
      ...(activeGroup === 'all'
        ? customLabels.map((label) => ({
            label,
            category: inferAssetCategory(label),
          }))
        : []),
      ...filteredPresets.map((p) => ({ label: p.label, category: p.category })),
    ];

    return (
      <motion.section
        key="setup_items"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-30 flex flex-col bg-[#FAFAFC]/96 backdrop-blur-2xl"
      >
        {/* Minimal top navigation */}
        <div className="safe-top safe-x mx-auto flex w-full max-w-2xl items-center justify-between">
          <button
            type="button"
            onClick={editingItemsOnly ? onDismiss : onBack}
            aria-label={editingItemsOnly ? 'Back to suitcase' : 'Previous step'}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#1D1D1F]/80 transition-colors hover:bg-black/[0.05] active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.8} />
          </button>

          {!editingItemsOnly ? (
            <StepDots active={stepIndex} />
          ) : (
            <span className="text-[12px] font-medium text-[#8E8E93]">Edit List</span>
          )}

          <div className="w-10" aria-hidden="true" />
        </div>

        {/* Centered clean heading + custom input + horizontal category filter pills */}
        <div className="mx-auto w-full max-w-2xl px-4 pb-2.5 pt-2.5 text-center sm:px-6">
          <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[#1D1D1F] sm:text-[31px]">
            What will you carry with you?
          </h1>
          <p className="mt-0.5 text-[13.5px] text-[#6E6E73]">
            Tap items to pack or add anything else.
          </p>

          {!editingItemsOnly && (
            <input
              type="text"
              value={tripName}
              onChange={(e) => onTripNameChange(e.target.value)}
              onBlur={() => window.scrollTo(0, 0)}
              enterKeyHint="done"
              placeholder="Trip name (e.g. Kyoto Weekend)"
              className="mt-2.5 min-h-[44px] w-full rounded-2xl bg-white px-4 text-[16px] font-medium text-[#1D1D1F] placeholder:font-normal placeholder:text-[#A1A1A6] shadow-[0_0_0_0.5px_rgba(0,0,0,0.09)] focus:outline-none focus:ring-2 focus:ring-[#1D1D1F]/15 sm:text-[14.5px]"
            />
          )}

          <form onSubmit={submitCustom} className="mt-2 flex items-center gap-2">
            <input
              type="text"
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              onBlur={() => window.scrollTo(0, 0)}
              enterKeyHint="done"
              placeholder="Add something else…"
              className="min-h-[44px] min-w-0 flex-1 rounded-2xl bg-white px-4 text-[16px] text-[#1D1D1F] placeholder:text-[#A1A1A6] shadow-[0_0_0_0.5px_rgba(0,0,0,0.09)] focus:outline-none focus:ring-2 focus:ring-[#1D1D1F]/15 sm:text-[14.5px]"
            />
            <button
              type="submit"
              disabled={!customDraft.trim()}
              aria-label="Add custom item"
              className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-2xl bg-[#1D1D1F] text-white transition-opacity disabled:opacity-25"
            >
              <Plus className="h-5 w-5" />
            </button>
          </form>

          {/* Sleek scrollable category tabs */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {ITEM_GROUP_TABS.map((tab) => {
              const active = tab.id === activeGroup;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveGroup(tab.id)}
                  className={[
                    'shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all',
                    active
                      ? 'bg-[#1D1D1F] text-white shadow-xs'
                      : 'bg-black/[0.045] text-[#6E6E73] hover:bg-black/[0.08] hover:text-[#1D1D1F]',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Visual 2-column picture catalog (every item has a colorful studio picture thumbnail!) */}
        <div className="subtle-scroll mx-auto w-full max-w-2xl flex-1 overflow-y-auto px-4 pb-5 pt-1 sm:px-6">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {visibleItems.map(({ label, category }) => {
              const isSelected = selectedItems.some(
                (i) => i.toLowerCase() === label.toLowerCase(),
              );
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    soundEngine.playDropZoneHover();
                    onToggleItem(label);
                  }}
                  aria-pressed={isSelected}
                  className={[
                    'flex min-h-[58px] items-center gap-2.5 rounded-2xl p-2 pr-3 text-left transition-all duration-150 active:scale-[0.98]',
                    isSelected
                      ? 'bg-[#1D1D1F] text-white shadow-sm'
                      : 'bg-white text-[#1D1D1F] shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.025)] hover:bg-white/90',
                  ].join(' ')}
                >
                  <ItemThumbnail category={category} selected={isSelected} />
                  <span className="min-w-0 flex-1 truncate text-[13px] font-medium tracking-[-0.01em] sm:text-[13.5px]">
                    {label}
                  </span>
                  <span
                    className={[
                      'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full transition-all',
                      isSelected
                        ? 'bg-white text-[#1D1D1F]'
                        : 'border border-black/15 bg-transparent',
                    ].join(' ')}
                  >
                    {isSelected && <Check className="h-3 w-3" strokeWidth={2.9} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Single minimalist bottom CTA */}
        <div className="safe-bottom mx-auto w-full max-w-2xl px-4 pt-2.5 sm:px-6">
          <button
            type="button"
            disabled={selectedItems.length === 0}
            onClick={() => {
              soundEngine.playPickup();
              onStartPacking();
            }}
            className="min-h-[50px] w-full rounded-full bg-[#1D1D1F] py-3.5 text-[15px] font-semibold tracking-[-0.015em] text-white transition-all hover:bg-[#323236] active:scale-[0.99] disabled:opacity-30"
          >
            {editingItemsOnly
              ? `Save List · ${selectedItems.length}`
              : `Start Packing · ${selectedItems.length}`}
          </button>
        </div>
      </motion.section>
    );
  }

  // =========================================================================
  // SCREENS 1 & 2: SILKY LIVE 3D SIDE-SWIPING CAROUSELS (STYLE & COLOR)
  // =========================================================================
  const isStyleScreen = screen === 'setup_style';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Top Bar: Quiet step dots & optional subtle back button */}
      <div className="safe-top safe-x mx-auto flex w-full max-w-5xl items-center justify-between">
        {isStyleScreen ? (
          canDismissToPacking ? (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Back to current suitcase"
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full text-[#1D1D1F]/75 transition-colors hover:bg-black/[0.05]"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={1.8} />
            </button>
          ) : (
            <div className="flex h-10 w-10 items-center justify-center">
              <AppLogo className="h-8 w-8" />
            </div>
          )
        ) : (
          <button
            type="button"
            onClick={onBack}
            aria-label="Previous step"
            className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full text-[#1D1D1F]/75 transition-colors hover:bg-black/[0.05]"
          >
            <ArrowLeft className="h-5 w-5" strokeWidth={1.8} />
          </button>
        )}

        <StepDots active={stepIndex} />

        {tripCount > 0 ? (
          <button
            type="button"
            onClick={onOpenTrips}
            className="liquid-glass pointer-events-auto flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium text-[#1D1D1F] transition-colors hover:bg-white/95 active:scale-95"
          >
            <span>Trips</span>
            <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-black/[0.08] px-1 text-[10.5px] font-semibold tabular-nums">
              {tripCount}
            </span>
          </button>
        ) : (
          <div className="w-10" aria-hidden="true" />
        )}
      </div>

      {/* Serene Centered Prompt Title */}
      <div className="mx-auto w-full max-w-lg px-6 pt-3 text-center">
        <AnimatePresence mode="wait">
          <motion.h1
            key={screen}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="text-[26px] font-semibold leading-tight tracking-[-0.03em] text-[#1D1D1F] sm:text-[34px]"
          >
            {isStyleScreen
              ? 'What suitcase will you carry?'
              : 'What color is your suitcase?'}
          </motion.h1>
        </AnimatePresence>
      </div>

      {/* Full-width transparent 1:1 horizontal side-swipe stage (drives live 3D carousel rail!) */}
      <div
        onPointerDown={handleSwipeStart}
        onPointerMove={handleSwipeMove}
        onPointerUp={handleSwipeEnd}
        onPointerCancel={handleSwipeCancel}
        className="pointer-events-auto relative mx-auto flex w-full max-w-6xl flex-1 cursor-grab items-center justify-between px-8 active:cursor-grabbing sm:px-10"
        style={{ touchAction: 'pan-y' }}
      >
        <button
          type="button"
          onClick={() => stepCarousel(-1)}
          aria-label={isStyleScreen ? 'Previous suitcase' : 'Previous color'}
          className="liquid-glass hidden h-11 w-11 items-center justify-center rounded-full text-[#1D1D1F]/75 transition-all hover:bg-white/95 hover:text-[#1D1D1F] active:scale-95 sm:flex"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.9} />
        </button>

        <button
          type="button"
          onClick={() => stepCarousel(1)}
          aria-label={isStyleScreen ? 'Next suitcase' : 'Next color'}
          className="liquid-glass hidden h-11 w-11 items-center justify-center rounded-full text-[#1D1D1F]/75 transition-all hover:bg-white/95 hover:text-[#1D1D1F] active:scale-95 sm:flex"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={1.9} />
        </button>
      </div>

      {/* Directional Side-Sliding Label + Compact Mobile Flanking Arrows + Tactile Dots / Swatches */}
      <div className="safe-bottom pointer-events-auto mx-auto flex w-full max-w-sm flex-col items-center gap-4 px-6 text-center">
        <div className="flex w-full items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => stepCarousel(-1)}
            aria-label={isStyleScreen ? 'Previous suitcase' : 'Previous color'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.045] text-[#1D1D1F]/75 transition-colors hover:bg-black/[0.08] active:scale-95 sm:hidden"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2} />
          </button>

          <div className="relative h-[56px] min-w-[235px] overflow-hidden sm:min-w-[300px]">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={isStyleScreen ? sizeId : colorId}
                initial={{ opacity: 0, x: slideDir * 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: slideDir * -28 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 flex flex-col items-center justify-center"
              >
                <div className="whitespace-nowrap text-[19px] font-semibold leading-tight tracking-[-0.02em] text-[#1D1D1F]">
                  {isStyleScreen ? activeSize.name : activeFinish.name}
                </div>
                <div className="mt-0.5 whitespace-nowrap text-[13px] leading-snug text-[#6E6E73]">
                  {isStyleScreen ? activeSize.description : activeFinish.subtitle}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <button
            type="button"
            onClick={() => stepCarousel(1)}
            aria-label={isStyleScreen ? 'Next suitcase' : 'Next color'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.045] text-[#1D1D1F]/75 transition-colors hover:bg-black/[0.08] active:scale-95 sm:hidden"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        {/* Selector pills for 3 suitcase styles, or Red / Blue / Black swatches for colors */}
        {isStyleScreen ? (
          <div className="flex items-center gap-2.5" role="tablist" aria-label="Suitcase models">
            {SUITCASE_SIZE_LIST.map((style, idx) => {
              const selected = style.id === sizeId;
              return (
                <button
                  key={style.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={style.name}
                  onClick={() => selectSizeByIndex(idx)}
                  className={[
                    'h-2 rounded-full transition-all duration-200',
                    selected ? 'w-7 bg-[#1D1D1F]' : 'w-2 bg-black/20 hover:bg-black/35',
                  ].join(' ')}
                />
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-4" role="tablist" aria-label="Suitcase colors">
            {SUITCASE_FINISH_LIST.map((finish, idx) => {
              const selected = finish.id === colorId;
              return (
                <button
                  key={finish.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={finish.name}
                  onClick={() => selectColorByIndex(idx)}
                  className={[
                    'h-9 w-9 rounded-full transition-transform duration-150',
                    selected
                      ? 'scale-110 ring-2 ring-[#1D1D1F] ring-offset-2 ring-offset-[#FAFAFC]'
                      : 'ring-1 ring-black/15 hover:scale-105',
                  ].join(' ')}
                  style={{
                    background: `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.28) 0%, ${finish.swatch} 58%, ${finish.swatchRing} 100%)`,
                  }}
                />
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            soundEngine.playPickup();
            onNext();
          }}
          className="mt-0.5 min-h-[50px] w-full max-w-[260px] rounded-full bg-[#1D1D1F] px-8 py-3 text-[15px] font-semibold tracking-[-0.015em] text-white transition-all hover:bg-[#323236] active:scale-[0.98]"
        >
          Continue
        </button>
      </div>
    </div>
  );
}

function StepDots({ active }: { active: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={[
            'h-1.5 rounded-full transition-all duration-200',
            i === active ? 'w-5 bg-[#1D1D1F]' : 'w-1.5 bg-black/15',
          ].join(' ')}
        />
      ))}
    </div>
  );
}
