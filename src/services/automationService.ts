import { db } from './db';
import { Automation } from '../types';
import { syncManager } from './syncManager';

export class AutomationService {
  async getAll() {
    return await db.automations.toArray();
  }

  async add(automation: Automation) {
    await db.automations.add(automation);
    await syncManager.enqueue('automations', 'add', automation);
    return automation;
  }

  async update(id: string, updates: Partial<Automation>) {
    const existing = await db.automations.get(id);
    if (!existing) throw new Error('Automation not found');
    
    const updated = { ...existing, ...updates };
    await db.automations.put(updated);
    await syncManager.enqueue('automations', 'update', updated);
    return updated;
  }

  async delete(id: string) {
    await db.automations.delete(id);
    await syncManager.enqueue('automations', 'delete', { id });
  }
}

export const automationService = new AutomationService();
