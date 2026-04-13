import { db } from './db';
import { Invoice, Order } from '../types';
import { syncManager } from './syncManager';

export class InvoiceService {
  async getAll() {
    return await db.invoices.toArray();
  }

  async add(invoice: Invoice) {
    await db.invoices.add(invoice);
    await syncManager.enqueue('invoices', 'add', invoice);
    return invoice;
  }

  async update(id: string, updates: Partial<Invoice>) {
    const existing = await db.invoices.get(id);
    if (!existing) throw new Error('Invoice not found');
    
    const updated = { ...existing, ...updates };
    await db.invoices.put(updated);
    await syncManager.enqueue('invoices', 'update', updated);
    return updated;
  }

  async delete(id: string) {
    await db.invoices.delete(id);
    await syncManager.enqueue('invoices', 'delete', { id });
  }

  async createFromOrders(orderIds: string[], customerInfo: any) {
    const orders = await db.orders.where('id').anyOf(orderIds).toArray();
    const totalAmount = orders.reduce((sum, o) => sum + o.totalPrice, 0);

    const invoice: Invoice = {
      id: crypto.randomUUID(),
      invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
      customerName: customerInfo.name,
      customerPhone: customerInfo.phone,
      customerAddress: customerInfo.address,
      customerCity: customerInfo.city,
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      items: orders.flatMap(o => o.items),
      totalAmount,
      status: 'unpaid',
      type: 'invoice',
      createdAt: new Date().toISOString()
    };

    await this.add(invoice);

    // Update orders with invoice ID and payment status
    for (const order of orders) {
      await db.orders.update(order.id, { 
        paymentStatus: 'unpaid',
        updatedAt: new Date().toISOString()
      });
      const updated = await db.orders.get(order.id);
      if (updated) await syncManager.enqueue('orders', 'update', updated);
    }

    return invoice;
  }

  async markAsPaid(id: string) {
    const invoice = await this.update(id, { status: 'paid' });
    
    // Update all associated orders (if we had a link, for now we'll assume orders in invoice)
    // In a real app, we'd store orderIds in the invoice
    return invoice;
  }
}

export const invoiceService = new InvoiceService();
