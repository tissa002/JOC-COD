import { useState, useEffect, useMemo } from 'react';
import { toast } from 'sonner';
import { 
  FileText, 
  TrendingUp, 
  TrendingDown, 
  ShoppingCart, 
  CheckCircle2, 
  RotateCcw, 
  Calendar, 
  Download, 
  Search,
  Package,
  MapPin,
  Users,
  ArrowUpRight,
  BarChart3,
  Filter
} from 'lucide-react';
import { motion } from 'motion/react';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { Order, Product } from '../types';
import { cn, toDate, toDateString, calculateOrderProfit } from '../lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const StatCard = ({ title, value, icon: Icon, color, description, isRtl }: any) => (
  <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group">
    <div className={cn("flex items-center justify-between mb-4", isRtl ? "flex-row-reverse" : "")}>
      <div className={cn("p-3 rounded-2xl", color.replace('text-', 'bg-').replace('500', '500/10'))}>
        <Icon className={cn("w-6 h-6", color)} />
      </div>
      <div className="flex items-center gap-1 text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-lg text-[10px] font-bold">
        <TrendingUp className="w-3 h-3" /> +12%
      </div>
    </div>
    <div className={isRtl ? "text-right" : "text-left"}>
      <p className="text-sm font-bold text-slate-500 mb-1">{title}</p>
      <h3 className="text-2xl font-black text-slate-900 dark:text-white">{value}</h3>
      {description && <p className="text-[10px] text-slate-400 mt-1">{description}</p>}
    </div>
  </div>
);

