import { db } from './db';
import { DailyProfit } from '../types';
import { syncManager } from './syncManager';

export class ProfitService {
  async getAll() {
    return await db.dailyProfits.toArray();
  }

  async updateDailyProfit(date: string) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const dayOrders = await db.orders
      .where('date')
      .between(startOfDay.toISOString(), endOfDay.toISOString())
      .toArray();

    const deliveredOrders = dayOrders.filter(o => o.status === 'Livre' || o.status === 'Livrée');
    const returnedOrders = dayOrders.filter(o => o.status === 'Retourner' || o.status === 'Retournée' || o.status === 'Refus');

    const sellPrice = deliveredOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    const buyPrice = deliveredOrders.reduce((sum, o) => sum + (o.buyingPrice || 0), 0);
    const shippingCost = dayOrders.reduce((sum, o) => sum + (o.shippingCost || 0), 0);
    const packagingCost = dayOrders.reduce((sum, o) => sum + (o.packagingCost || 0), 0);
    const adSpend = dayOrders.reduce((sum, o) => sum + (o.adSpend || 0), 0);
    const extraExpenses = dayOrders.reduce((sum, o) => sum + (o.extraExpenses || 0), 0);

    const netProfit = sellPrice - buyPrice - shippingCost - packagingCost - adSpend - extraExpenses;

    const dailyId = startOfDay.toISOString().split('T')[0];
    const dailyData: DailyProfit = {
      id: dailyId,
      date: startOfDay.toISOString(),
      totalOrders: dayOrders.length || 0,
      totalSent: dayOrders.length || 0,
      deliveredCount: deliveredOrders.length || 0,
      returnedCount: returnedOrders.length || 0,
      refusedCount: dayOrders.filter(o => o.status === 'Refus' || o.status === 'Refusé').length || 0,
      sellPrice: sellPrice || 0,
      buyPrice: buyPrice || 0,
      shippingCost: shippingCost || 0,
      packagingCost: packagingCost || 0,
      adSpend: adSpend || 0,
      extraExpenses: extraExpenses || 0,
      netProfit: netProfit || 0,
      extraIncome: 0,
      returnCost: 0,
      confirmationCost: 0,
      refusedCost: 0
    };

    await db.dailyProfits.put(dailyData);
    await syncManager.enqueue('dailyProfits', 'update', dailyData);
    return dailyData;
  }

  async addManualRecord(profit: DailyProfit) {
    await db.dailyProfits.put(profit);
    await syncManager.enqueue('dailyProfits', 'update', profit);
    return profit;
  }
}

export const profitService = new ProfitService();
