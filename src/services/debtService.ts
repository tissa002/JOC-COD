import { db } from './db';
import { Debt } from '../types';
import { syncManager } from './syncManager';

export class DebtService {
  async getAll() {
    return await db.debts.toArray();
  }

  async add(debt: Debt) {
    await db.debts.add(debt);
    await syncManager.enqueue('debts', 'add', debt);
    return debt;
  }

  async update(id: string, updates: Partial<Debt>) {
    const existing = await db.debts.get(id);
    if (!existing) throw new Error('Debt not found');
    
    const updated = { ...existing, ...updates };
    await db.debts.put(updated);
    await syncManager.enqueue('debts', 'update', updated);
    return updated;
  }

  async delete(id: string) {
    await db.debts.delete(id);
    await syncManager.enqueue('debts', 'delete', { id });
  }
}

export const debtService = new DebtService();
