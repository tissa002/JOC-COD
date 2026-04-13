import { db } from './db';
import { StaffMember } from '../types';
import { syncManager } from './syncManager';

export class StaffService {
  async getAll() {
    return await db.staff.toArray();
  }

  async add(member: StaffMember) {
    await db.staff.put(member);
    await syncManager.enqueue('staff', 'update', member);
    return member;
  }

  async update(id: string, updates: Partial<StaffMember>) {
    const existing = await db.staff.get(id);
    const updated = { ...existing, ...updates, id } as StaffMember;
    await db.staff.put(updated);
    await syncManager.enqueue('staff', 'update', updated);
    return updated;
  }

  async delete(id: string) {
    await db.staff.delete(id);
    await syncManager.enqueue('staff', 'delete', { id });
  }
}

export const staffService = new StaffService();
