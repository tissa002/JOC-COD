import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  ShoppingCart, 
  DollarSign, 
  Package, 
  Users,
  TrendingUp,
  Clock,
  Plus
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { formatCurrency } from '../utils/format';
import { useDashboard } from '../hooks/useDashboard';

// Modular Components
import StatCard from '../components/dashboard/StatCard';
import ProfitChart from '../components/dashboard/ProfitChart';
import OrderStatusPie from '../components/dashboard/OrderStatusPie';
import RecentOrdersTable from '../components/dashboard/RecentOrdersTable';
import TopProductsList from '../components/dashboard/TopProductsList';

import { useAuth } from '../contexts/AuthContext';
import StaffDashboard from './StaffDashboard';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { isStaff } = useAuth();
  const {
    stats,
    chartData,
    settings,
    isRtl,
    orders,
    customStatuses
  } = useDashboard();

  if (isStaff) {
    return <StaffDashboard />;
  }

  const statCards = [
    { label: isRtl ? 'طلبات اليوم' : "Today's Orders", value: stats.todayOrdersCount, icon: ShoppingCart, color: 'blue', today: true },
    { label: isRtl ? 'مبيعات اليوم' : "Today's Revenue", value: formatCurrency(stats.todayRevenue), icon: DollarSign, color: 'emerald', today: true },
    { label: isRtl ? 'أرباح اليوم' : "Today's Profit", value: formatCurrency(stats.todayProfit), icon: TrendingUp, color: 'indigo', today: true },
    { label: isRtl ? 'طلبات قيد الانتظار' : 'Pending Orders', value: stats.pendingOrders, icon: Clock, color: 'rose' },
    { label: isRtl ? 'إجمالي المبيعات' : 'Total Revenue', value: formatCurrency(stats.totalRevenue), icon: DollarSign, color: 'emerald' },
    { label: isRtl ? 'إجمالي الأرباح' : 'Total Profit', value: formatCurrency(stats.totalProfit), icon: TrendingUp, color: 'indigo' },
    { label: isRtl ? 'إجمالي العملاء' : 'Total Customers', value: stats.totalCustomers, icon: Users, color: 'blue' },
  ];

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header & Greeting */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-primary to-secondary p-0.5 shadow-vibrant rotate-3">
            <div className="w-full h-full rounded-[1.3rem] bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
              {settings?.logo ? (
                <img src={settings.logo} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                  <Package className="w-6 h-6 text-primary" />
                </div>
              )}
            </div>
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? `أهلاً بك، ${settings?.name || 'أدمن'}` : `Welcome, ${settings?.name || 'Admin'}`}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-0.5 flex items-center gap-1.5 text-xs">
              <Clock className="w-3.5 h-3.5 text-primary" />
              {isRtl ? 'إليك ملخص أداء متجرك اليوم' : 'Here is your store performance summary today'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-black text-slate-600 dark:text-slate-400 hover:bg-slate-50 transition-all shadow-sm flex items-center gap-2">
            <Clock className="w-3.5 h-3.5" />
            {isRtl ? 'آخر 7 أيام' : 'Last 7 Days'}
          </button>
          <button 
            onClick={() => navigate('/orders')}
            className="btn-primary py-2 px-6 text-xs shadow-vibrant"
          >
            <Plus className="w-4 h-4" />
            {isRtl ? 'طلب جديد' : 'New Order'}
          </button>
        </div>
      </div>

      {/* Main Bento Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Stats Section - Top Row */}
        {statCards.map((stat, i) => (
          <StatCard 
            key={stat.label}
            {...stat}
            isRtl={isRtl}
            index={i}
          />
        ))}

        {/* Quick Actions */}
        <div className="col-span-12 grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { label: isRtl ? 'طلب جديد' : 'New Order', icon: Plus, color: 'bg-primary', onClick: () => navigate('/orders', { state: { openModal: true } }) },
            { label: isRtl ? 'إضافة منتج' : 'Add Product', icon: Package, color: 'bg-emerald-500', onClick: () => navigate('/products', { state: { openModal: true } }) },
            { label: isRtl ? 'إضافة عميل' : 'Add Customer', icon: Users, color: 'bg-amber-500', onClick: () => navigate('/customers', { state: { openModal: true } }) },
            { label: isRtl ? 'إنشاء فاتورة' : 'Create Invoice', icon: DollarSign, color: 'bg-indigo-500', onClick: () => navigate('/invoices', { state: { openModal: true } }) },
          ].map((action, i) => (
            <motion.button
              key={action.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              onClick={action.onClick}
              className="flex flex-row md:flex-col items-center justify-start md:justify-center p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 shadow-soft hover:shadow-vibrant hover:-translate-y-1 transition-all group gap-4 md:gap-0"
            >
              <div className={cn("w-14 h-14 md:w-12 md:h-12 rounded-2xl flex items-center justify-center text-white md:mb-3 shadow-lg group-hover:scale-110 transition-transform shrink-0", action.color)}>
                <action.icon className="w-7 h-7 md:w-6 md:h-6" />
              </div>
              <span className="text-sm md:text-[10px] font-black uppercase tracking-widest text-slate-700 dark:text-slate-200 md:text-slate-500 md:dark:text-slate-400">{action.label}</span>
            </motion.button>
          ))}
        </div>

        {/* Profit Chart */}
        <ProfitChart data={chartData.last7Days} isRtl={isRtl} />

        {/* Order Status Pie */}
        <OrderStatusPie data={chartData.statusData} totalOrders={stats.totalOrders} isRtl={isRtl} />

        {/* Recent Orders Table */}
        <RecentOrdersTable 
          orders={orders} 
          customStatuses={customStatuses} 
          onViewAll={() => navigate('/orders')} 
          isRtl={isRtl} 
        />

        {/* Top Products List */}
        <TopProductsList products={chartData.topProducts} isRtl={isRtl} />
      </div>
    </div>
  );
};

export default Dashboard;
