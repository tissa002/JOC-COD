import { db } from './db';
import { Expense } from '../types';
import { syncManager } from './syncManager';

export class ExpenseService {
  async getAll() {
    return await db.expenses.toArray();
  }

  async add(expense: Expense) {
    await db.expenses.add(expense);
    await syncManager.enqueue('expenses', 'add', expense);
    return expense;
  }

  async update(id: string, updates: Partial<Expense>) {
    const existing = await db.expenses.get(id);
    if (!existing) throw new Error('Expense not found');
    
    const updated = { ...existing, ...updates };
    await db.expenses.put(updated);
    await syncManager.enqueue('expenses', 'update', updated);
    return updated;
  }

  async delete(id: string) {
    await db.expenses.delete(id);
    await syncManager.enqueue('expenses', 'delete', { id });
  }
}

export const expenseService = new ExpenseService();
