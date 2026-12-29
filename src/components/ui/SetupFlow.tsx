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
import { QUICK_ADD_PRESETS } from '../../engine/itemCatalog';
import { soundEngine } from '../../engine/soundEngine';
import { AppLogo } from './AppLogo';
import type { AppScreen, SuitcaseColorId, SuitcaseSizeId } from '../../types';

interface SetupFlowProps {
  screen: AppScreen;
  canDismissToPacking: boolean;
  editingItemsOnly: boolean;
  sizeId: SuitcaseSizeId;
  colorId: SuitcaseColorId;
  selectedItems: string[];
  carouselDragRef: React.MutableRefObject<number>;
  onStepSize: (next: SuitcaseSizeId, dir: number) => void;
  onStepColor: (next: SuitcaseColorId, dir: number) => void;
  onToggleItem: (label: string) => void;
  onAddCustomItem: (label: string) => void;
  onNext: () => void;
  onBack: () => void;
  onDismiss: () => void;
  onStartPacking: () => void;
}

const SIZE_DESCRIPTIONS: Record<SuitcaseSizeId, string> = {
  weekender: 'Compact & agile',
  'carry-on': 'Classic cabin silhouette',
  'check-in': 'Generous extended trunk',
};

/**
 * Ultra-minimalist, Apple-native interactive 3-screen setup flow:
 * - Screen 1 (`setup_style`): "What suitcase will you carry?" — 1:1 horizontal swipe on live 3D suitcase
 * - Screen 2 (`setup_color`): "What color is your suitcase?" — 1:1 horizontal swipe across finishes
 * - Screen 3 (`setup_items`): "What will you carry with you?" — serene 2-column checklist with custom input right above the fold
 */
