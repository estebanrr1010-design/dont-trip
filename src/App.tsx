import { useCallback, useEffect, useRef, useState } from 'react';
import { SuitcaseScene } from './components/scene/SuitcaseScene';
import { TopBar } from './components/ui/TopBar';
import { TripListPopover } from './components/ui/TripListPopover';
import { PackingHud } from './components/ui/PackingHud';
import { CustomizeDrawer, TripSetupSheet } from './components/ui/TripSetupSheet';
import { CompletionOverlay } from './components/ui/CompletionOverlay';
import { usePackingStore } from './db/usePackingStore';
import { soundEngine } from './engine/soundEngine';
import type { SuitcaseColorId, SuitcasePhase, SuitcaseSizeId } from './types';

export default function App() {
  const {
    initialized,
    prefs,
    trips,
    activeTrip,
    items,
    setActiveTrip,
    createTrip,
    updateTripStyle,
    deleteTrip,
    addItem,
    removeItem,
    setItemPacked,
    unpackAll,
    toggleSound,
  } = usePackingStore();

  const [phase, setPhase] = useState<SuitcasePhase>('open');
  const [isDraggingItem, setIsDraggingItem] = useState(false);
  const [tripMenuOpen, setTripMenuOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [newTripOpen, setNewTripOpen] = useState(false);

  const syncedTripIdRef = useRef<number | null>(null);
  // Tracks whether the user has actively had at least 1 unpacked item on the current trip,
  // guaranteeing a reopened 5/5 trip NEVER auto-slams shut on page reload!
  const hadUnpackedOnTripRef = useRef(false);
  const pendingUnpackAfterReopenRef = useRef(false);

  // Synchronize suitcase animation phase whenever switching trips
  useEffect(() => {
    if (!activeTrip?.id) return;
    if (syncedTripIdRef.current !== activeTrip.id) {
      syncedTripIdRef.current = activeTrip.id;
      const startCompleted = activeTrip.isCompleted;
      setPhase(startCompleted ? 'completed' : 'open');
      hadUnpackedOnTripRef.current = false;
      pendingUnpackAfterReopenRef.current = false;
    }
  }, [activeTrip?.id, activeTrip?.isCompleted]);

  // Trigger the choreographed Zip-Up Sequence ONLY when transitioning from >=1 unpacked -> all packed
  useEffect(() => {
    if (!activeTrip?.id || items.length === 0) {
      return;
    }
    // Wait until IndexedDB live query matches the active trip
    if (items[0].tripId !== activeTrip.id) {
      return;
    }

    const unpackedCount = items.filter((item) => !item.packed).length;
    if (unpackedCount > 0) {
      hadUnpackedOnTripRef.current = true;
      return;
    }

    if (hadUnpackedOnTripRef.current && phase === 'open') {
      hadUnpackedOnTripRef.current = false;
      setCustomizeOpen(false);
      setTripMenuOpen(false);
      setPhase('settling');
    }
  }, [items, activeTrip?.id, phase]);

  const openNewTripModal = useCallback(() => {
    setTripMenuOpen(false);
    setCustomizeOpen(false);
    setNewTripOpen(true);
  }, []);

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

  const handleTogglePackFromList = useCallback(
    (itemId: number, packed: boolean) => {
      if (packed) {
        soundEngine.playItemPack();
      } else {
        soundEngine.playReturnBounce();
      }
      void setItemPacked(itemId, packed);
    },
    [setItemPacked],
  );

  const handleZipCase = useCallback(() => {
    if (!activeTrip?.id || phase !== 'open') return;
    setCustomizeOpen(false);
    setTripMenuOpen(false);
    setPhase('closing_lid');
  }, [activeTrip?.id, phase]);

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

  const handleChangeColor = useCallback(
    (color: SuitcaseColorId) => {
      if (!activeTrip?.id) return;
      soundEngine.playDropZoneHover();
      void updateTripStyle(activeTrip.id, { suitcaseColor: color });
    },
    [activeTrip?.id, updateTripStyle],
  );

  const handleChangeSize = useCallback(
    (size: SuitcaseSizeId) => {
      if (!activeTrip?.id) return;
      soundEngine.playDropZoneHover();
      void updateTripStyle(activeTrip.id, { suitcaseSize: size });
    },
    [activeTrip?.id, updateTripStyle],
  );

  const handleCreateTrip = useCallback(
    async (data: {
      name: string;
      suitcaseColor: SuitcaseColorId;
      suitcaseSize: SuitcaseSizeId;
      itemLabels: string[];
    }) => {
      await createTrip(data);
      setPhase('open');
      setCustomizeOpen(false);
    },
    [createTrip],
  );

  const handleAddItem = useCallback(
    (label: string) => {
      if (!activeTrip?.id) return;
      soundEngine.playPickup();
      void addItem(activeTrip.id, label);
    },
    [activeTrip?.id, addItem],
  );

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#FAFAFC]">
      {/* Full-bleed Hero 3D WebGL Studio Stage */}
      <SuitcaseScene
        colorId={activeTrip?.suitcaseColor ?? 'titanium'}
        sizeId={activeTrip?.suitcaseSize ?? 'carry-on'}
        items={items}
        phase={phase}
        customizeOpen={customizeOpen}
        newTripOpen={newTripOpen}
        onPhaseChange={handlePhaseChange}
        onPackItem={handlePackItem}
        onUnpackItem={handleUnpackItem}
        onDraggingItemChange={setIsDraggingItem}
      />

      {/* Minimalist Liquid Glass Floating Top Chrome */}
      {initialized && (
        <TopBar
          activeTrip={activeTrip}
          soundEnabled={prefs.soundEnabled}
          tripMenuOpen={tripMenuOpen}
          customizeOpen={customizeOpen}
          onToggleTripMenu={() => {
            setTripMenuOpen((prev) => !prev);
            setCustomizeOpen(false);
          }}
          onToggleCustomize={() => {
            setCustomizeOpen((prev) => !prev);
            setTripMenuOpen(false);
          }}
          onToggleSound={() => void toggleSound()}
          onOpenNewTrip={openNewTripModal}
        />
      )}

      {/* Saved Trips Liquid Glass Popover (aligned cleanly under TopBar trigger) */}
      <TripListPopover
        open={tripMenuOpen}
        trips={trips}
        activeTripId={activeTrip?.id ?? null}
        onSelectTrip={(id) => void setActiveTrip(id)}
        onDeleteTrip={(id) => void deleteTrip(id)}
        onNewTrip={openNewTripModal}
        onClose={() => setTripMenuOpen(false)}
      />

      {/* Minimalist Bottom Packing HUD */}
      {initialized && (
        <PackingHud
          items={items}
          phase={phase}
          hasDraggedBefore={prefs.hasDraggedBefore}
          isDraggingItem={isDraggingItem}
          hidden={customizeOpen || newTripOpen}
          onAddItem={handleAddItem}
          onRemoveItem={(id) => void removeItem(id)}
          onTogglePackItem={handleTogglePackFromList}
          onZipCase={handleZipCase}
        />
      )}

      {/* Non-blocking Live 3D Suitcase Finish & Size Customizer */}
      <CustomizeDrawer
        open={customizeOpen}
        colorId={activeTrip?.suitcaseColor ?? 'titanium'}
        sizeId={activeTrip?.suitcaseSize ?? 'carry-on'}
        onChangeColor={handleChangeColor}
        onChangeSize={handleChangeSize}
        onClose={() => setCustomizeOpen(false)}
      />

      {/* New Trip & Packing List Creator Sheet */}
      <TripSetupSheet
        open={newTripOpen}
        onClose={() => setNewTripOpen(false)}
        onCreateTrip={(data) => void handleCreateTrip(data)}
      />

      {/* Understated Apple-style Completion Notification (yields to Customize/NewTrip sheets) */}
      <CompletionOverlay
        trip={activeTrip}
        itemCount={items.length}
        phase={phase}
        hidden={customizeOpen || newTripOpen}
        onReopen={handleReopen}
        onUnpackAll={handleUnpackAll}
        onNewTrip={openNewTripModal}
      />
    </main>
  );
}
