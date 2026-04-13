import { db } from './db';
import { ShippingCompany, Order } from '../types';
import { syncManager } from './syncManager';

export class ShippingService {
  async getAll() {
    return await db.shippingCompanies.toArray();
  }

  async add(company: ShippingCompany) {
    await db.shippingCompanies.add(company);
    await syncManager.enqueue('shippingCompanies', 'add', company);
    return company;
  }

  async update(id: string, updates: Partial<ShippingCompany>) {
    const existing = await db.shippingCompanies.get(id);
    if (!existing) throw new Error('Shipping company not found');
    
    const updated = { ...existing, ...updates };
    await db.shippingCompanies.put(updated);
    await syncManager.enqueue('shippingCompanies', 'update', updated);
    return updated;
  }

  async delete(id: string) {
    await db.shippingCompanies.delete(id);
    await syncManager.enqueue('shippingCompanies', 'delete', { id });
  }

  async sendToShipping(orderIds: string[], companyId: string) {
    const company = await db.shippingCompanies.get(companyId);
    if (!company) throw new Error('Shipping company not found');

    const orders = await db.orders.where('id').anyOf(orderIds).toArray();
    
    console.log(`Sending ${orders.length} orders to ${company.name}`);
    
    const response = await fetch('/api/shipping/send-orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderIds, companyId })
    });

    if (!response.ok) throw new Error('Failed to send orders to shipping company');
    
    const { results } = await response.json();
    
    for (const result of results) {
      await db.orders.update(result.orderId, {
        trackingNumber: result.trackingNumber,
        status: 'Expédié',
        shippingCompanyId: companyId,
        updatedAt: new Date().toISOString()
      });
      const updated = await db.orders.get(result.orderId);
      if (updated) await syncManager.enqueue('orders', 'update', updated);
    }

    return results;
  }

  async trackShipment(trackingNumber: string, companyId: string) {
    const response = await fetch(`/api/shipping/track/${trackingNumber}?companyId=${companyId}`);
    if (!response.ok) throw new Error('Failed to track shipment');
    return await response.json();
  }

  async createLabel(orderId: string, companyId: string) {
    const response = await fetch('/api/shipping/create-label', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, companyId })
    });
    if (!response.ok) throw new Error('Failed to create label');
    return await response.json();
  }
}

export const shippingService = new ShippingService();