export default function Reports({ language }: { language: 'ar' | 'en' }) {
  const isRtl = language === 'ar';
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [timeRange, setTimeRange] = useState<'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'>('monthly');
  const [customDateRange, setCustomDateRange] = useState({ start: '', end: '' });

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
    });
    const unsubscribeProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
    });
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'global'), (snapshot) => {
      if (snapshot.exists()) setSettings(snapshot.data());
    });
    return () => {
      unsubscribeOrders();
      unsubscribeProducts();
      unsubscribeSettings();
    };
  }, [auth.currentUser]);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    let start = new Date();

    if (timeRange === 'daily') start.setHours(0, 0, 0, 0);
    else if (timeRange === 'weekly') start.setDate(now.getDate() - 7);
    else if (timeRange === 'monthly') start.setMonth(now.getMonth() - 1);
    else if (timeRange === 'yearly') start.setFullYear(now.getFullYear() - 1);
    else if (timeRange === 'custom' && customDateRange.start) start = new Date(customDateRange.start);

    const end = (timeRange === 'custom' && customDateRange.end) ? new Date(customDateRange.end) : now;

    return orders.filter(o => {
      const date = toDate(o.createdAt || o.date);
      return date >= start && date <= end;
    });
  }, [orders, timeRange, customDateRange]);

  const stats = useMemo(() => {
    const delivered = filteredOrders.filter(o => o.status === 'Livré' || o.status === 'Livrée');
    const returned = filteredOrders.filter(o => o.status === 'Retour' || o.status === 'Retournée');
    const refused = filteredOrders.filter(o => o.status === 'Refuse' || o.status === 'Refusé');
    const confirmed = filteredOrders.filter(o => o.status === 'Confirmer' || o.status === 'Confirmé' || o.status === 'Confirmée');
    
    const revenue = delivered.reduce((sum, o) => sum + o.totalPrice, 0);
    const netProfit = filteredOrders.reduce((sum, o) => sum + calculateOrderProfit(o, settings), 0);
    const successRate = filteredOrders.length > 0 ? Math.round((delivered.length / filteredOrders.length) * 100) : 0;
    
    // Group by date for chart
    const dailyData: Record<string, { revenue: number, profit: number }> = {};
    filteredOrders.forEach(o => {
      const dateKey = toDateString(o.createdAt || o.date).split('T')[0];
      if (!dailyData[dateKey]) dailyData[dateKey] = { revenue: 0, profit: 0 };
      
      if (o.status === 'Livré' || o.status === 'Livrée') {
        dailyData[dateKey].revenue += o.totalPrice;
      }
      dailyData[dateKey].profit += calculateOrderProfit(o, settings);
    });

    const chartData = Object.entries(dailyData)
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return {
      revenue,
      netProfit,
      successRate,
      delivered: delivered.length,
      returned: returned.length,
      refused: refused.length,
      total: filteredOrders.length,
      chartData
    };
  }, [filteredOrders]);

  const topCities = useMemo(() => {
    const cities: Record<string, number> = {};
    filteredOrders.forEach(o => {
      cities[o.city] = (cities[o.city] || 0) + 1;
    });
    return Object.entries(cities)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredOrders]);

  const topProducts = useMemo(() => {
    const prods: Record<string, { count: number, name: string }> = {};
    filteredOrders.forEach(o => {
      o.items.forEach(item => {
        if (!prods[item.productId]) prods[item.productId] = { count: 0, name: item.productName };
        prods[item.productId].count += item.quantity;
      });
    });
    return Object.values(prods)
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredOrders]);

  const topSources = useMemo(() => {
    const sources: Record<string, number> = {};
    filteredOrders.forEach(o => {
      const source = o.source || (isRtl ? 'غير محدد' : 'Not Specified');
      sources[source] = (sources[source] || 0) + 1;
    });
    return Object.entries(sources)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredOrders, isRtl]);

  const downloadReport = () => {
    const headers = isRtl 
      ? ['التاريخ', 'إجمالي المبيعات', 'صافي الأرباح', 'معدل النجاح', 'الطلبات المسلمة', 'الطلبات المرتجعة']
      : ['Date', 'Total Revenue', 'Net Profit', 'Success Rate', 'Delivered Orders', 'Returned Orders'];
    
    const data = [
      [
        new Date().toLocaleDateString(isRtl ? 'ar-MA' : 'en-US'),
        `${stats.revenue} MAD`,
        `${stats.netProfit} MAD`,
        `${stats.successRate}%`,
        stats.delivered,
        stats.returned
      ]
    ];

    const csvContent = [
      headers.join(','),
      ...data.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `تقرير_الأداء_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    toast.success(isRtl ? 'تم تحميل التقرير بنجاح' : 'Report downloaded successfully');
  };

  return (
    <div className="p-6 lg:p-10 space-y-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      {/* Header */}
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-6", isRtl ? "md:flex-row-reverse" : "")}>
        <div className={isRtl ? "text-right" : "text-left"}>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            {isRtl ? 'التقارير التحليلية' : 'Analytics Reports'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">
            {isRtl ? 'نظرة شاملة على أداء تجارتك' : 'A comprehensive overview of your business performance'}
          </p>
        </div>
        
        <div className={cn("flex flex-wrap items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
          <div className="flex bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            {(['daily', 'weekly', 'monthly', 'yearly', 'custom'] as const).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={cn(
                  "px-5 py-2 rounded-xl text-xs font-black transition-all",
                  timeRange === range 
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {range === 'daily' ? (isRtl ? 'يومي' : 'Daily') :
                 range === 'weekly' ? (isRtl ? 'أسبوعي' : 'Weekly') :
                 range === 'monthly' ? (isRtl ? 'شهري' : 'Monthly') :
                 range === 'yearly' ? (isRtl ? 'سنوي' : 'Yearly') :
                 (isRtl ? 'مخصص' : 'Custom')}
              </button>
            ))}
          </div>
          <button 
            onClick={downloadReport}
            className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 transition-all shadow-sm group"
          >
            <Download className="w-5 h-5 group-hover:scale-110 transition-transform" />
          </button>
        </div>
      </div>

      {/* Custom Date Range */}
      {timeRange === 'custom' && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn("flex flex-wrap gap-6 p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm", isRtl ? "flex-row-reverse" : "")}
        >
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-500 uppercase tracking-wider">{isRtl ? 'من تاريخ' : 'From Date'}</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="date" 
                value={customDateRange.start}
                onChange={(e) => setCustomDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-500 uppercase tracking-wider">{isRtl ? 'إلى تاريخ' : 'To Date'}</label>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="date" 
                value={customDateRange.end}
                onChange={(e) => setCustomDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border-none rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title={isRtl ? 'إجمالي المبيعات' : 'Total Revenue'} 
          value={`${stats.revenue.toLocaleString()} MAD`} 
          icon={TrendingUp} 
          color="text-blue-500"
          description={isRtl ? 'إجمالي المبالغ المحصلة' : 'Total collected amount'}
          isRtl={isRtl}
        />
        <StatCard 
          title={isRtl ? 'صافي الأرباح' : 'Net Profit'} 
          value={`${stats.netProfit.toLocaleString()} MAD`} 
          icon={BarChart3} 
          color="text-emerald-500"
          description={isRtl ? 'بعد خصم التكاليف والضياع' : 'After costs and losses'}
          isRtl={isRtl}
        />
        <StatCard 
          title={isRtl ? 'معدل النجاح' : 'Success Rate'} 
          value={`${stats.successRate}%`} 
          icon={CheckCircle2} 
          color="text-amber-500"
          description={isRtl ? 'نسبة الطلبات المسلمة' : 'Delivered orders percentage'}
          isRtl={isRtl}
        />
        <StatCard 
          title={isRtl ? 'إجمالي الطلبات' : 'Total Orders'} 
          value={stats.total} 
          icon={ShoppingCart} 
          color="text-indigo-500"
          description={isRtl ? 'في الفترة المحددة' : 'In the selected period'}
          isRtl={isRtl}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center justify-between mb-8", isRtl ? "flex-row-reverse" : "")}>
            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'تحليل الأداء المالي' : 'Financial Performance'}</h3>
              <p className="text-sm text-slate-500 font-medium">{isRtl ? 'مقارنة المبيعات والأرباح الصافية' : 'Revenue vs Net Profit comparison'}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span className="text-xs font-bold text-slate-500">{isRtl ? 'مبيعات' : 'Revenue'}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                <span className="text-xs font-bold text-slate-500">{isRtl ? 'أرباح' : 'Profit'}</span>
              </div>
            </div>
          </div>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.chartData}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorProf" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#3b82f6" fillOpacity={1} fill="url(#colorRev)" strokeWidth={4} />
                <Area type="monotone" dataKey="profit" stroke="#10b981" fillOpacity={1} fill="url(#colorProf)" strokeWidth={4} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Pie Chart */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className={cn("text-xl font-black text-slate-900 dark:text-white mb-8", isRtl ? "text-right" : "")}>
            {isRtl ? 'توزيع الحالات' : 'Order Status'}
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: isRtl ? 'مسلمة' : 'Delivered', value: stats.delivered },
                    { name: isRtl ? 'مرتجعة' : 'Returned', value: stats.returned },
                    { name: isRtl ? 'مرفوضة' : 'Refused', value: stats.refused },
                    { name: isRtl ? 'أخرى' : 'Others', value: stats.total - stats.delivered - stats.returned - stats.refused }
                  ]}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={90}
                  paddingAngle={8}
                  dataKey="value"
                >
                  <Cell fill="#10b981" />
                  <Cell fill="#f59e0b" />
                  <Cell fill="#ef4444" />
                  <Cell fill="#e2e8f0" />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-4 mt-6">
            {[
              { label: isRtl ? 'مسلمة' : 'Delivered', value: stats.delivered, color: 'bg-emerald-500' },
              { label: isRtl ? 'مرتجعة' : 'Returned', value: stats.returned, color: 'bg-amber-500' },
              { label: isRtl ? 'مرفوضة' : 'Refused', value: stats.refused, color: 'bg-rose-500' }
            ].map((item) => (
              <div key={item.label} className={cn("flex items-center justify-between p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50", isRtl ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                  <div className={cn("w-3 h-3 rounded-full", item.color)}></div>
                  <span className="text-sm font-bold text-slate-600 dark:text-slate-400">{item.label}</span>
                </div>
                <span className="text-sm font-black text-slate-900 dark:text-white">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Lists Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Cities */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center justify-between mb-8", isRtl ? "flex-row-reverse" : "")}>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'أفضل المدن' : 'Top Cities'}</h3>
            <MapPin className="w-6 h-6 text-emerald-500" />
          </div>
          <div className="space-y-4">
            {topCities.map((city, index) => (
              <div key={city.name} className={cn("flex items-center justify-between group", isRtl ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                  <span className="w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-black text-slate-500 group-hover:bg-blue-600 group-hover:text-white transition-all">
                    {index + 1}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{city.name}</span>
                </div>
                <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                  <span className="text-sm font-black text-slate-900 dark:text-white">{city.count}</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{isRtl ? 'طلب' : 'orders'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center justify-between mb-8", isRtl ? "flex-row-reverse" : "")}>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'أفضل المنتجات' : 'Top Products'}</h3>
            <Package className="w-6 h-6 text-blue-500" />
          </div>
          <div className="space-y-4">
            {topProducts.map((product, index) => (
              <div key={product.name} className={cn("flex items-center justify-between group", isRtl ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                  <span className="w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-black text-slate-500 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                    {index + 1}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300 line-clamp-1">{product.name}</span>
                </div>
                <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                  <span className="text-sm font-black text-slate-900 dark:text-white">{product.count}</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{isRtl ? 'قطعة' : 'units'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Sources */}
        <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center justify-between mb-8", isRtl ? "flex-row-reverse" : "")}>
            <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'مصادر الطلبات' : 'Order Sources'}</h3>
            <TrendingUp className="w-6 h-6 text-purple-500" />
          </div>
          <div className="space-y-4">
            {topSources.map((source, index) => (
              <div key={source.name} className={cn("flex items-center justify-between group", isRtl ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                  <span className="w-8 h-8 flex items-center justify-center bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-black text-slate-500 group-hover:bg-purple-600 group-hover:text-white transition-all">
                    {index + 1}
                  </span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{source.name}</span>
                </div>
                <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                  <span className="text-sm font-black text-slate-900 dark:text-white">{source.count}</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">{isRtl ? 'طلب' : 'orders'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
