import { useCallback, useEffect, useRef, useState } from 'react';
import { SuitcaseScene } from './components/scene/SuitcaseScene';
import { SetupFlow } from './components/ui/SetupFlow';
import { PackingMinimalHud } from './components/ui/PackingMinimalHud';
import { CompletionOverlay } from './components/ui/CompletionOverlay';
import { TripsSheet } from './components/ui/TripsSheet';
import { usePackingStore } from './db/usePackingStore';
import { SUITCASE_SIZES } from './engine/suitcaseConfig';
import type {
  AppScreen,
  DropPlacement,
  SuitcaseColorId,
  SuitcasePhase,
  SuitcaseSizeId,
} from './types';

const DEFAULT_SELECTED_ITEMS = [
  'Passport',
  'Camera',
  'Headphones',
  'Linen Shirt',
  'Sneakers',
];

export default function App() {
  const {
    initialized,
    hasExistingTrips,
    prefs,
    trips,
    activeTrip,
    items,
    allTripItems,
    createTrip,
    selectTrip,
    deleteTrip,
    syncTripItems,
    updateTripStyle,
    setItemPacked,
    unpackAll,
    toggleSound,
  } = usePackingStore();

  const [screen, setScreen] = useState<AppScreen>('setup_style');
  const [editingItemsOnly, setEditingItemsOnly] = useState(false);
  const [tripsOpen, setTripsOpen] = useState(false);

  // Interactive Setup draft state
  const [draftTripName, setDraftTripName] = useState('');
  const [draftSize, setDraftSize] = useState<SuitcaseSizeId>('hardshell');
  const [draftColor, setDraftColor] = useState<SuitcaseColorId>('red');
  const [draftItems, setDraftItems] = useState<string[]>(DEFAULT_SELECTED_ITEMS);

  // Packing & choreographed macro close-up zip state
  const [phase, setPhase] = useState<SuitcasePhase>('open');
  const [isDraggingItem, setIsDraggingItem] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);

  const bootedRef = useRef(false);
  const carouselDragSlotsRef = useRef(0);
  const syncedTripIdRef = useRef<number | null>(null);
  const hadUnpackedOnTripRef = useRef(false);
  const pendingUnpackAfterReopenRef = useRef(false);

  // Returning users resume their saved trip; first-time users start on Screen 1
  useEffect(() => {
    if (!initialized || bootedRef.current) return;
    bootedRef.current = true;
    if (hasExistingTrips && activeTrip) {
      setScreen('packing');
      setPhase(activeTrip.isCompleted ? 'completed' : 'open');
      syncedTripIdRef.current = activeTrip.id;
    } else {
      setScreen('setup_style');
    }
  }, [initialized, hasExistingTrips, activeTrip]);

  // Sync phase when switching between trips in My Trips or creating a new trip
  useEffect(() => {
    if (!activeTrip?.id) return;
    if (syncedTripIdRef.current !== activeTrip.id) {
      syncedTripIdRef.current = activeTrip.id;
      setPhase(activeTrip.isCompleted ? 'completed' : 'open');
      setZipProgress(activeTrip.isCompleted ? 1 : 0);
      hadUnpackedOnTripRef.current = false;
      pendingUnpackAfterReopenRef.current = false;
    }
  }, [activeTrip?.id, activeTrip?.isCompleted]);

  // When the user packs the FINAL item -> pause briefly for settle -> show "Are you ready to close the suitcase?" prompt!
  useEffect(() => {
    if (screen !== 'packing' || !activeTrip?.id || items.length === 0) return;
    if (items[0].tripId !== activeTrip.id) return;

    const unpackedCount = items.filter((item) => !item.packed).length;
    if (unpackedCount > 0) {
      hadUnpackedOnTripRef.current = true;
      if (phase === 'confirm_close') {
        setPhase('open');
      }
      return;
    }

    if (hadUnpackedOnTripRef.current && phase === 'open') {
      hadUnpackedOnTripRef.current = false;
      const timer = window.setTimeout(() => {
        setPhase('confirm_close');
      }, 360);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [screen, items, activeTrip?.id, phase]);

  const handlePhaseChange = useCallback(
    (nextPhase: SuitcasePhase) => {
      setPhase(nextPhase);

      if (nextPhase === 'completed' && activeTrip?.id) {
        void updateTripStyle(activeTrip.id, { isCompleted: true });
      }

      if (nextPhase === 'open' && pendingUnpackAfterReopenRef.current && activeTrip?.id) {
        pendingUnpackAfterReopenRef.current = false;
        void unpackAll(activeTrip.id);
      }
    },
    [activeTrip?.id, updateTripStyle, unpackAll],
  );

  const handleStepSize = useCallback((next: SuitcaseSizeId) => {
    setDraftSize(next);
  }, []);

  const handleStepColor = useCallback((next: SuitcaseColorId) => {
    setDraftColor(next);
  }, []);

  const handleToggleDraftItem = useCallback((label: string) => {
    setDraftItems((prev) => {
      const exists = prev.some((i) => i.toLowerCase() === label.toLowerCase());
      if (exists) {
        return prev.filter((i) => i.toLowerCase() !== label.toLowerCase());
      }
      return [...prev, label];
    });
  }, []);

  const handleAddCustomDraftItem = useCallback((label: string) => {
    setDraftItems((prev) => {
      if (prev.some((i) => i.toLowerCase() === label.toLowerCase())) return prev;
      return [label, ...prev];
    });
  }, []);

  const handleStartNewSetup = useCallback(() => {
    setTripsOpen(false);
    setEditingItemsOnly(false);
    setDraftTripName('');
    setDraftSize(activeTrip?.suitcaseSize ?? 'hardshell');
    setDraftColor(activeTrip?.suitcaseColor ?? 'red');
    setDraftItems([...DEFAULT_SELECTED_ITEMS]);
    setScreen('setup_style');
  }, [activeTrip?.suitcaseSize, activeTrip?.suitcaseColor]);

  const handleEditCurrentItems = useCallback(() => {
    setEditingItemsOnly(true);
    setDraftItems(items.map((i) => i.label));
    setScreen('setup_items');
  }, [items]);

  const handleFinishSetup = useCallback(async () => {
    if (editingItemsOnly && activeTrip?.id) {
      await syncTripItems(activeTrip.id, draftItems);
      setEditingItemsOnly(false);
      setScreen('packing');
      return;
    }

    const fallbackName = `Trip ${trips.length + 1} · ${SUITCASE_SIZES[draftSize].name}`;
    await createTrip({
      name: draftTripName.trim() || fallbackName,
      suitcaseColor: draftColor,
      suitcaseSize: draftSize,
      itemLabels: draftItems,
    });
    setPhase('open');
    setZipProgress(0);
    setScreen('packing');
  }, [
    editingItemsOnly,
    activeTrip?.id,
    syncTripItems,
    draftItems,
    trips.length,
    draftSize,
    createTrip,
    draftTripName,
    draftColor,
  ]);

  const handleSelectSavedTrip = useCallback(
    async (tripId: number) => {
      const target = trips.find((t) => t.id === tripId);
      await selectTrip(tripId);
      if (target) {
        syncedTripIdRef.current = target.id;
        setPhase(target.isCompleted ? 'completed' : 'open');
        setZipProgress(target.isCompleted ? 1 : 0);
        hadUnpackedOnTripRef.current = false;
      }
      setTripsOpen(false);
      setEditingItemsOnly(false);
      setScreen('packing');
    },
    [trips, selectTrip],
  );

  const handleDeleteSavedTrip = useCallback(
    async (tripId: number) => {
      await deleteTrip(tripId);
    },
    [deleteTrip],
  );

  const handlePackItem = useCallback(
    (itemId: number, placement: DropPlacement) => {
      void setItemPacked(itemId, true, placement);
    },
    [setItemPacked],
  );

  const handleUnpackItem = useCallback(
    (itemId: number) => {
      void setItemPacked(itemId, false);
    },
    [setItemPacked],
  );

  const handleConfirmCloseAndZip = useCallback(() => {
    setZipProgress(0);
    setPhase('closing_lid');
  }, []);

  const handleDeclineClose = useCallback(() => {
    setPhase('open');
  }, []);

  const handleOpenConfirmPrompt = useCallback(() => {
    if (phase === 'open') {
      setPhase('confirm_close');
    }
  }, [phase]);

  const handleReopen = useCallback(() => {
    if (!activeTrip?.id) return;
    pendingUnpackAfterReopenRef.current = false;
    hadUnpackedOnTripRef.current = false;
    void updateTripStyle(activeTrip.id, { isCompleted: false });
    setPhase('reopening');
  }, [activeTrip?.id, updateTripStyle]);

  const handleUnpackAll = useCallback(() => {
    if (!activeTrip?.id) return;
    if (phase === 'completed') {
      pendingUnpackAfterReopenRef.current = true;
      void updateTripStyle(activeTrip.id, { isCompleted: false });
      setPhase('reopening');
    } else {
      void unpackAll(activeTrip.id);
    }
  }, [activeTrip?.id, phase, updateTripStyle, unpackAll]);

  const displayedColor =
    screen === 'packing' ? (activeTrip?.suitcaseColor ?? draftColor) : draftColor;
  const displayedSize =
    screen === 'packing' ? (activeTrip?.suitcaseSize ?? draftSize) : draftSize;

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#FAFAFC]">
      {/* Full-bleed Locked 3D Studio Stage (AgX color vibrancy + zero flicker!) */}
      <SuitcaseScene
        screen={screen}
        colorId={displayedColor}
        sizeId={displayedSize}
        items={items}
        phase={phase}
        carouselDragSlotsRef={carouselDragSlotsRef}
        onPhaseChange={handlePhaseChange}
        onPackItem={handlePackItem}
        onUnpackItem={handleUnpackItem}
        onDraggingItemChange={setIsDraggingItem}
        onZipProgressChange={setZipProgress}
      />

      {/* Interactive Minimalist Multi-Screen Setup Flow (Suitcase -> Color -> Items) */}
      {initialized && (
        <SetupFlow
          screen={screen}
          canDismissToPacking={activeTrip !== null}
          tripCount={trips.length}
          editingItemsOnly={editingItemsOnly}
          tripName={draftTripName}
          sizeId={draftSize}
          colorId={draftColor}
          selectedItems={draftItems}
          carouselDragSlotsRef={carouselDragSlotsRef}
          onTripNameChange={setDraftTripName}
          onStepSize={handleStepSize}
          onStepColor={handleStepColor}
          onToggleItem={handleToggleDraftItem}
          onAddCustomItem={handleAddCustomDraftItem}
          onOpenTrips={() => setTripsOpen(true)}
          onNext={() => {
            if (screen === 'setup_style') setScreen('setup_color');
            else if (screen === 'setup_color') setScreen('setup_items');
          }}
          onBack={() => {
            if (screen === 'setup_color') setScreen('setup_style');
            else if (screen === 'setup_items') setScreen('setup_color');
          }}
          onDismiss={() => {
            setEditingItemsOnly(false);
            setScreen('packing');
          }}
          onStartPacking={() => void handleFinishSetup()}
        />
      )}

      {/* Decluttered Main Packing Stage Chrome + "Ready to close?" Prompt + Macro Zip Bar */}
      {initialized && screen === 'packing' && (
        <PackingMinimalHud
          tripName={activeTrip?.name ?? 'Trips'}
          tripCount={trips.length}
          items={items}
          phase={phase}
          soundEnabled={prefs.soundEnabled}
          hasDraggedBefore={prefs.hasDraggedBefore}
          isDraggingItem={isDraggingItem}
          zipProgress={zipProgress}
          onOpenTrips={() => setTripsOpen(true)}
          onStartNewSetup={handleStartNewSetup}
          onEditItems={handleEditCurrentItems}
          onToggleSound={() => void toggleSound()}
          onConfirmClose={handleConfirmCloseAndZip}
          onDeclineClose={handleDeclineClose}
          onOpenConfirmPrompt={handleOpenConfirmPrompt}
        />
      )}

      {/* Understated Packed & Ready Screen (fades in after macro close-up zip completes!) */}
      {initialized && screen === 'packing' && (
        <CompletionOverlay
          itemCount={items.length}
          phase={phase}
          onReopen={handleReopen}
          onUnpackAll={handleUnpackAll}
          onNewSuitcase={handleStartNewSetup}
        />
      )}

      {/* Saved Trips History & Packed Suitcase Review Sheet */}
      {initialized && (
        <TripsSheet
          open={tripsOpen}
          trips={trips}
          activeTripId={activeTrip?.id ?? null}
          allTripItems={allTripItems}
          onSelectTrip={(id) => void handleSelectSavedTrip(id)}
          onDeleteTrip={(id) => void handleDeleteSavedTrip(id)}
          onStartNewTrip={handleStartNewSetup}
          onClose={() => setTripsOpen(false)}
        />
      )}
    </main>
  );
}
