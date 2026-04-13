import { db } from './db';
import { Order, Product, StoreSettings } from '../types';
import { syncManager } from './syncManager';
import { productsService } from './productsService';
import { whatsappService } from './whatsappService';
import { profitService } from './profitService';

export class OrdersService {
  async getAll() {
    return await db.orders.toArray();
  }

  async getById(id: string) {
    return await db.orders.get(id);
  }

  async add(order: Order) {
    await db.orders.add(order);
    await syncManager.enqueue('orders', 'add', order);
    await profitService.updateDailyProfit(order.date);
    return order;
  }

  async update(id: string, updates: Partial<Order>) {
    const existing = await db.orders.get(id);
    if (!existing) throw new Error('Order not found');
    
    const updated = { ...existing, ...updates, updatedAt: new Date().toISOString() };
    await db.orders.put(updated);
    await syncManager.enqueue('orders', 'update', updated);
    await profitService.updateDailyProfit(updated.date);
    return updated;
  }

  async delete(id: string) {
    await db.orders.delete(id);
    await syncManager.enqueue('orders', 'delete', { id });
  }

  async updateStatus(order: Order, newStatus: string, settings?: StoreSettings) {
    const oldStatus = order.status;
    if (oldStatus === newStatus) return order;

    // Stock management logic
    const isDecrementing = (newStatus === 'Expédié' || newStatus === 'Livre') && 
                          (oldStatus !== 'Expédié' && oldStatus !== 'Livre');
    
    const isIncrementing = (newStatus === 'Retourner' || newStatus === 'Annuler' || newStatus === 'Refus') &&
                          (oldStatus === 'Expédié' || oldStatus === 'Livre');

    if (isDecrementing || isIncrementing) {
      for (const item of order.items) {
        await productsService.updateStock(item.productId, isDecrementing ? -item.quantity : item.quantity);
      }
    }

    const updated = await this.update(order.id, { status: newStatus });

    // WhatsApp Automation
    if (settings?.chatbotConfig?.active) {
      const isRtl = settings.language === 'ar';
      let message = '';
      if (newStatus === 'Confirmer') {
        message = isRtl 
          ? `مرحباً ${order.customerName}، تم تأكيد طلبك #${order.orderNumber}. شكراً لثقتك بنا!` 
          : `Hello ${order.customerName}, your order #${order.orderNumber} has been confirmed. Thank you for your trust!`;
      } else if (newStatus === 'Expédié') {
        message = isRtl 
          ? `مرحباً ${order.customerName}، تم شحن طلبك #${order.orderNumber}. رقم التتبع: ${order.trackingNumber || 'قريباً'}.` 
          : `Hello ${order.customerName}, your order #${order.orderNumber} has been shipped. Tracking: ${order.trackingNumber || 'Soon'}.`;
      } else if (newStatus === 'Livre') {
        message = isRtl 
          ? `مرحباً ${order.customerName}، تم توصيل طلبك #${order.orderNumber} بنجاح. نتمنى أن يعجبك المنتج!` 
          : `Hello ${order.customerName}, your order #${order.orderNumber} has been delivered. We hope you like the product!`;
      }

      if (message && order.phone) {
        await whatsappService.sendMessage(order.phone, message);
      }
    }

    return updated;
  }

  async bulkUpdateStatus(ids: string[], status: string, settings?: StoreSettings) {
    for (const id of ids) {
      const order = await db.orders.get(id);
      if (order) {
        await this.updateStatus(order, status, settings);
      }
    }
  }

  async bulkDelete(ids: string[]) {
    for (const id of ids) {
      await this.delete(id);
    }
  }
}

export const ordersService = new OrdersService();
