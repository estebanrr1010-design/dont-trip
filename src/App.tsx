import { useCallback, useEffect, useRef, useState } from 'react';
import { SuitcaseScene } from './components/scene/SuitcaseScene';
import { SetupFlow } from './components/ui/SetupFlow';
import { PackingMinimalHud } from './components/ui/PackingMinimalHud';
import { CompletionOverlay } from './components/ui/CompletionOverlay';
import { usePackingStore } from './db/usePackingStore';
import type {
  AppScreen,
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
    activeTrip,
    items,
    createTrip,
    syncTripItems,
    updateTripStyle,
    setItemPacked,
    unpackAll,
    toggleSound,
  } = usePackingStore();

  const [screen, setScreen] = useState<AppScreen>('setup_style');
  const [editingItemsOnly, setEditingItemsOnly] = useState(false);

  // Interactive Setup draft state (drives the live 3D suitcase during Screens 1 & 2!)
  const [draftSize, setDraftSize] = useState<SuitcaseSizeId>('carry-on');
  const [draftColor, setDraftColor] = useState<SuitcaseColorId>('titanium');
  const [draftItems, setDraftItems] = useState<string[]>(DEFAULT_SELECTED_ITEMS);
  const [carouselPulse, setCarouselPulse] = useState<{ id: number; dir: number }>({
    id: 0,
    dir: 0,
  });

  // Packing & physical zip state
  const [phase, setPhase] = useState<SuitcasePhase>('open');
  const [isDraggingItem, setIsDraggingItem] = useState(false);
  const [isDraggingZipper, setIsDraggingZipper] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);

  const bootedRef = useRef(false);
  const carouselDragRef = useRef(0);
  const syncedTripIdRef = useRef<number | null>(null);
  const hadUnpackedOnTripRef = useRef(false);
  const pendingUnpackAfterReopenRef = useRef(false);

  // On initial launch: returning users resume their saved trip; first-time users start on Screen 1!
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

  // Synchronize packing phase cleanly when switching to a newly created trip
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

  // When the user packs the FINAL item -> settle briefly -> lid closes -> user physically zips!
  useEffect(() => {
    if (screen !== 'packing' || !activeTrip?.id || items.length === 0) return;
    if (items[0].tripId !== activeTrip.id) return;

    const unpackedCount = items.filter((item) => !item.packed).length;
    if (unpackedCount > 0) {
      hadUnpackedOnTripRef.current = true;
      return;
    }

    if (hadUnpackedOnTripRef.current && phase === 'open') {
      hadUnpackedOnTripRef.current = false;
      setPhase('settling');
    }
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

  // Setup carousel handlers
  const handleStepSize = useCallback((next: SuitcaseSizeId, dir: number) => {
    setDraftSize(next);
    setCarouselPulse((p) => ({ id: p.id + 1, dir }));
  }, []);

  const handleStepColor = useCallback((next: SuitcaseColorId, dir: number) => {
    setDraftColor(next);
    setCarouselPulse((p) => ({ id: p.id + 1, dir }));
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
    setEditingItemsOnly(false);
    setDraftSize(activeTrip?.suitcaseSize ?? 'carry-on');
    setDraftColor(activeTrip?.suitcaseColor ?? 'titanium');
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

    await createTrip({
      name: 'My Trip',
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
    createTrip,
    draftColor,
    draftSize,
  ]);

  const handlePackItem = useCallback(
    (itemId: number) => {
      void setItemPacked(itemId, true);
    },
    [setItemPacked],
  );

  const handleUnpackItem = useCallback(
    (itemId: number) => {
      void setItemPacked(itemId, false);
    },
    [setItemPacked],
  );

  const handleCloseToZip = useCallback(() => {
    if (phase !== 'open') return;
    setZipProgress(0);
    setPhase('closing_lid');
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
    if (phase === 'completed' || phase === 'ready_to_zip') {
      pendingUnpackAfterReopenRef.current = true;
      void updateTripStyle(activeTrip.id, { isCompleted: false });
      setPhase('reopening');
    } else {
      void unpackAll(activeTrip.id);
    }
  }, [activeTrip?.id, phase, updateTripStyle, unpackAll]);

  // Display draft style live during Setup Screens 1 & 2, or active trip during Packing!
  const displayedColor =
    screen === 'packing' ? (activeTrip?.suitcaseColor ?? draftColor) : draftColor;
  const displayedSize =
    screen === 'packing' ? (activeTrip?.suitcaseSize ?? draftSize) : draftSize;

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#FAFAFC]">
      {/* Full-bleed Locked 3D Studio Stage (NO free 3D camera orbiting!) */}
      <SuitcaseScene
        screen={screen}
        colorId={displayedColor}
        sizeId={displayedSize}
        items={items}
        phase={phase}
        carouselPulse={carouselPulse}
        carouselDragRef={carouselDragRef}
        onPhaseChange={handlePhaseChange}
        onPackItem={handlePackItem}
        onUnpackItem={handleUnpackItem}
        onDraggingItemChange={setIsDraggingItem}
        onZipProgressChange={setZipProgress}
        onZipDraggingChange={setIsDraggingZipper}
      />

      {/* Interactive Minimalist Multi-Screen Setup Flow (Suitcase -> Color -> Items) */}
      {initialized && (
        <SetupFlow
          screen={screen}
          canDismissToPacking={activeTrip !== null}
          editingItemsOnly={editingItemsOnly}
          sizeId={draftSize}
          colorId={draftColor}
          selectedItems={draftItems}
          carouselDragRef={carouselDragRef}
          onStepSize={handleStepSize}
          onStepColor={handleStepColor}
          onToggleItem={handleToggleDraftItem}
          onAddCustomItem={handleAddCustomDraftItem}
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

      {/* Decluttered Main Packing Stage Chrome & Physical Zip Guide */}
      {initialized && screen === 'packing' && (
        <PackingMinimalHud
          items={items}
          phase={phase}
          soundEnabled={prefs.soundEnabled}
          hasDraggedBefore={prefs.hasDraggedBefore}
          isDraggingItem={isDraggingItem}
          zipProgress={zipProgress}
          isDraggingZipper={isDraggingZipper}
          onStartNewSetup={handleStartNewSetup}
          onEditItems={handleEditCurrentItems}
          onToggleSound={() => void toggleSound()}
          onCloseToZip={handleCloseToZip}
          onReopen={handleReopen}
        />
      )}

      {/* Understated Packed & Ready Screen (fades in ONLY after user physically zips closed!) */}
      {initialized && screen === 'packing' && (
        <CompletionOverlay
          itemCount={items.length}
          phase={phase}
          onReopen={handleReopen}
          onUnpackAll={handleUnpackAll}
          onNewSuitcase={handleStartNewSetup}
        />
      )}
    </main>
  );
}
