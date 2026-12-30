import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, DEFAULT_PREFS } from './database';
import { inferAssetCategory } from '../engine/itemCatalog';
import {
  normalizeSuitcaseColor,
  normalizeSuitcaseStyle,
} from '../engine/suitcaseConfig';
import { soundEngine } from '../engine/soundEngine';
import type {
  DropPlacement,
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
  const [bootDone, setBootDone] = useState(false);
  const [hasExistingTrips, setHasExistingTrips] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      const existingPrefs = await db.preferences.get('default');
      const tripCount = await db.trips.count();

      if (!existingPrefs) {
        const firstTrip = await db.trips.orderBy('updatedAt').reverse().first();
        await db.preferences.put({
          ...DEFAULT_PREFS,
          activeTripId: firstTrip?.id ?? null,
        });
      }

      if (!cancelled) {
        setHasExistingTrips(tripCount > 0);
        setBootDone(true);
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const livePrefs = useLiveQuery(
    async (): Promise<UserPreferences> => (await db.preferences.get('default')) ?? DEFAULT_PREFS,
    [],
  );

  const liveTrips = useLiveQuery(
    async (): Promise<Trip[]> => {
      const rows = await db.trips.orderBy('updatedAt').reverse().toArray();
      return rows.map((t) => ({
        ...t,
        suitcaseColor: normalizeSuitcaseColor(t.suitcaseColor),
        suitcaseSize: normalizeSuitcaseStyle(t.suitcaseSize),
      }));
    },
    [],
  );

  const prefs = livePrefs ?? DEFAULT_PREFS;
  const trips = liveTrips ?? [];
  // Never signal initialized until Dexie live queries have resolved — prevents returning-user boot race!
  const initialized = bootDone && livePrefs !== undefined && liveTrips !== undefined;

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

  // All items grouped by tripId so the Trips History view can preview packed items for every trip!
  const allTripItems = useLiveQuery(
    async (): Promise<Record<number, PackingItem[]>> => {
      const all = await db.items.orderBy('createdAt').toArray();
      const grouped: Record<number, PackingItem[]> = {};
      for (const item of all) {
        if (!grouped[item.tripId]) grouped[item.tripId] = [];
        grouped[item.tripId].push(item);
      }
      return grouped;
    },
    [],
    {} as Record<number, PackingItem[]>,
  );

  useEffect(() => {
    soundEngine.configure(prefs.soundEnabled, prefs.hapticsEnabled);
  }, [prefs.soundEnabled, prefs.hapticsEnabled]);

  const createTrip = useCallback(async (input: CreateTripInput): Promise<number> => {
    const now = Date.now();
    const cleanedLabels = input.itemLabels
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const tripId = await db.trips.add({
      name: input.name.trim() || 'My Trip',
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

    setHasExistingTrips(true);
    return tripId;
  }, []);

  /** Syncs selected item labels onto an existing trip while preserving packed status! */
  const syncTripItems = useCallback(async (tripId: number, desiredLabels: string[]) => {
    const existing = await db.items.where('tripId').equals(tripId).toArray();
    const desiredLower = new Set(desiredLabels.map((l) => l.trim().toLowerCase()));

    // Remove unselected items
    const toRemove = existing.filter((i) => !desiredLower.has(i.label.toLowerCase()));
    if (toRemove.length > 0) {
      await db.items.bulkDelete(toRemove.map((i) => i.id));
    }

    // Add newly selected items
    const existingLower = new Set(existing.map((i) => i.label.toLowerCase()));
    const toAdd = desiredLabels
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !existingLower.has(l.toLowerCase()));

    if (toAdd.length > 0) {
      const now = Date.now();
      const baseIndex = existing.length;
      await db.items.bulkAdd(
        toAdd.map((label, idx) => ({
          tripId,
          label,
          category: inferAssetCategory(label),
          packed: false,
          slotIndex: baseIndex + idx,
          createdAt: now + idx,
        })),
      );
      await db.trips.update(tripId, { isCompleted: false, updatedAt: now });
    }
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

  const setItemPacked = useCallback(
    async (itemId: number, packed: boolean, placement?: DropPlacement) => {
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

        await db.items.update(itemId, {
          packed: true,
          slotIndex,
          dropX: placement?.x,
          dropZ: placement?.z,
          packedY: placement?.y,
          dropYaw: placement?.yaw,
          dropTiltX: placement?.tiltX,
          dropTiltZ: placement?.tiltZ,
        });
      } else {
        await db.items.update(itemId, {
          packed: false,
          slotIndex,
          dropX: undefined,
          dropZ: undefined,
          packedY: undefined,
          dropYaw: undefined,
          dropTiltX: undefined,
          dropTiltZ: undefined,
        });
      }

      await db.trips.update(item.tripId, { updatedAt: Date.now() });

      const currentPrefs = (await db.preferences.get('default')) ?? DEFAULT_PREFS;
      if (!currentPrefs.hasDraggedBefore && packed) {
        await db.preferences.put({
          ...currentPrefs,
          hasDraggedBefore: true,
        });
      }
    },
    [],
  );

  const unpackAll = useCallback(async (tripId: number) => {
    const tripItems = await db.items.where('tripId').equals(tripId).toArray();
    await Promise.all(
      tripItems.map((item, idx) =>
        db.items.update(item.id, {
          packed: false,
          slotIndex: idx,
          dropX: undefined,
          dropZ: undefined,
          packedY: undefined,
          dropYaw: undefined,
          dropTiltX: undefined,
          dropTiltZ: undefined,
        }),
      ),
    );
    await db.trips.update(tripId, { isCompleted: false, updatedAt: Date.now() });
  }, []);

  const selectTrip = useCallback(async (tripId: number) => {
    const currentPrefs = (await db.preferences.get('default')) ?? DEFAULT_PREFS;
    await db.preferences.put({
      ...currentPrefs,
      activeTripId: tripId,
    });
  }, []);

  const deleteTrip = useCallback(async (tripId: number) => {
    await db.items.where('tripId').equals(tripId).delete();
    await db.trips.delete(tripId);
    const remaining = await db.trips.orderBy('updatedAt').reverse().toArray();
    const currentPrefs = (await db.preferences.get('default')) ?? DEFAULT_PREFS;
    const nextActiveId =
      currentPrefs.activeTripId === tripId ? (remaining[0]?.id ?? null) : currentPrefs.activeTripId;
    await db.preferences.put({
      ...currentPrefs,
      activeTripId: nextActiveId,
    });
    setHasExistingTrips(remaining.length > 0);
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
  };
}
