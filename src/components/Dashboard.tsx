import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, 
  TrendingDown, 
  ShoppingCart, 
  CheckCircle2, 
  RotateCcw, 
  AlertTriangle,
  DollarSign,
  Package,
  Wallet,
  Users,
  MapPin,
  ArrowUpRight,
  ArrowDownRight,
  MoreVertical,
  Download,
  Upload,
  Plus,
  Eye,
  FileText,
  BarChart3,
  XCircle,
  Truck,
  RefreshCw,
  Layers,
  Clock,
  Calendar,
  Activity,
  ChevronRight,
  Phone,
  MessageSquare
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { format, subDays, startOfDay, isWithinInterval, parseISO } from 'date-fns';
import { collection, query, orderBy, limit, onSnapshot, getDocs, where, doc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { cn, toDate, toDateString, calculateOrderProfit } from '../lib/utils';
import { Order, Product, StoreSettings, OrderStatus } from '../types';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: any;
  trend?: { value: string; isPositive: boolean };
  color: string;
  bg?: string;
  description?: string;
  isRtl: boolean;
  secondary?: boolean;
  warning?: boolean;
  onClick?: () => void;
}

function StatCard({ title, value, icon: Icon, trend, color, bg, description, isRtl, secondary, warning, onClick }: StatCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ 
        y: -5, 
        scale: 1.02,
        transition: { duration: 0.2 } 
      }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden cursor-pointer transition-all hover:shadow-xl group",
        secondary && "p-3"
      )}
    >
      <div className={cn("flex items-center gap-3 mb-3", isRtl ? "flex-row-reverse" : "flex-row")}>
        <div className={cn(
          "p-2.5 rounded-xl transition-all duration-300 group-hover:rotate-12 group-hover:scale-110 shadow-sm",
          bg || color.replace('text-', 'bg-').replace('500', '500/10'),
          color
        )}>
          <Icon className="w-5 h-5" />
        </div>
        <div className={cn("flex-1", isRtl ? "text-right" : "text-left")}>
          <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">{title}</p>
          <div className={cn("flex items-center gap-1.5", isRtl ? "flex-row-reverse" : "flex-row")}>
            <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
              {value}
            </h3>
            {warning && <AlertTriangle className="w-3 h-3 text-amber-500 animate-pulse" />}
          </div>
        </div>
      </div>
      
      {trend && (
        <div className={cn("flex items-center gap-1.5", isRtl ? "flex-row-reverse" : "flex-row")}>
          <span className={cn(
            "text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-0.5",
            trend.isPositive ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20" : "bg-rose-50 text-rose-600 dark:bg-rose-900/20"
          )}>
            {trend.isPositive ? <ArrowUpRight className="w-2.5 h-2.5" /> : <ArrowDownRight className="w-2.5 h-2.5" />}
            {trend.value}
          </span>
          {description && (
            <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 line-clamp-1">
              {description}
            </p>
          )}
        </div>
      )}

      <div className={cn(
        "absolute bottom-0 left-0 h-1 transition-all duration-500",
        color.replace('text-', 'bg-'),
        "w-0 group-hover:w-full"
      )} />
      
      {/* Decorative background element */}
      <div className={cn(
        "absolute -right-4 -bottom-4 w-16 h-16 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity duration-500",
        color
      )}>
        <Icon className="w-full h-full" />
      </div>
    </motion.div>
  );
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: any, operationType: OperationType, path: string) {
  const errInfo = {
    error: error.message || String(error),
    code: error.code,
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous
    }
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  return errInfo;
}

