import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_PREFS } from './database';
import { inferAssetCategory, STARTER_TRIP_TEMPLATES } from '../engine/itemCatalog';
import { soundEngine } from '../engine/soundEngine';
import type {
  PackingItem,
  SuitcaseColorId,
  SuitcaseSizeId,
  Trip,
  UserPreferences,
} from '../types';

export interface CreateTripInput {
  name: string;
  suitcaseColor: SuitcaseColorId;
  suitcaseSize: SuitcaseSizeId;
  itemLabels: string[];
}

export function usePackingStore() {
  const [initialized, setInitialized] = useState(false);

  // Seed a clean, immediately interactive first-run trip in IndexedDB if empty
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const existingPrefs = await db.preferences.get('default');
      const tripCount = await db.trips.count();

      if (tripCount === 0) {
        const template = STARTER_TRIP_TEMPLATES[0];
        const now = Date.now();
        const tripId = await db.trips.add({
          name: template.name,
          suitcaseColor: template.suitcaseColor,
          suitcaseSize: template.suitcaseSize,
          isCompleted: false,
          createdAt: now,
          updatedAt: now,
        });

        await db.items.bulkAdd(
          template.items.map((label, idx) => ({
            tripId,
            label,
            category: inferAssetCategory(label),
            packed: false,
            slotIndex: idx,
            createdAt: now + idx,
          })),
        );

        await db.preferences.put({
          ...DEFAULT_PREFS,
          activeTripId: tripId,
        });
      } else if (!existingPrefs) {
        const firstTrip = await db.trips.orderBy('updatedAt').reverse().first();
        await db.preferences.put({
          ...DEFAULT_PREFS,
          activeTripId: firstTrip?.id ?? null,
        });
      }

      if (!cancelled) {
        setInitialized(true);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const prefs = useLiveQuery(
    async (): Promise<UserPreferences> => (await db.preferences.get('default')) ?? DEFAULT_PREFS,
    [],
    DEFAULT_PREFS,
  );

  const trips = useLiveQuery(
    async (): Promise<Trip[]> => db.trips.orderBy('updatedAt').reverse().toArray(),
    [],
    [] as Trip[],
  );

  const activeTrip =
    trips.find((t) => t.id === prefs.activeTripId) ?? trips[0] ?? null;

  const items = useLiveQuery(
    async (): Promise<PackingItem[]> => {
      if (!activeTrip?.id) return [];
      return db.items.where('tripId').equals(activeTrip.id).sortBy('createdAt');
    },
    [activeTrip?.id],
    [] as PackingItem[],
  );

  // Keep sound engine synced with user preferences
  useEffect(() => {
    soundEngine.configure(prefs.soundEnabled, prefs.hapticsEnabled);
  }, [prefs.soundEnabled, prefs.hapticsEnabled]);

  const setActiveTrip = useCallback(async (tripId: number) => {
    await db.preferences.put({
      ...(await db.preferences.get('default') ?? DEFAULT_PREFS),
      activeTripId: tripId,
    });
  }, []);

  const createTrip = useCallback(async (input: CreateTripInput): Promise<number> => {
    const now = Date.now();
    const cleanedLabels = input.itemLabels
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const tripId = await db.trips.add({
      name: input.name.trim() || 'Untitled Trip',
      suitcaseColor: input.suitcaseColor,
      suitcaseSize: input.suitcaseSize,
      isCompleted: false,
      createdAt: now,
      updatedAt: now,
    });

    if (cleanedLabels.length > 0) {
      await db.items.bulkAdd(
        cleanedLabels.map((label, idx) => ({
          tripId,
          label,
          category: inferAssetCategory(label),
          packed: false,
          slotIndex: idx,
          createdAt: now + idx,
        })),
      );
    }

    const currentPrefs = (await db.preferences.get('default')) ?? DEFAULT_PREFS;
    await db.preferences.put({
      ...currentPrefs,
      activeTripId: tripId,
    });

    return tripId;
  }, []);

  const updateTripStyle = useCallback(
    async (
      tripId: number,
      updates: Partial<Pick<Trip, 'name' | 'suitcaseColor' | 'suitcaseSize' | 'isCompleted'>>,
    ) => {
      await db.trips.update(tripId, {
        ...updates,
        updatedAt: Date.now(),
      });
    },
    [],
  );

  const deleteTrip = useCallback(async (tripId: number) => {
    await db.items.where('tripId').equals(tripId).delete();
    await db.trips.delete(tripId);
    const remaining = await db.trips.orderBy('updatedAt').reverse().first();
    const currentPrefs = (await db.preferences.get('default')) ?? DEFAULT_PREFS;
    await db.preferences.put({
      ...currentPrefs,
      activeTripId: remaining?.id ?? null,
    });
  }, []);

  const addItem = useCallback(async (tripId: number, label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    const existingCount = await db.items.where('tripId').equals(tripId).count();
    await db.items.add({
      tripId,
      label: trimmed,
      category: inferAssetCategory(trimmed),
      packed: false,
      slotIndex: existingCount,
      createdAt: Date.now(),
    });
    await db.trips.update(tripId, { isCompleted: false, updatedAt: Date.now() });
  }, []);

  const removeItem = useCallback(async (itemId: number) => {
    await db.items.delete(itemId);
  }, []);

  const setItemPacked = useCallback(async (itemId: number, packed: boolean) => {
    const item = await db.items.get(itemId);
    if (!item) return;

    let slotIndex = item.slotIndex;
    if (packed) {
      const packedSiblings = await db.items
        .where('tripId')
        .equals(item.tripId)
        .filter((sibling) => sibling.packed && sibling.id !== itemId)
        .toArray();
      const usedSlots = new Set(packedSiblings.map((s) => s.slotIndex));
      let nextSlot = 0;
      while (usedSlots.has(nextSlot)) nextSlot++;
      slotIndex = nextSlot;
    }

    await db.items.update(itemId, { packed, slotIndex });
    await db.trips.update(item.tripId, { updatedAt: Date.now() });

    const currentPrefs = (await db.preferences.get('default')) ?? DEFAULT_PREFS;
    if (!currentPrefs.hasDraggedBefore && packed) {
      await db.preferences.put({
        ...currentPrefs,
        hasDraggedBefore: true,
      });
    }
  }, []);

  const unpackAll = useCallback(async (tripId: number) => {
    const tripItems = await db.items.where('tripId').equals(tripId).toArray();
    await Promise.all(
      tripItems.map((item, idx) =>
        item.id ? db.items.update(item.id, { packed: false, slotIndex: idx }) : Promise.resolve(),
      ),
    );
    await db.trips.update(tripId, { isCompleted: false, updatedAt: Date.now() });
  }, []);

  const toggleSound = useCallback(async () => {
    const currentPrefs = (await db.preferences.get('default')) ?? DEFAULT_PREFS;
    await db.preferences.put({
      ...currentPrefs,
      soundEnabled: !currentPrefs.soundEnabled,
    });
  }, []);

  return {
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
  };
}
