import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingCart, 
  Package, 
  Users,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  Download
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { useOffline } from '../hooks/useOffline';
import { cn } from '../lib/utils';
import { formatCurrency } from '../utils/format';

const Reports: React.FC = () => {
  const { orders, products, customers, dailyProfits, settings } = useOffline();
  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  const [activeProduct, setActiveProduct] = useState<string | null>(null);
  const [activeCustomer, setActiveCustomer] = useState<string | null>(null);

  const stats = useMemo(() => {
    const totalRevenue = dailyProfits.reduce((sum, p) => sum + p.sellPrice, 0);
    const totalProfit = dailyProfits.reduce((sum, p) => sum + p.netProfit, 0);
    const totalSent = dailyProfits.reduce((sum, p) => sum + (p.totalSent || 0), 0);
    const totalDelivered = dailyProfits.reduce((sum, p) => sum + p.deliveredCount, 0);
    const deliveryRate = totalSent > 0 ? (totalDelivered / totalSent) * 100 : 0;
    
    return {
      totalRevenue,
      totalProfit,
      totalSent,
      totalDelivered,
      deliveryRate: Math.round(deliveryRate)
    };
  }, [dailyProfits]);

  const chartData = useMemo(() => {
    // Last 7 days data from dailyProfits
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return d.toISOString().split('T')[0];
    }).reverse();

    return last7Days.map(date => {
      const dayProfit = dailyProfits.find(p => p.date === date);
      return {
        name: new Date(date).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', { weekday: 'short' }),
        revenue: dayProfit?.sellPrice || 0,
        profit: dayProfit?.netProfit || 0,
        orders: dayProfit?.totalSent || 0
      };
    });
  }, [dailyProfits, isRtl]);

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
              <p className="text-sm font-black text-slate-900 dark:text-white">
                {entry.name === 'revenue' ? formatCurrency(entry.value) : entry.value}
                <span className="text-[10px] text-slate-400 ml-1 font-bold uppercase tracking-tighter">
                  {entry.name === 'revenue' ? (isRtl ? ' مبيعات' : ' Revenue') : (isRtl ? ' طلبات' : ' Orders')}
                </span>
              </p>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-600 p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <TrendingUp className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'التقارير والإحصائيات' : 'Reports & Analytics'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-600" />
              {isRtl ? 'نظرة شاملة على أداء متجرك' : 'A comprehensive look at your store performance'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm hover:bg-slate-50 transition-all">
            <Filter className="w-5 h-5 text-slate-500" />
          </button>
          <button className="flex items-center gap-2 px-6 py-4 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20">
            <Download className="w-5 h-5" />
            <span>{isRtl ? 'تصدير التقرير' : 'Export Report'}</span>
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {[
          { label: isRtl ? 'إجمالي المبيعات' : 'Total Revenue', value: formatCurrency(stats.totalRevenue), icon: DollarSign, color: 'blue', trend: '+12%' },
          { label: isRtl ? 'إجمالي الأرباح' : 'Total Profit', value: formatCurrency(stats.totalProfit), icon: TrendingUp, color: 'emerald', trend: '+15%' },
          { label: isRtl ? 'معدل التوصيل' : 'Delivery Rate', value: `${stats.deliveryRate}%`, icon: Package, color: 'indigo', trend: '+2%' },
          { label: isRtl ? 'إجمالي المرسلة' : 'Total Sent', value: stats.totalSent, icon: ShoppingCart, color: 'amber', trend: '+5%' }
        ].map((stat, i) => (
          <div key={i} className="app-card border-none shadow-soft p-6 group hover:shadow-vibrant transition-all">
            <div className="flex items-center justify-between mb-6">
              <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm", `bg-${stat.color}-50 text-${stat.color}-600`)}>
                <stat.icon className="w-7 h-7" />
              </div>
              <div className="flex items-center gap-1 text-emerald-500 font-black text-xs bg-emerald-50 px-3 py-1.5 rounded-xl">
                <ArrowUpRight className="w-3.5 h-3.5" />
                {stat.trend}
              </div>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{stat.label}</p>
            <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="app-card border-none shadow-soft p-8">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'نمو المبيعات' : 'Sales Growth'}</h3>
            <select className="bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-xs font-black px-4 py-2">
              <option>{isRtl ? 'آخر 7 أيام' : 'Last 7 Days'}</option>
              <option>{isRtl ? 'آخر 30 يوم' : 'Last 30 Days'}</option>
            </select>
          </div>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }} />
                <Tooltip 
                  content={<CustomTooltip />} 
                  cursor={{ stroke: '#3b82f6', strokeWidth: 2, strokeDasharray: '5 5' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#3b82f6" 
                  strokeWidth={4} 
                  fillOpacity={1} 
                  fill="url(#colorRevenue)" 
                  activeDot={{ r: 8, strokeWidth: 0, fill: '#3b82f6' }}
                  onClick={(data: any) => {
                    if (data && data.activePayload && data.activePayload.length > 0) {
                      const payload = data.activePayload[0].payload;
                      toast.info(
                        isRtl 
                          ? `التاريخ: ${payload.name} | المبيعات: ${formatCurrency(payload.revenue)} | الربح: ${formatCurrency(payload.profit)}`
                          : `Date: ${payload.name} | Revenue: ${formatCurrency(payload.revenue)} | Profit: ${formatCurrency(payload.profit)}`
                      );
                    }
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="profit" 
                  stroke="#10b981" 
                  strokeWidth={4} 
                  fillOpacity={0} 
                  activeDot={{ r: 8, strokeWidth: 0, fill: '#10b981' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="app-card border-none shadow-soft p-8">
          <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight mb-8">{isRtl ? 'حجم الطلبات' : 'Order Volume'}</h3>
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 900, fill: '#94a3b8' }} />
                <Tooltip 
                  content={<CustomTooltip />} 
                  cursor={{ fill: '#f8fafc', radius: 8 }} 
                />
                <Bar 
                  dataKey="orders" 
                  fill="#6366f1" 
                  radius={[8, 8, 0, 0]} 
                  barSize={40}
                  activeBar={{ fill: '#4f46e5' }}
                  onClick={(data: any) => {
                    if (data && data.activePayload && data.activePayload.length > 0) {
                      const payload = data.activePayload[0].payload;
                      toast.info(
                        isRtl 
                          ? `التاريخ: ${payload.name} | الطلبات: ${payload.orders} | المبيعات: ${formatCurrency(payload.revenue)}`
                          : `Date: ${payload.name} | Orders: ${payload.orders} | Revenue: ${formatCurrency(payload.revenue)}`
                      );
                    }
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Products & Customers Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="app-card border-none shadow-soft p-8">
          <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight mb-8">
            {isRtl ? 'أفضل المنتجات مبيعاً' : 'Top Selling Products'}
          </h3>
          <div className="space-y-6">
            {products.slice(0, 5).map((product, i) => (
              <div key={product.id} className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-400 font-black text-lg">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-black text-slate-900 dark:text-white tracking-tight">{product.name}</p>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full mt-2 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (product.stock / 100) * 100)}%` }}
                      className="h-full bg-blue-600 rounded-full"
                    />
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-slate-900 dark:text-white">{product.stock}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{isRtl ? 'مبيعات' : 'Sales'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="app-card border-none shadow-soft p-8">
          <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight mb-8">
            {isRtl ? 'أفضل العملاء' : 'Top Customers'}
          </h3>
          <div className="space-y-6">
            {customers.slice(0, 5).map((customer, i) => (
              <div key={customer.id} className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-black text-lg shadow-lg">
                  {customer.name.charAt(0)}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-black text-slate-900 dark:text-white tracking-tight">{customer.name}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{customer.city}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-black text-slate-900 dark:text-white">{formatCurrency(customer.totalSpent)}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{customer.totalOrders} {isRtl ? 'طلبات' : 'Orders'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