export function SetupFlow({
  screen,
  canDismissToPacking,
  editingItemsOnly,
  sizeId,
  colorId,
  selectedItems,
  carouselDragRef,
  onStepSize,
  onStepColor,
  onToggleItem,
  onAddCustomItem,
  onNext,
  onBack,
  onDismiss,
  onStartPacking,
}: SetupFlowProps) {
  const [customDraft, setCustomDraft] = useState('');
  const [sessionCustomItems, setSessionCustomItems] = useState<string[]>([]);
  const swipeStateRef = useRef<{ pointerId: number; startX: number } | null>(null);

  const sizeIdx = SUITCASE_SIZE_LIST.findIndex((s) => s.id === sizeId);
  const colorIdx = SUITCASE_FINISH_LIST.findIndex((c) => c.id === colorId);
  const activeSize = SUITCASE_SIZES[sizeId];
  const activeFinish = SUITCASE_FINISHES[colorId];

  const slideSize = useCallback(
    (dir: number) => {
      const nextIdx =
        (sizeIdx + dir + SUITCASE_SIZE_LIST.length) % SUITCASE_SIZE_LIST.length;
      soundEngine.playDropZoneHover();
      onStepSize(SUITCASE_SIZE_LIST[nextIdx].id, dir);
    },
    [sizeIdx, onStepSize],
  );

  const slideColor = useCallback(
    (dir: number) => {
      const nextIdx =
        (colorIdx + dir + SUITCASE_FINISH_LIST.length) % SUITCASE_FINISH_LIST.length;
      soundEngine.playDropZoneHover();
      onStepColor(SUITCASE_FINISH_LIST[nextIdx].id, dir);
    },
    [colorIdx, onStepColor],
  );

  // Reset live drag offset whenever leaving carousel screens
  useEffect(() => {
    if (screen !== 'setup_style' && screen !== 'setup_color') {
      carouselDragRef.current = 0;
      swipeStateRef.current = null;
    }
  }, [screen, carouselDragRef]);

  // Desktop keyboard navigation (arrows + Enter to continue + Escape to step back)
  useEffect(() => {
    if (screen !== 'setup_style' && screen !== 'setup_color') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (screen === 'setup_style') slideSize(1);
        else slideColor(1);
      } else if (e.key === 'ArrowLeft') {
        if (screen === 'setup_style') slideSize(-1);
        else slideColor(-1);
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
  }, [screen, slideSize, slideColor, onNext, onBack, onDismiss, canDismissToPacking]);

  if (screen === 'packing') return null;

  const stepIndex =
    screen === 'setup_style' ? 0 : screen === 'setup_color' ? 1 : 2;

  const handleSwipeStart = (e: React.PointerEvent<HTMLDivElement>) => {
    // Never hijack clicks/presses on child buttons
    if ((e.target as HTMLElement).closest('button')) return;
    swipeStateRef.current = { pointerId: e.pointerId, startX: e.clientX };
    carouselDragRef.current = 0;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
  };

  const handleSwipeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = swipeStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    // Tactile rubber-banded 1:1 3D slide feedback following user's finger/mouse
    const damped = Math.max(-0.55, Math.min(0.55, (dx / 220) * 0.55));
    carouselDragRef.current = damped;
  };

  const handleSwipeEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = swipeStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startX;
    swipeStateRef.current = null;
    carouselDragRef.current = 0;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
    if (Math.abs(dx) < 34) return;
    const dir = dx < 0 ? 1 : -1;
    if (screen === 'setup_style') slideSize(dir);
    else if (screen === 'setup_color') slideColor(dir);
  };

  const handleSwipeCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = swipeStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    swipeStateRef.current = null;
    carouselDragRef.current = 0;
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

  // Combine curated presets + session/existing custom items (unchecking keeps custom items visible!)
  const presetLabels = QUICK_ADD_PRESETS.map((p) => p.label);
  const customLabels: string[] = [];
  const seenLower = new Set(presetLabels.map((p) => p.toLowerCase()));
  for (const label of [...sessionCustomItems, ...selectedItems]) {
    const low = label.toLowerCase();
    if (!seenLower.has(low)) {
      seenLower.add(low);
      customLabels.push(label);
    }
  }
  const allListOptions = [...customLabels, ...presetLabels];

  // =========================================================================
  // SCREEN 3: FULL-SCREEN SERENE ITEM PICKER ("What will you carry with you?")
  // =========================================================================
  if (screen === 'setup_items') {
    return (
      <motion.section
        key="setup_items"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-0 z-30 flex flex-col bg-[#FAFAFC]/95 backdrop-blur-2xl"
      >
        {/* Minimal top navigation */}
        <div className="safe-top safe-x mx-auto flex w-full max-w-xl items-center justify-between">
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

        {/* Centered clean heading + immediately accessible custom item input right above the fold */}
        <div className="mx-auto w-full max-w-xl px-5 pb-3 pt-3 text-center sm:px-6 sm:pt-4">
          <h1 className="text-[25px] font-semibold tracking-[-0.03em] text-[#1D1D1F] sm:text-[32px]">
            What will you carry with you?
          </h1>
          <p className="mt-1 text-[14px] text-[#6E6E73]">
            Choose from the list or add your own.
          </p>

          <form onSubmit={submitCustom} className="mt-3.5 flex items-center gap-2">
            <input
              type="text"
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              placeholder="Add something else…"
              className="min-h-[44px] min-w-0 flex-1 rounded-2xl bg-white px-4 text-[14px] text-[#1D1D1F] placeholder:text-[#A1A1A6] shadow-[0_0_0_0.5px_rgba(0,0,0,0.09)] focus:outline-none focus:ring-2 focus:ring-[#1D1D1F]/15"
            />
            <button
              type="submit"
              disabled={!customDraft.trim()}
              aria-label="Add custom item"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#1D1D1F] text-white transition-opacity disabled:opacity-25"
            >
              <Plus className="h-5 w-5" />
            </button>
          </form>
        </div>

        {/* Airy 2-column selectable checklist (fits all presets cleanly above the fold on mobile too!) */}
        <div className="subtle-scroll mx-auto w-full max-w-xl flex-1 overflow-y-auto px-5 pb-5 pt-1 sm:px-6">
          <div className="grid grid-cols-2 gap-2">
            {allListOptions.map((label) => {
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
                    'flex min-h-[48px] items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left transition-all duration-150 active:scale-[0.98] sm:min-h-[52px] sm:px-4',
                    isSelected
                      ? 'bg-[#1D1D1F] text-white shadow-sm'
                      : 'bg-white text-[#1D1D1F] shadow-[0_0_0_0.5px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.025)] hover:bg-white/90',
                  ].join(' ')}
                >
                  <span className="truncate text-[13.5px] font-medium tracking-[-0.01em] sm:text-[14.5px]">
                    {label}
                  </span>
                  <span
                    className={[
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-all',
                      isSelected
                        ? 'bg-white text-[#1D1D1F]'
                        : 'border border-black/15 bg-transparent',
                    ].join(' ')}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" strokeWidth={2.7} />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Single minimalist bottom CTA */}
        <div className="safe-bottom mx-auto w-full max-w-xl px-5 pt-2.5 sm:px-6">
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
  // SCREENS 1 & 2: LIVE 3D SWIPE CAROUSELS (SUITCASE STYLE & COLORWAY)
  // =========================================================================
  const isStyleScreen = screen === 'setup_style';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Top Bar: Quiet step dots & optional subtle back button (aligned consistently to max-w-5xl!) */}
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
            <div className="flex h-10 w-10 items-center justify-center text-[#1D1D1F]">
              <AppLogo className="h-6 w-6" />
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

        <div className="w-10" aria-hidden="true" />
      </div>

      {/* Serene Centered Prompt Title above the live 3D suitcase */}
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

      {/* Full-width transparent 1:1 horizontal swipe stage (desktop-only wide side chevrons; zero mobile overlap!) */}
      <div
        onPointerDown={handleSwipeStart}
        onPointerMove={handleSwipeMove}
        onPointerUp={handleSwipeEnd}
        onPointerCancel={handleSwipeCancel}
        className="pointer-events-auto relative mx-auto flex w-full max-w-6xl flex-1 cursor-grab items-center justify-between px-10 active:cursor-grabbing"
        style={{ touchAction: 'pan-y' }}
      >
        <button
          type="button"
          onClick={() => {
            if (isStyleScreen) slideSize(-1);
            else slideColor(-1);
          }}
          aria-label={isStyleScreen ? 'Previous suitcase' : 'Previous color'}
          className="liquid-glass hidden h-11 w-11 items-center justify-center rounded-full text-[#1D1D1F]/75 transition-all hover:bg-white/95 hover:text-[#1D1D1F] active:scale-95 sm:flex"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.9} />
        </button>

        <button
          type="button"
          onClick={() => {
            if (isStyleScreen) slideSize(1);
            else slideColor(1);
          }}
          aria-label={isStyleScreen ? 'Next suitcase' : 'Next color'}
          className="liquid-glass hidden h-11 w-11 items-center justify-center rounded-full text-[#1D1D1F]/75 transition-all hover:bg-white/95 hover:text-[#1D1D1F] active:scale-95 sm:flex"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={1.9} />
        </button>
      </div>

      {/* Minimalist Bottom Selection Label (+ compact mobile-only flanking arrows), Interactive Dots & Primary CTA */}
      <div className="safe-bottom pointer-events-auto mx-auto flex w-full max-w-sm flex-col items-center gap-4 px-6 text-center">
        <div className="flex w-full items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => {
              if (isStyleScreen) slideSize(-1);
              else slideColor(-1);
            }}
            aria-label={isStyleScreen ? 'Previous suitcase' : 'Previous color'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.045] text-[#1D1D1F]/75 transition-colors hover:bg-black/[0.08] active:scale-95 sm:hidden"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2} />
          </button>

          <AnimatePresence mode="wait">
            <motion.div
              key={isStyleScreen ? sizeId : colorId}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="min-w-[164px]"
            >
              <div className="text-[19px] font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                {isStyleScreen ? activeSize.name : activeFinish.name}
              </div>
              <div className="mt-0.5 text-[13px] text-[#6E6E73]">
                {isStyleScreen ? SIZE_DESCRIPTIONS[sizeId] : activeFinish.subtitle}
              </div>
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            onClick={() => {
              if (isStyleScreen) slideSize(1);
              else slideColor(1);
            }}
            aria-label={isStyleScreen ? 'Next suitcase' : 'Next color'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.045] text-[#1D1D1F]/75 transition-colors hover:bg-black/[0.08] active:scale-95 sm:hidden"
          >
            <ChevronRight className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        {/* Interactive selector dots (minimalist pips for sizes, tactile finish circles for colors) */}
        {isStyleScreen ? (
          <div className="flex items-center gap-2.5" role="tablist" aria-label="Suitcase models">
            {SUITCASE_SIZE_LIST.map((size, idx) => {
              const selected = size.id === sizeId;
              return (
                <button
                  key={size.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={size.name}
                  onClick={() => {
                    if (selected) return;
                    soundEngine.playDropZoneHover();
                    onStepSize(size.id, idx > sizeIdx ? 1 : -1);
                  }}
                  className={[
                    'h-2 rounded-full transition-all duration-200',
                    selected ? 'w-7 bg-[#1D1D1F]' : 'w-2 bg-black/20 hover:bg-black/35',
                  ].join(' ')}
                />
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-3.5" role="tablist" aria-label="Suitcase colors">
            {SUITCASE_FINISH_LIST.map((finish, idx) => {
              const selected = finish.id === colorId;
              return (
                <button
                  key={finish.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-label={finish.name}
                  onClick={() => {
                    if (selected) return;
                    soundEngine.playDropZoneHover();
                    onStepColor(finish.id, idx > colorIdx ? 1 : -1);
                  }}
                  className={[
                    'h-8 w-8 rounded-full transition-transform duration-150',
                    selected
                      ? 'scale-110 ring-2 ring-[#1D1D1F] ring-offset-2 ring-offset-[#FAFAFC]'
                      : finish.id === 'chalk'
                        ? 'ring-1 ring-black/25 hover:scale-105'
                        : 'ring-1 ring-black/15 hover:scale-105',
                  ].join(' ')}
                  style={{
                    background:
                      finish.finishType === 'metallic'
                        ? `linear-gradient(135deg, #ECEEF2 0%, ${finish.swatch} 55%, #A6ABB4 100%)`
                        : finish.swatch,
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
