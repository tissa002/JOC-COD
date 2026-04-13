import React, { useState, useMemo, useCallback } from 'react';
import { 
  Calculator, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Calendar, 
  Plus, 
  Search, 
  Filter, 
  ArrowUpRight, 
  ArrowDownRight,
  PieChart as PieChartIcon,
  BarChart3,
  Download,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Clock,
  Package,
  Truck,
  Zap,
  CreditCard,
  MoreVertical,
  Settings2,
  RotateCcw
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { useOffline } from '../hooks/useOffline';
import { cn } from '../lib/utils';
import { formatCurrency } from '../utils/format';
import { DailyProfit } from '../types';

const DailyProfitPage: React.FC = () => {
  const { dailyProfits, settings, addDailyProfit } = useOffline();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DailyProfit | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<DailyProfit>>({
    date: new Date().toISOString().split('T')[0],
    totalSent: 0,
    deliveredCount: 0,
    returnedCount: 0,
    refusedCount: 0,
    sellPrice: 200,
    buyPrice: 85,
    adSpend: 0,
    extraExpenses: 0,
    extraIncome: 0,
    netProfit: 0
  });

  const storeSettings = settings[0] || {
    sellingPriceDefault: 200,
    productCostDefault: 85,
    shippingCostDefault: 31,
    confirmationCostDefault: 10,
    packagingCostDefault: 1,
    returnCostDefault: 5,
    refusedCostDefault: 15,
    language: 'ar'
  };

  React.useEffect(() => {
    if (editingRecord) {
      setFormData(editingRecord);
    } else {
      setFormData({
        date: new Date().toISOString().split('T')[0],
        totalSent: 0,
        deliveredCount: 0,
        returnedCount: 0,
        refusedCount: 0,
        sellPrice: storeSettings.sellingPriceDefault,
        buyPrice: storeSettings.productCostDefault,
        adSpend: 0,
        extraExpenses: 0,
        extraIncome: 0,
        netProfit: 0
      });
    }
  }, [editingRecord, isModalOpen, storeSettings]);

  const calculateProfit = useCallback((data: Partial<DailyProfit>) => {
    const totalOrders = data.totalSent || 0;
    const deliveredCount = data.deliveredCount || 0;
    const returnedCount = data.returnedCount || 0;
    const refusedCount = data.refusedCount || 0;
    const adSpend = data.adSpend || 0;
    const extraExpenses = data.extraExpenses || 0;
    const extraIncome = data.extraIncome || 0;
    const sellPrice = data.sellPrice || storeSettings.sellingPriceDefault;
    const buyPrice = data.buyPrice || storeSettings.productCostDefault;

    // ① تكلفة الإعلان لكل طلبية
    const adCostPerOrder = totalOrders > 0 ? adSpend / totalOrders : 0;

    // ② التكلفة الكاملة لكل مسلَّمة
    const fullCostPerDelivered = buyPrice + 
                                 storeSettings.shippingCostDefault + 
                                 storeSettings.confirmationCostDefault + 
                                 storeSettings.packagingCostDefault + 
                                 adCostPerOrder;

    // ③ إجمالي تكاليف المسلَّمة
    const totalDeliveredCosts = fullCostPerDelivered * deliveredCount;

    // ④ رسوم المرتجعة (5 MAD ثابت)
    const returnFees = returnedCount * storeSettings.returnCostDefault;

    // ⑤ خسارة المرفوضة (15 MAD ثابت)
    const refusalLoss = refusedCount * storeSettings.refusedCostDefault;

    // ⑥ إجمالي المصاريف
    const totalExpenses = totalDeliveredCosts + returnFees + refusalLoss + extraExpenses;

    // ⑦ الإيرادات
    const revenue = (deliveredCount * sellPrice) + extraIncome;

    // ⑧ صافي الربح
    return revenue - totalExpenses;
  }, [storeSettings]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const netProfit = calculateProfit(formData);
    const recordData = {
      ...formData,
      id: formData.date,
      shippingCost: storeSettings.shippingCostDefault || 0,
      confirmationCost: storeSettings.confirmationCostDefault || 0,
      packagingCost: storeSettings.packagingCostDefault || 0,
      returnCost: storeSettings.returnCostDefault || 0,
      refusedCost: storeSettings.refusedCostDefault || 0,
      netProfit: netProfit || 0
    } as DailyProfit;

    await addDailyProfit(recordData); 
    setIsModalOpen(false);
    setEditingRecord(null);
  }, [formData, calculateProfit, storeSettings, addDailyProfit]);
  
  const isRtl = storeSettings?.language === 'ar';

  const [showFixedData, setShowFixedData] = useState(false);

  const filteredRecords = useMemo(() => dailyProfits.filter(p => 
    p.date.includes(searchTerm)
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [dailyProfits, searchTerm]);
  
  const stats = useMemo(() => {
    const totalRevenue = dailyProfits.reduce((sum, p) => sum + (p.deliveredCount * (p.sellPrice || storeSettings.sellingPriceDefault) + (p.extraIncome || 0)), 0);
    const totalProfit = dailyProfits.reduce((sum, p) => sum + p.netProfit, 0);
    const totalExpenses = totalRevenue - totalProfit;
    const successRate = dailyProfits.length > 0 ? `${Math.round((dailyProfits.reduce((s, p) => s + p.deliveredCount, 0) / dailyProfits.reduce((s, p) => s + p.totalSent, 0)) * 100)}%` : '0%';

    return [
      { label: isRtl ? 'إجمالي الإيرادات' : 'Total Revenue', value: formatCurrency(totalRevenue), icon: DollarSign, color: 'blue' },
      { label: isRtl ? 'إجمالي المصاريف' : 'Total Expenses', value: formatCurrency(totalExpenses), icon: TrendingDown, color: 'rose' },
      { label: isRtl ? 'صافي الربح' : 'Net Profit', value: formatCurrency(totalProfit), icon: TrendingUp, color: 'emerald' },
      { label: isRtl ? 'نسبة التسليم' : 'Success Rate', value: successRate, icon: BarChart3, color: 'indigo' },
    ];
  }, [dailyProfits, storeSettings, isRtl]);

  const last30Days = useMemo(() => dailyProfits.slice(-30).map(p => ({
    date: new Date(p.date).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', { day: 'numeric', month: 'short' }),
    profit: p.netProfit,
    revenue: (p.deliveredCount * (p.sellPrice || storeSettings.sellingPriceDefault)) + (p.extraIncome || 0)
  })), [dailyProfits, storeSettings, isRtl]);

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-secondary p-0.5 shadow-vibrant">
            <div className="w-full h-full rounded-[0.9rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <Calculator className="w-6 h-6 text-primary" />
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'الربح اليومي' : 'Daily Profit'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-0.5 flex items-center gap-1.5 text-xs">
              <TrendingUp className="w-3.5 h-3.5 text-primary" />
              {isRtl ? 'تتبع أرباحك ومصاريفك اليومية بدقة' : 'Track your daily profits and expenses accurately'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowFixedData(!showFixedData)}
            className={cn(
              "flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-black text-xs transition-all shadow-soft border",
              showFixedData 
                ? "bg-primary text-white border-primary" 
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50"
            )}
          >
            <Settings2 className="w-4 h-4" />
            <span>{isRtl ? 'البيانات الثابتة' : 'Fixed Data'}</span>
          </button>
          <button className="flex items-center justify-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl font-black text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-50 transition-all shadow-soft">
            <Download className="w-4 h-4" />
            <span>{isRtl ? 'تصدير' : 'Export'}</span>
          </button>
          <button 
            onClick={() => {
              setEditingRecord(null);
              setIsModalOpen(true);
            }}
            className="btn-primary py-2 px-6 text-xs shadow-vibrant"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'إضافة سجل' : 'Add Record'}</span>
          </button>
        </div>
      </div>

      {/* Fixed Data Section */}
      <AnimatePresence>
        {showFixedData && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="app-card border-none shadow-soft bg-slate-50 dark:bg-slate-800/50 mb-8 p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                    <Settings2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                      {isRtl ? 'البيانات الثابتة (الإعدادات الافتراضية)' : 'Fixed Data (Default Settings)'}
                    </h3>
                    <p className="text-slate-500 text-[10px] font-bold">
                      {isRtl ? 'هذه القيم تُستخدم تلقائياً في حساب الأرباح لكل سجل جديد' : 'These values are automatically used in profit calculations for each new record'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowFixedData(false)}
                  className="p-2 hover:bg-white dark:hover:bg-slate-800 rounded-lg text-slate-400 transition-all"
                >
                  <XCircle className="w-5 h-5" />
                </button>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: isRtl ? 'سعر البيع' : 'Sell Price', key: 'sellingPriceDefault', icon: DollarSign },
                  { label: isRtl ? 'تكلفة المنتج' : 'Product Cost', key: 'productCostDefault', icon: Package },
                  { label: isRtl ? 'تكلفة الشحن' : 'Shipping', key: 'shippingCostDefault', icon: Truck },
                  { label: isRtl ? 'تأكيد الطلب' : 'Confirmation', key: 'confirmationCostDefault', icon: CheckCircle2 },
                  { label: isRtl ? 'التغليف' : 'Packaging', key: 'packagingCostDefault', icon: Package },
                  { label: isRtl ? 'رسوم المرتجع' : 'Return Fee', key: 'returnCostDefault', icon: RotateCcw },
                ].map((item) => (
                  <div key={item.key} className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm">
                    <div className="flex items-center gap-1.5 mb-2">
                      <item.icon className="w-3 h-3 text-primary" />
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{item.label}</span>
                    </div>
                    <p className="text-sm font-black text-slate-900 dark:text-white">{formatCurrency(storeSettings[item.key as keyof typeof storeSettings] as number)}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex justify-end">
                <button 
                  onClick={() => window.location.href = '/settings'}
                  className="text-[10px] font-black text-primary hover:underline uppercase tracking-widest flex items-center gap-1.5"
                >
                  <Settings2 className="w-3 h-3" />
                  {isRtl ? 'تعديل في الإعدادات' : 'Edit in Settings'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div 
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="app-card border-none shadow-soft group relative overflow-hidden"
          >
            <div className="absolute -right-4 -top-4 w-20 h-20 bg-primary/5 rounded-full blur-xl group-hover:bg-primary/10 transition-all"></div>
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center text-white mb-4 transition-transform group-hover:scale-110 group-hover:rotate-6 shadow-lg",
              stat.color === 'blue' ? "bg-gradient-to-br from-blue-500 to-indigo-600 shadow-blue-500/30" :
              stat.color === 'rose' ? "bg-gradient-to-br from-rose-400 to-pink-600 shadow-rose-500/30" :
              stat.color === 'emerald' ? "bg-gradient-to-br from-emerald-400 to-teal-600 shadow-emerald-500/30" :
              "bg-gradient-to-br from-indigo-400 to-purple-600 shadow-indigo-500/30"
            )}>
              <stat.icon className="w-5 h-5" />
            </div>
            <p className="text-slate-400 dark:text-slate-500 text-[9px] font-black uppercase tracking-[0.2em] mb-0.5">{stat.label}</p>
            <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tighter">{stat.value}</h3>
          </motion.div>
        ))}
      </div>

      {/* Chart */}
      <div className="app-card border-none shadow-soft p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
            {isRtl ? 'أداء الأرباح (آخر 30 يوم)' : 'Profit Performance (Last 30 Days)'}
          </h3>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-sm shadow-blue-500/20"></div>
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'المبيعات' : 'Revenue'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/20"></div>
              <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'الأرباح' : 'Profit'}</span>
            </div>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={last30Days}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" strokeOpacity={0.5} />
              <XAxis 
                dataKey="date" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 9, fontWeight: 800, fill: '#94a3b8' }} 
                dy={15} 
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 9, fontWeight: 800, fill: '#94a3b8' }} 
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  borderRadius: '16px', 
                  border: 'none', 
                  boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                  padding: '10px 14px'
                }}
                itemStyle={{ fontWeight: 900, fontSize: '11px' }}
                labelStyle={{ fontWeight: 900, marginBottom: '6px', color: '#64748b', fontSize: '10px' }}
              />
              <Area type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
              <Area type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorProfit)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Daily Records Table */}
      <div className="app-card border-none shadow-soft p-0 overflow-hidden">
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
            {isRtl ? 'السجلات اليومية' : 'Daily Records'}
          </h3>
          <div className="relative group w-full md:w-72">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Search className="w-3.5 h-3.5 text-slate-400 group-focus-within:text-primary transition-colors" />
            </div>
            <input 
              type="text" 
              placeholder={isRtl ? 'بحث بالتاريخ...' : 'Search by date...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border-transparent focus:bg-white dark:focus:bg-slate-800"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">{isRtl ? 'التاريخ' : 'Date'}</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">{isRtl ? 'المرسلة' : 'Sent'}</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">{isRtl ? 'المسلَّمة' : 'Delivered'}</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">{isRtl ? 'المرتجعة/المرفوضة' : 'Ret/Ref'}</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none">{isRtl ? 'صافي الربح' : 'Net Profit'}</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right leading-none">{isRtl ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
              {filteredRecords.map((record) => (
                <tr key={record.id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-all">
                  <td className="px-6 py-4">
                    <span className="text-xs font-black text-slate-900 dark:text-white tracking-tight group-hover:text-primary transition-colors">
                      {new Date(record.date).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-black text-slate-700 dark:text-slate-300">{record.totalSent}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 text-[10px] font-black shadow-sm">
                      {record.deliveredCount}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 text-[9px] font-black uppercase tracking-wider shadow-sm">R: {record.returnedCount}</span>
                      <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-600 dark:bg-rose-900/20 dark:text-rose-400 text-[9px] font-black uppercase tracking-wider shadow-sm">F: {record.refusedCount}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-xs font-black px-3 py-1.5 rounded-xl shadow-sm tracking-tight",
                      record.netProfit >= 0 ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30" : "bg-rose-50 text-rose-600 dark:bg-rose-900/20 dark:text-rose-400 border border-rose-100 dark:border-rose-900/30"
                    )}>
                      {formatCurrency(record.netProfit)}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button 
                        onClick={() => {
                          setEditingRecord(record);
                          setIsModalOpen(true);
                        }}
                        className="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 dark:hover:bg-primary/10 rounded-xl transition-all"
                      >
                        <Settings2 className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 dark:hover:bg-primary/10 rounded-xl transition-all">
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Record Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-2xl h-full md:h-auto md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[2.5rem] shadow-2xl border-none md:border md:border-slate-100 md:dark:border-slate-800"
            >
              <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md z-10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="md:hidden p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
                  >
                    <Plus className="w-6 h-6 text-slate-400 rotate-45" />
                  </button>
                  <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                    {isRtl ? (editingRecord ? 'تعديل سجل مالي' : 'إضافة سجل مالي') : (editingRecord ? 'Edit Financial Record' : 'Add Financial Record')}
                  </h2>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="hidden md:block p-3 hover:bg-white dark:hover:bg-slate-800 rounded-2xl transition-all shadow-sm"
                >
                  <XCircle className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6 custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'التاريخ' : 'Date'}</label>
                    <input 
                      type="date" 
                      required
                      value={formData.date}
                      onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                      className="input-field py-3 rounded-xl font-bold"
                    />
                  </div>

                  <div className="md:col-span-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'إحصاء الطلبيات' : 'Order Statistics'}</h4>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'إجمالي المرسلة' : 'Total Sent'}</label>
                    <input 
                      type="text"
                      inputMode="numeric"
                      required
                      value={formData.totalSent || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setFormData(prev => ({ ...prev, totalSent: parseInt(val) || 0 }));
                      }}
                      className="input-field py-3 rounded-xl text-lg font-black"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'عدد المسلَّمة' : 'Delivered Count'}</label>
                    <input 
                      type="text"
                      inputMode="numeric"
                      required
                      value={formData.deliveredCount || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setFormData(prev => ({ ...prev, deliveredCount: parseInt(val) || 0 }));
                      }}
                      className="input-field py-3 rounded-xl text-lg font-black text-emerald-600"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'عدد المرتجعة' : 'Returned Count'}</label>
                    <input 
                      type="text"
                      inputMode="numeric"
                      required
                      value={formData.returnedCount || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setFormData(prev => ({ ...prev, returnedCount: parseInt(val) || 0 }));
                      }}
                      className="input-field py-3 rounded-xl text-lg font-black text-amber-600"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'عدد المرفوضة' : 'Refused Count'}</label>
                    <input 
                      type="text"
                      inputMode="numeric"
                      required
                      value={formData.refusedCount || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setFormData(prev => ({ ...prev, refusedCount: parseInt(val) || 0 }));
                      }}
                      className="input-field py-3 rounded-xl text-lg font-black text-rose-600"
                      placeholder="0"
                    />
                  </div>

                  <div className="md:col-span-2 border-b border-slate-100 dark:border-slate-800 pb-2 mt-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الأسعار والتكاليف' : 'Prices & Costs'}</h4>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'سعر البيع (MAD)' : 'Sell Price (MAD)'}</label>
                    <input 
                      type="text"
                      inputMode="decimal"
                      required
                      value={formData.sellPrice || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9.]/g, '');
                        setFormData(prev => ({ ...prev, sellPrice: parseFloat(val) || 0 }));
                      }}
                      className="input-field py-3 rounded-xl font-black"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'تكلفة المنتج (MAD)' : 'Buy Price (MAD)'}</label>
                    <input 
                      type="text"
                      inputMode="decimal"
                      required
                      value={formData.buyPrice || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9.]/g, '');
                        setFormData(prev => ({ ...prev, buyPrice: parseFloat(val) || 0 }));
                      }}
                      className="input-field py-3 rounded-xl font-black"
                      placeholder="0.00"
                    />
                  </div>

                  <div className="md:col-span-2 border-b border-slate-100 dark:border-slate-800 pb-2 mt-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'التكاليف الإضافية' : 'Extra Costs'}</h4>
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الإعلانات (MAD)' : 'Ad Spend (MAD)'}</label>
                    <input 
                      type="text"
                      inputMode="decimal"
                      required
                      value={formData.adSpend || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9.]/g, '');
                        setFormData(prev => ({ ...prev, adSpend: parseFloat(val) || 0 }));
                      }}
                      className="input-field py-3 rounded-xl font-black"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'مصاريف إضافية' : 'Extra Expenses'}</label>
                    <input 
                      type="text"
                      inputMode="decimal"
                      value={formData.extraExpenses || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9.]/g, '');
                        setFormData(prev => ({ ...prev, extraExpenses: parseFloat(val) || 0 }));
                      }}
                      className="input-field py-3 rounded-xl font-black"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'دخل إضافي' : 'Extra Income'}</label>
                    <input 
                      type="text"
                      inputMode="decimal"
                      value={formData.extraIncome || ''}
                      onChange={(e) => {
                        const val = e.target.value.replace(/[^0-9.]/g, '');
                        setFormData(prev => ({ ...prev, extraIncome: parseFloat(val) || 0 }));
                      }}
                      className="input-field py-3 rounded-xl font-black"
                      placeholder="0.00"
                    />
                  </div>
                </div>

                <div className="p-6 bg-primary/5 rounded-3xl border border-primary/10 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-1">{isRtl ? 'صافي الربح المتوقع' : 'Estimated Net Profit'}</p>
                    <p className="text-3xl font-black text-primary tracking-tighter">{formatCurrency(calculateProfit(formData))}</p>
                  </div>
                  <TrendingUp className="w-10 h-10 text-primary/20" />
                </div>

                <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-8 py-4 text-sm font-black text-slate-500 hover:text-slate-700 transition-all"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button 
                    type="submit"
                    className="btn-primary py-4 px-12 text-sm shadow-vibrant"
                  >
                    {isRtl ? 'حفظ السجل' : 'Save Record'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DailyProfitPage;
