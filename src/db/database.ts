import Dexie, { type EntityTable } from 'dexie';
import type { PackingItem, Trip, UserPreferences } from '../types';

class DontTripDatabase extends Dexie {
  trips!: EntityTable<Trip, 'id'>;
  items!: EntityTable<PackingItem, 'id'>;
  preferences!: EntityTable<UserPreferences, 'id'>;

  constructor() {
    super('DontTripDB');
    this.version(1).stores({
      trips: '++id, name, createdAt, updatedAt',
      items: '++id, tripId, packed, slotIndex, createdAt',
      preferences: 'id',
    });
  }
}

export const db = new DontTripDatabase();

export const DEFAULT_PREFS: UserPreferences = {
  id: 'default',
  activeTripId: null,
  soundEnabled: true,
  hapticsEnabled: true,
  hasDraggedBefore: false,
};
