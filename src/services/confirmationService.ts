import { db } from './db';
import { Order, StaffMember } from '../types';

export class ConfirmationService {
  async getEmployeeStats(staffId: string) {
    const orders = await db.orders.where('confirmedBy').equals(staffId).toArray();
    
    const total = orders.length;
    if (total === 0) return {
      confirmationRate: 0,
      deliveredRate: 0,
      cancellationRate: 0,
      totalUpsell: 0,
      totalCommission: 0,
      totalBonus: 0
    };

    const confirmed = orders.filter(o => o.status !== 'New order' && o.status !== 'Annuler').length;
    const delivered = orders.filter(o => o.status === 'Livre').length;
    const cancelled = orders.filter(o => o.status === 'Annuler' || o.status === 'Refus').length;
    
    const totalUpsell = orders.reduce((sum, o) => sum + (o.upsellAmount || 0), 0);
    const totalCommission = orders.reduce((sum, o) => sum + (o.commission || 0), 0);

    const staff = await db.staff.get(staffId);
    let totalBonus = 0;
    if (staff && confirmed >= staff.bonusThreshold) {
      totalBonus = staff.bonusAmount;
    }

    return {
      total,
      confirmationRate: (confirmed / total) * 100,
      deliveredRate: (delivered / total) * 100,
      cancellationRate: (cancelled / total) * 100,
      totalUpsell,
      totalCommission,
      totalBonus
    };
  }

  async assignOrder(orderId: string, staffId: string) {
    const staff = await db.staff.get(staffId);
    if (!staff) throw new Error('Staff member not found');

    const order = await db.orders.get(orderId);
    if (!order) throw new Error('Order not found');

    // Calculate commission based on staff rate
    const commission = (order.totalPrice * staff.commissionRate) / 100;

    await db.orders.update(orderId, {
      confirmedBy: staffId,
      commission,
      updatedAt: new Date().toISOString()
    });
  }
}

export const confirmationService = new ConfirmationService();