export default function Dashboard({ language, orders: propsOrders, settings: propsSettings }: { language: 'ar' | 'en', orders?: Order[], settings?: StoreSettings | null }) {
  const isRtl = language === 'ar';
  const navigate = useNavigate();
  const [localOrders, setLocalOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [debts, setDebts] = useState<any[]>([]);
  const [localSettings, setLocalSettings] = useState<StoreSettings | null>(null);
  const [filter, setFilter] = useState<'All' | 'Livré' | 'Retourner' | 'En cours'>('All');

  const orders = propsOrders || localOrders;
  const settings = propsSettings || localSettings;

  useEffect(() => {
    if (!auth.currentUser) return;
    let unsubscribeOrders = () => {};
    if (!propsOrders) {
      unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
        const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
        setLocalOrders(ordersData.sort((a, b) => toDate(b.createdAt || b.date).getTime() - toDate(a.createdAt || a.date).getTime()));
      }, (error) => handleFirestoreError(error, OperationType.LIST, 'orders'));
    }

    const productsUnsubscribe = onSnapshot(collection(db, 'products'), (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(productsData);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'products'));

    const debtsUnsubscribe = onSnapshot(collection(db, 'debts'), (snapshot) => {
      const debtsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setDebts(debtsData);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'debts'));

    let settingsUnsubscribe = () => {};
    if (!propsSettings) {
      settingsUnsubscribe = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
        if (doc.exists()) setLocalSettings(doc.data() as StoreSettings);
      }, (error) => handleFirestoreError(error, OperationType.GET, 'settings/global'));
    }

    return () => {
      unsubscribeOrders();
      productsUnsubscribe();
      debtsUnsubscribe();
      settingsUnsubscribe();
    };
  }, [propsOrders, propsSettings, auth.currentUser]);

  // Calculate statistics from real data
  const calculatedStats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    
    const todayOrders = orders.filter(o => toDateString(o.createdAt || o.date).startsWith(today));
    const delivered = orders.filter(o => o.status === 'Livrée');
    const returned = orders.filter(o => o.status === 'Retournée');
    const refused = orders.filter(o => o.status === 'Refuse');
    const lowStock = products.filter(p => p.stock <= p.lowStockThreshold);
    
    const totalRevenue = delivered.reduce((acc, curr) => acc + curr.totalPrice, 0);
    
    const totalProfit = orders.reduce((acc, order) => {
      return acc + calculateOrderProfit(order, settings);
    }, 0);

    const productCounts: Record<string, { name: string, count: number }> = {};
    const cityCounts: Record<string, { count: number }> = {};
    
    orders.forEach(order => {
      order.items.forEach(item => {
        if (!productCounts[item.productId]) {
          const product = products.find(p => p.id === item.productId);
          productCounts[item.productId] = { name: product?.name || item.productName || item.productId, count: 0 };
        }
        productCounts[item.productId].count += item.quantity;
      });

      if (!cityCounts[order.city]) {
        cityCounts[order.city] = { count: 0 };
      }
      cityCounts[order.city].count++;
    });

    const bestProductEntry = Object.entries(productCounts).sort((a, b) => b[1].count - a[1].count)[0];
    const bestCityEntry = Object.entries(cityCounts).sort((a, b) => b[1].count - a[1].count)[0];

    const unpaidDebts = debts.reduce((acc, debt) => acc + (debt.amount - (debt.paidAmount || 0)), 0);

    // Chart Data: Last 7 days
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = subDays(new Date(), i);
      return format(d, 'yyyy-MM-dd');
    }).reverse();

    const chartData = last7Days.map(date => {
      const dayOrders = orders.filter(o => toDateString(o.createdAt || o.date).startsWith(date));
      const dayDelivered = dayOrders.filter(o => o.status === 'Livrée');
      const sales = dayDelivered.reduce((acc, curr) => acc + curr.totalPrice, 0);
      const profit = dayOrders.reduce((acc, order) => acc + calculateOrderProfit(order, settings), 0);
      return {
        date: format(parseISO(date), 'MMM dd'),
        sales,
        profit
      };
    });

    // Top Products for BarChart
    const topProductsData = Object.entries(productCounts)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([id, data]) => ({
        name: data.name.length > 15 ? data.name.substring(0, 12) + '...' : data.name,
        sales: data.count
      }));

    const statusCounts = orders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const defaultStatuses = [
      { id: 'Confirmée', label: 'Confirmée', color: 'text-blue-500', bg: 'bg-blue-500/10', icon: CheckCircle2 },
      { id: 'Expedée', label: 'Expedée', color: 'text-amber-500', bg: 'bg-amber-500/10', icon: Truck },
      { id: 'Livrée', label: 'Livrée', color: 'text-emerald-500', bg: 'bg-emerald-500/10', icon: Package },
      { id: 'Retournée', label: 'Retournée', color: 'text-rose-500', bg: 'bg-rose-500/10', icon: RefreshCw },
      { id: 'Annulé', label: 'Annulé', color: 'text-slate-500', bg: 'bg-slate-500/10', icon: XCircle },
    ];

    const displayStatuses = settings?.orderStatuses?.map(s => ({
      id: s.id,
      label: isRtl ? s.labelAr : s.label,
      color: s.color.startsWith('bg-') ? s.color.replace('bg-', 'text-') : 'text-blue-500',
      bg: s.color.startsWith('bg-') ? `${s.color}/10` : 'bg-blue-500/10',
      icon: s.label === 'Livrée' ? Package : s.label === 'Expedée' ? Truck : s.label === 'Retournée' ? RefreshCw : Layers
    })) || defaultStatuses;

    return {
      todayOrders: todayOrders.length,
      delivered: delivered.length,
      returned: returned.length,
      refused: refused.length,
      revenue: totalRevenue,
      profit: totalProfit,
      lowStock: lowStock.length,
      unpaidDebts,
      statusCounts,
      displayStatuses,
      bestProduct: bestProductEntry ? { name: bestProductEntry[1].name, count: bestProductEntry[1].count, image: 'https://picsum.photos/seed/watch/100/100' } : { name: isRtl ? 'لا يوجد' : 'N/A', count: 0, image: null },
      bestCity: bestCityEntry ? { name: bestCityEntry[0], count: bestCityEntry[1].count, image: 'https://picsum.photos/seed/casablanca/100/100' } : { name: isRtl ? 'لا يوجد' : 'N/A', count: 0, image: null },
      successRate: orders.length > 0 ? Math.round((delivered.length / orders.length) * 100) : 0,
      chartData,
      topProductsData,
      statusPieData: displayStatuses.map(status => ({
        name: status.label,
        value: statusCounts[status.id] || 0,
        color: status.id === 'Livrée' ? '#10b981' : 
               status.id === 'Expedée' ? '#f59e0b' : 
               status.id === 'Retournée' ? '#f43f5e' : 
               status.id === 'Confirmée' ? '#3b82f6' : 
               status.id === 'Annulé' ? '#64748b' : '#94a3b8'
      })).filter(d => d.value > 0),
      cityBarData: Object.entries(cityCounts)
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 10)
        .map(([city, data]) => ({
          name: city,
          orders: data.count
        })),
      avgOrderValue: delivered.length > 0 ? Math.round(totalRevenue / delivered.length) : 0
    };
  }, [orders, products, debts, settings, isRtl]);

  const filteredOrders = useMemo(() => {
    if (filter === 'All') return orders.slice(0, 10);
    const statusMap: Record<string, OrderStatus> = {
      'Livré': 'Livrée',
      'Retourner': 'Retournée',
      'En cours': 'Confirmée'
    };
    const mappedFilter = statusMap[filter] || filter;
    return orders.filter(o => o.status === mappedFilter).slice(0, 10);
  }, [orders, filter]);

  const successData = [
    { name: isRtl ? 'تم التوصيل' : 'Delivered', value: calculatedStats.successRate, color: '#10b981' },
    { name: isRtl ? 'مرتجع' : 'Returned', value: orders.length > 0 ? Math.round((orders.filter(o => o.status === 'Retournée').length / orders.length) * 100) : 0, color: '#f43f5e' },
    { name: isRtl ? 'مؤجل' : 'Reported', value: orders.length > 0 ? Math.round((orders.filter(o => o.status === 'Reporté').length / orders.length) * 100) : 0, color: '#f59e0b' },
    { name: isRtl ? 'ملغى' : 'Cancelled', value: orders.length > 0 ? Math.round((orders.filter(o => o.status === 'Annulé').length / orders.length) * 100) : 0, color: '#64748b' },
  ];

  return (
    <div className="p-4 lg:p-8 space-y-6 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-4", isRtl ? "md:flex-row-reverse" : "")}>
        <div className={isRtl ? "text-right" : "text-left"}>
          <h1 className="text-2xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            {isRtl ? `مرحباً بك، ${auth.currentUser?.displayName?.split(' ')[0] || 'أدمن'} 👋` : `Welcome, ${auth.currentUser?.displayName?.split(' ')[0] || 'Admin'} 👋`}
          </h1>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            {isRtl ? 'إليك نظرة سريعة على أداء متجرك اليوم.' : 'Here\'s a quick look at your store\'s performance today.'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate('/orders')}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
          >
            <Plus className="w-5 h-5" />
            {isRtl ? 'طلب جديد' : 'New Order'}
          </button>
          <button 
            onClick={() => navigate('/reports')}
            className="hidden sm:flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-xl font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <FileText className="w-5 h-5" />
            {isRtl ? 'التقارير' : 'Reports'}
          </button>
        </div>
      </div>

      {/* Debt Alert Banner */}
      {calculatedStats.unpaidDebts > 5000 && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-rose-500 text-white p-4 rounded-2xl flex items-center justify-between shadow-lg shadow-rose-500/20"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/20 rounded-lg">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold text-lg">{isRtl ? 'تنبيه الديون!' : 'Debt Alert!'}</p>
              <p className="text-sm opacity-90">
                {isRtl 
                  ? `لديك ديون غير مؤداة تصل إلى ${calculatedStats.unpaidDebts} درهم. يرجى المتابعة.` 
                  : `You have unpaid debts totaling ${calculatedStats.unpaidDebts} MAD. Please follow up.`}
              </p>
            </div>
          </div>
          <button 
            onClick={() => navigate('/debts')}
            className="px-6 py-2 bg-white text-rose-500 rounded-xl font-bold text-sm hover:bg-rose-50 transition-all"
          >
            {isRtl ? 'إدارة الديون' : 'Manage Debts'}
          </button>
        </motion.div>
      )}

      {/* Top Row: Main KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard 
          title={isRtl ? 'طلبات اليوم' : 'Today Orders'} 
          value={calculatedStats.todayOrders} 
          icon={ShoppingCart} 
          color="text-blue-600"
          bg="bg-blue-500/10"
          isRtl={isRtl}
          onClick={() => navigate('/orders')}
        />
        <StatCard 
          title={isRtl ? 'المبيعات (Livré)' : 'Revenue'} 
          value={`${calculatedStats.revenue} MAD`} 
          icon={DollarSign} 
          color="text-emerald-600"
          bg="bg-emerald-500/10"
          isRtl={isRtl}
          onClick={() => navigate('/reports')}
        />
        <StatCard 
          title={isRtl ? 'صافي الربح' : 'Net Profit'} 
          value={`${calculatedStats.profit} MAD`} 
          icon={TrendingUp} 
          color={calculatedStats.profit >= 0 ? "text-emerald-600" : "text-rose-600"}
          bg={calculatedStats.profit >= 0 ? "bg-emerald-500/10" : "bg-rose-500/10"}
          isRtl={isRtl}
          onClick={() => navigate('/reports')}
        />
        <StatCard 
          title={isRtl ? 'متوسط قيمة الطلب' : 'Avg. Order Value'} 
          value={`${calculatedStats.avgOrderValue} MAD`} 
          icon={Wallet} 
          color="text-indigo-600"
          bg="bg-indigo-500/10"
          isRtl={isRtl}
        />
        <StatCard 
          title={isRtl ? 'معدل التوصيل' : 'Delivery Rate'} 
          value={`${calculatedStats.successRate}%`} 
          icon={Truck} 
          color="text-emerald-600"
          bg="bg-emerald-500/10"
          isRtl={isRtl}
        />
        <StatCard 
          title={isRtl ? 'مخزون منخفض' : 'Low Stock'} 
          value={calculatedStats.lowStock} 
          icon={AlertTriangle} 
          color="text-rose-600"
          bg="bg-rose-500/10"
          isRtl={isRtl}
          onClick={() => navigate('/products')}
          warning={calculatedStats.lowStock > 0}
        />
      </div>

      {/* Status Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {calculatedStats.displayStatuses.map((status) => (
          <motion.div
            key={status.id}
            whileHover={{ y: -4, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/orders', { state: { status: status.id } })}
            className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center text-center group transition-all hover:shadow-xl hover:shadow-blue-500/5 cursor-pointer"
          >
            <div className={cn("p-4 rounded-2xl mb-4 transition-transform group-hover:rotate-12", status.bg)}>
              <status.icon className={cn("w-7 h-7", status.color)} />
            </div>
            <h4 className="text-3xl font-black text-slate-900 dark:text-white mb-1 tracking-tight">
              {calculatedStats.statusCounts[status.id] || 0}
            </h4>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              {status.label}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Charts & Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales & Profit Trend */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center justify-between mb-8", isRtl ? "flex-row-reverse" : "")}>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{isRtl ? 'اتجاهات المبيعات والأرباح' : 'Sales & Profit Trends'}</h3>
              <p className="text-xs text-slate-500">{isRtl ? 'تحليل الأداء لآخر 7 أيام' : 'Performance analysis for last 7 days'}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-600" />
                <span className="text-xs font-bold text-slate-500">{isRtl ? 'المبيعات' : 'Sales'}</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-slate-500">{isRtl ? 'الأرباح' : 'Profit'}</span>
              </div>
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={calculatedStats.chartData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    borderRadius: '16px', 
                    border: 'none', 
                    boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                    backgroundColor: '#fff',
                    padding: '12px'
                  }}
                  itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="sales" 
                  stroke="#2563eb" 
                  strokeWidth={4} 
                  fillOpacity={1} 
                  fill="url(#colorSales)" 
                  animationDuration={1500}
                />
                <Area 
                  type="monotone" 
                  dataKey="profit" 
                  stroke="#10b981" 
                  strokeWidth={4} 
                  fillOpacity={1} 
                  fill="url(#colorProfit)" 
                  animationDuration={1500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Products Bar Chart */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center justify-between mb-8", isRtl ? "flex-row-reverse" : "")}>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{isRtl ? 'المنتجات الأكثر مبيعاً' : 'Top Products'}</h3>
              <p className="text-xs text-slate-500">{isRtl ? 'بناءً على كمية المبيعات' : 'Based on sales quantity'}</p>
            </div>
            <div className="p-2 bg-blue-500/10 rounded-xl">
              <BarChart3 className="w-5 h-5 text-blue-500" />
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={calculatedStats.topProductsData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" hide />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#64748b', fontWeight: 'bold' }}
                  width={100}
                />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar 
                  dataKey="sales" 
                  fill="#3b82f6" 
                  radius={[0, 8, 8, 0]} 
                  barSize={20}
                  animationDuration={1500}
                >
                  {calculatedStats.topProductsData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === 0 ? '#2563eb' : '#3b82f6'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* New Charts Row: Status Pie & City Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Status Distribution (Pie Chart) */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center justify-between mb-8", isRtl ? "flex-row-reverse" : "")}>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{isRtl ? 'توزيع حالات الطلبات' : 'Order Status Distribution'}</h3>
              <p className="text-xs text-slate-500">{isRtl ? 'نظرة عامة على جميع الطلبات' : 'Overview of all order statuses'}</p>
            </div>
            <div className="p-2 bg-indigo-500/10 rounded-xl">
              <Layers className="w-5 h-5 text-indigo-500" />
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={calculatedStats.statusPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  animationDuration={1500}
                >
                  {calculatedStats.statusPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Orders by City (Bar Chart) */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center justify-between mb-8", isRtl ? "flex-row-reverse" : "")}>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{isRtl ? 'الطلبات حسب المدينة' : 'Orders by City'}</h3>
              <p className="text-xs text-slate-500">{isRtl ? 'أفضل 10 مدن حسب عدد الطلبات' : 'Top 10 cities by order volume'}</p>
            </div>
            <div className="p-2 bg-emerald-500/10 rounded-xl">
              <MapPin className="w-5 h-5 text-emerald-500" />
            </div>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={calculatedStats.cityBarData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#64748b', fontWeight: 'bold' }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#64748b', fontWeight: 'bold' }}
                />
                <Tooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Bar 
                  dataKey="orders" 
                  fill="#10b981" 
                  radius={[8, 8, 0, 0]} 
                  barSize={30}
                  animationDuration={1500}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Best Of Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Recent Activity Feed */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col">
          <div className={cn("flex items-center justify-between mb-6", isRtl ? "flex-row-reverse" : "")}>
            <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
              <div className="p-2 bg-amber-500/10 rounded-lg">
                <Activity className="w-5 h-5 text-amber-500" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{isRtl ? 'النشاط الأخير' : 'Recent Activity'}</h3>
            </div>
            <button className="text-xs font-bold text-blue-600 hover:underline">{isRtl ? 'عرض الكل' : 'View All'}</button>
          </div>
          
          <div className="space-y-6 flex-1">
            {orders.slice(0, 6).map((order, i) => (
              <div key={order.id} className={cn("flex items-start gap-4 relative", isRtl ? "flex-row-reverse" : "")}>
                {i !== 5 && <div className={cn("absolute top-10 bottom-[-24px] w-0.5 bg-slate-100 dark:bg-slate-800", isRtl ? "right-5" : "left-5")} />}
                <div className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10",
                  order.status === 'Livrée' ? "bg-emerald-100 text-emerald-600" :
                  order.status === 'Retournée' ? "bg-rose-100 text-rose-600" : "bg-blue-100 text-blue-600"
                )}>
                  {order.status === 'Livrée' ? <CheckCircle2 className="w-5 h-5" /> : 
                   order.status === 'Retournée' ? <RotateCcw className="w-5 h-5" /> : <ShoppingCart className="w-5 h-5" />}
                </div>
                <div className={cn("flex-1", isRtl ? "text-right" : "text-left")}>
                  <div className={cn("flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {isRtl ? `طلب جديد من ${order.customerName}` : `New order from ${order.customerName}`}
                    </p>
                    <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                      <a 
                        href={`tel:${order.phone}`}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                      >
                        <Phone className="w-3 h-3" />
                      </a>
                      <a 
                        href={`https://wa.me/${order.phone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors"
                      >
                        <MessageSquare className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {isRtl ? `الحالة: ${order.status} • ${order.totalPrice} درهم` : `Status: ${order.status} • ${order.totalPrice} MAD`}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {toDate(order.createdAt || order.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
        {/* Best Product */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-primary/50 transition-all">
          <div className={cn("flex items-center justify-between mb-4", isRtl ? "flex-row-reverse" : "")}>
            <h4 className="text-sm font-bold text-slate-500">{isRtl ? 'أفضل منتج مبيعاً' : 'Best Selling Product'}</h4>
            <div className="p-2 bg-primary/10 rounded-lg">
              <Package className="w-4 h-4 text-primary" />
            </div>
          </div>
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <img src={calculatedStats.bestProduct.image || 'https://picsum.photos/seed/product/100/100'} alt="Product" className="w-full h-full object-cover group-hover:scale-110 transition-transform" referrerPolicy="no-referrer" />
            </div>
            <div className={isRtl ? "text-right" : "text-left"}>
              <p className="text-lg font-black text-slate-900 dark:text-white line-clamp-1">{calculatedStats.bestProduct.name}</p>
              <p className="text-xs text-slate-500 font-bold">{calculatedStats.bestProduct.count} {isRtl ? 'مبيعات' : 'sales'}</p>
            </div>
          </div>
        </div>

        {/* Best City */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-success/50 transition-all">
          <div className={cn("flex items-center justify-between mb-4", isRtl ? "flex-row-reverse" : "")}>
            <h4 className="text-sm font-bold text-slate-500">{isRtl ? 'أفضل مدينة' : 'Top City'}</h4>
            <div className="p-2 bg-success/10 rounded-lg">
              <MapPin className="w-4 h-4 text-success" />
            </div>
          </div>
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
              <MapPin className="w-8 h-8 text-success" />
            </div>
            <div className={isRtl ? "text-right" : "text-left"}>
              <p className="text-lg font-black text-slate-900 dark:text-white">{calculatedStats.bestCity.name}</p>
              <p className="text-xs text-slate-500 font-bold">{calculatedStats.bestCity.count} {isRtl ? 'طلبات' : 'orders'}</p>
            </div>
          </div>
        </div>

        {/* Success Rate Card */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm group hover:border-warning/50 transition-all">
          <div className={cn("flex items-center justify-between mb-4", isRtl ? "flex-row-reverse" : "")}>
            <h4 className="text-sm font-bold text-slate-500">{isRtl ? 'معدل النجاح' : 'Success Rate'}</h4>
            <div className="p-2 bg-warning/10 rounded-lg">
              <TrendingUp className="w-4 h-4 text-warning" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <div>
              <p className="text-3xl font-black text-slate-900 dark:text-white">{calculatedStats.successRate}%</p>
              <p className="text-xs text-slate-500 mt-1">{isRtl ? 'من إجمالي الطلبات' : 'Of total orders'}</p>
            </div>
            <div className="w-24 h-12">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={[{v: 30}, {v: 45}, {v: 35}, {v: 60}, {v: 55}, {v: 75}, {v: calculatedStats.successRate}]}>
                  <Area type="monotone" dataKey="v" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.1} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Orders Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className={cn("p-6 border-b dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4", isRtl ? "flex-row-reverse" : "")}>
          <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
            <div className="p-2 bg-blue-500/10 rounded-lg">
              <ShoppingCart className="w-5 h-5 text-blue-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{isRtl ? 'نظرة سريعة على الطلبات' : 'Quick Orders View'}</h3>
          </div>
          <div className={cn("flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto", isRtl ? "flex-row-reverse" : "")}>
            <button 
              onClick={() => setFilter('All')}
              className={cn(
                "px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap",
                filter === 'All' ? "bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white" : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {isRtl ? 'الكل' : 'All'}
            </button>
            <button 
              onClick={() => setFilter('Livré')}
              className={cn(
                "px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap",
                filter === 'Livré' ? "bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white" : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {isRtl ? 'مسلمة' : 'Delivered'}
            </button>
            <button 
              onClick={() => setFilter('Retourner')}
              className={cn(
                "px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap",
                filter === 'Retourner' ? "bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white" : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {isRtl ? 'راجعة' : 'Returned'}
            </button>
            <button 
              onClick={() => setFilter('En cours')}
              className={cn(
                "px-4 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap",
                filter === 'En cours' ? "bg-white dark:bg-slate-900 shadow-sm text-slate-900 dark:text-white" : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {isRtl ? 'معلقة' : 'Pending'}
            </button>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={cn("bg-slate-50/50 dark:bg-slate-800/50 text-slate-500 font-bold", isRtl ? "text-right" : "text-left")}>
                <th className="px-6 py-4">{isRtl ? 'رقم الطلب' : 'Order ID'}</th>
                <th className="px-6 py-4">{isRtl ? 'العميل' : 'Customer'}</th>
                <th className="px-6 py-4">{isRtl ? 'الهاتف' : 'Phone'}</th>
                <th className="px-6 py-4">{isRtl ? 'الحالة' : 'Status'}</th>
                <th className="px-6 py-4">{isRtl ? 'المدينة' : 'City'}</th>
                <th className="px-6 py-4">{isRtl ? 'المبلغ' : 'Amount'}</th>
                <th className="px-6 py-4">{isRtl ? 'الربح' : 'Profit'}</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-slate-800">
              {filteredOrders.length > 0 ? filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all">
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">#{order.orderNumber}</td>
                  <td className="px-6 py-4">
                    <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                      <img 
                        src={`https://ui-avatars.com/api/?name=${order.customerName}&background=random`} 
                        alt="Avatar" 
                        className="w-8 h-8 rounded-full"
                      />
                      <span className="font-bold text-slate-900 dark:text-white">{order.customerName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                      <a 
                        href={`tel:${order.phone}`}
                        className="p-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                        title={isRtl ? 'اتصال' : 'Call'}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      <a 
                        href={`https://wa.me/${order.phone.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition-colors"
                        title={isRtl ? 'واتساب' : 'WhatsApp'}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                      </a>
                      <span className="text-xs text-slate-500 font-bold">{order.phone}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-3 py-1 rounded-lg text-[10px] font-black uppercase",
                      order.status === 'Livrée' ? "bg-emerald-500 text-white" :
                      order.status === 'Retournée' ? "bg-rose-500 text-white" :
                      order.status === 'Reporté' ? "bg-amber-500 text-white" :
                      order.status === 'Annulé' ? "bg-slate-500 text-white" : "bg-blue-500 text-white"
                    )}>
                      {order.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500 font-medium">{order.city}</td>
                  <td className="px-6 py-4 font-black text-slate-900 dark:text-white">{order.totalPrice} MAD</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-xs font-black",
                      calculateOrderProfit(order, settings) >= 0 ? "text-emerald-600" : "text-rose-600"
                    )}>
                      {calculateOrderProfit(order, settings).toLocaleString()} MAD
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => navigate('/orders')}
                        className="p-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    {isRtl ? 'لا توجد طلبات لعرضها' : 'No orders to display'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="md:hidden p-4 space-y-4">
          {filteredOrders.map((order) => (
            <div key={order.id} className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className={cn("flex items-center justify-between mb-3", isRtl ? "flex-row-reverse" : "")}>
                <span className="font-bold text-slate-900 dark:text-white">#{order.orderNumber}</span>
                <span className={cn(
                  "px-2 py-1 rounded-lg text-[10px] font-black uppercase",
                  order.status === 'Livrée' ? "bg-emerald-500 text-white" :
                  order.status === 'Retournée' ? "bg-rose-500 text-white" : "bg-blue-500 text-white"
                )}>
                  {order.status}
                </span>
              </div>
              <div className={cn("flex items-center gap-3 mb-3", isRtl ? "flex-row-reverse" : "")}>
                <img 
                  src={`https://ui-avatars.com/api/?name=${order.customerName}&background=random`} 
                  alt="" 
                  className="w-10 h-10 rounded-full"
                />
                <div className={isRtl ? "text-right" : ""}>
                  <p className="font-bold text-slate-900 dark:text-white text-sm">{order.customerName}</p>
                  <p className="text-xs text-slate-500">{order.city}</p>
                </div>
              </div>
              <div className={cn("flex items-center justify-between pt-3 border-t dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="flex items-center gap-2">
                  <a 
                    href={`tel:${order.phone}`}
                    className="p-2 bg-blue-50 text-blue-600 rounded-xl"
                  >
                    <Phone className="w-4 h-4" />
                  </a>
                  <a 
                    href={`https://wa.me/${order.phone.replace(/\D/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 bg-emerald-50 text-emerald-600 rounded-xl"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </a>
                </div>
                <p className="font-black text-slate-900 dark:text-white">{order.totalPrice} MAD</p>
              </div>
            </div>
          ))}
        </div>

        <div className={cn("p-6 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-center gap-4", isRtl ? "flex-row-reverse" : "")}>
          <button 
            onClick={() => navigate('/orders')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
          >
            <Plus className="w-4 h-4" /> {isRtl ? 'اضافة طلب جديد' : 'Add New Order'}
          </button>
          <button 
            onClick={() => navigate('/orders')}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <Upload className="w-4 h-4" /> {isRtl ? 'استيراد الطلبات' : 'Import Orders'}
          </button>
          <button 
            onClick={() => navigate('/invoices')}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <Download className="w-4 h-4" /> {isRtl ? 'تصدير' : 'Export'}
          </button>
          <button 
            onClick={() => navigate('/reports')}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
          >
            <FileText className="w-4 h-4" /> {isRtl ? 'نموذج تحميل' : 'Download Template'}
          </button>
        </div>
      </div>
    </div>
  );
}
