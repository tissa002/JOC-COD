import { db } from './db';
import { StoreSettings } from '../types';
import { syncManager } from './syncManager';

export class SettingsService {
  async get() {
    const settings = await db.settings.toArray();
    return settings[0] || null;
  }

  async update(id: string, updates: Partial<StoreSettings>) {
    const existing = await db.settings.get(id);
    const updated = { ...existing, ...updates, id } as StoreSettings;
    await db.settings.put(updated);
    await syncManager.enqueue('settings', 'update', updated);
    return updated;
  }
}

export const settingsService = new SettingsService();
