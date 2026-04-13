import { useMemo } from 'react';
import { useOffline } from './useOffline';
import { analyticsService } from '../services';

export const useDashboard = () => {
  const { orders, products, customers, dailyProfits, settings } = useOffline();
  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  const stats = useMemo(() => 
    analyticsService.calculateStats(orders, customers, dailyProfits),
  [orders, customers, dailyProfits]);

  const chartData = useMemo(() => 
    analyticsService.getChartData(dailyProfits, orders, products, storeSettings),
  [dailyProfits, orders, products, storeSettings]);

  return {
    stats,
    chartData,
    settings: storeSettings,
    isRtl,
    orders,
    products,
    customers,
    customStatuses: storeSettings?.orderStatuses || []
  };
};
