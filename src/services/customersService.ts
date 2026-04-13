import { db } from './db';
import { Customer } from '../types';
import { syncManager } from './syncManager';

export class CustomersService {
  async getAll() {
    return await db.customers.toArray();
  }

  async getById(id: string) {
    return await db.customers.get(id);
  }

  async add(customer: Customer) {
    await db.customers.add(customer);
    await syncManager.enqueue('customers', 'add', customer);
    return customer;
  }

  async update(id: string, updates: Partial<Customer>) {
    const existing = await db.customers.get(id);
    if (!existing) throw new Error('Customer not found');
    
    const updated = { ...existing, ...updates };
    await db.customers.put(updated);
    await syncManager.enqueue('customers', 'update', updated);
    return updated;
  }

  async delete(id: string) {
    await db.customers.delete(id);
    await syncManager.enqueue('customers', 'delete', { id });
  }

  async updateStats(id: string, orderAmount: number) {
    const customer = await db.customers.get(id);
    if (customer) {
      const updated = {
        ...customer,
        totalOrders: (customer.totalOrders || 0) + 1,
        totalSpent: (customer.totalSpent || 0) + orderAmount,
        lastOrderDate: new Date().toISOString()
      };
      await db.customers.put(updated);
      await syncManager.enqueue('customers', 'update', updated);
      return updated;
    }
    return null;
  }
}

export const customersService = new CustomersService();
