import { Order, Product, Customer, DailyProfit, StoreSettings } from '../types';

export class AnalyticsService {
  calculateStats(orders: Order[], customers: Customer[], dailyProfits: DailyProfit[]) {
    const today = new Date().toISOString().split('T')[0];
    const todayOrders = orders.filter(o => o.date.startsWith(today));
    const todayRevenue = todayOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    const todayProfit = dailyProfits.find(p => p.date.startsWith(today))?.netProfit || 0;

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    const totalProfit = dailyProfits.reduce((sum, p) => sum + (p.netProfit || 0), 0);
    const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
    const pendingOrders = orders.filter(o => o.status === 'New order' || o.status === 'Confirmer' || o.status === 'Confirmé').length;

    return {
      todayOrdersCount: todayOrders.length,
      todayRevenue,
      todayProfit,
      totalOrders,
      totalRevenue,
      totalProfit,
      avgOrderValue,
      pendingOrders,
      totalCustomers: customers.length
    };
  }

  getChartData(dailyProfits: DailyProfit[], orders: Order[], products: Product[], settings: StoreSettings) {
    const isRtl = settings?.language === 'ar';
    const customStatuses = settings?.orderStatuses || [];

    const last7Days = dailyProfits.slice(-7).map(p => ({
      date: new Date(p.date).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', { weekday: 'short' }),
      profit: p.netProfit,
      revenue: p.sellPrice
    }));

    const statusData = customStatuses.length > 0 
      ? customStatuses.map(status => ({
          name: isRtl ? status.labelAr : status.label,
          value: orders.filter(o => o.status === status.id).length,
          color: status.color.startsWith('bg-') ? '#3b82f6' : status.color
        })).filter(s => s.value > 0 || customStatuses.length <= 4)
      : [
          { name: 'Delivered', value: orders.filter(o => o.status === 'Livre').length, color: '#10b981' },
          { name: 'Returned', value: orders.filter(o => o.status === 'Retourner').length, color: '#f43f5e' },
          { name: 'Pending', value: orders.filter(o => o.status === 'New order' || o.status === 'Confirmer').length, color: '#3b82f6' },
        ];

    const topProducts = [...products]
      .sort((a, b) => (b.stock || 0) - (a.stock || 0))
      .slice(0, 5)
      .map(p => ({
        name: p.name,
        stock: p.stock
      }));

    return {
      last7Days,
      statusData,
      topProducts
    };
  }
}

export const analyticsService = new AnalyticsService();
