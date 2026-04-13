import { useState, useEffect, useMemo } from 'react';
import { 
  Calculator, 
  Save, 
  TrendingUp, 
  DollarSign, 
  Package, 
  Truck, 
  Target,
  Plus,
  Minus,
  RefreshCw,
  History,
  Edit2,
  Trash2,
  XCircle,
  Loader2,
  Calendar,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { calculateDailyProfit, ProfitInputs } from '../lib/calculations';
import { cn, toDate } from '../lib/utils';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { toast } from 'sonner';

interface DailyProfitRecord extends ProfitInputs {
  id: string;
  date: string;
  netProfit: number;
  revenue: number;
  totalCosts: number;
  successRate: number;
  adCostPerOrder: number;
  adCostPerSale: number;
  profitPerDelivered: number;
  returnedLoss: number;
  breakdown?: {
    productCost: number;
    adsCost: number;
    deliveryCost: number;
    confirmationCost: number;
    returnCost: number;
    refusedCost: number;
    packagingCost: number;
    fixedDailyCost: number;
    extraExpenses: number;
  };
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

const InputField = ({ label, field, icon: Icon, prefix, inputs, handleInputChange, isRtl }: { label: string, field: keyof ProfitInputs, icon: any, prefix?: string, inputs: any, handleInputChange: any, isRtl: boolean }) => (
  <div className="space-y-1.5">
    <label className={cn("text-[10px] font-black text-slate-500 uppercase tracking-widest block px-1", isRtl ? "text-right" : "")}>
      {label}
    </label>
    <div className="relative group">
      <div className={cn("absolute inset-y-0 flex items-center px-3 pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors", isRtl ? "right-0" : "left-0")}>
        <Icon className="w-3.5 h-3.5" />
      </div>
      <input 
        type="number" 
        step="any"
        value={inputs[field]}
        onFocus={(e) => e.target.select()}
        onChange={(e) => handleInputChange(field, e.target.value)}
        className={cn(
          "w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
          isRtl ? "pr-10 pl-3 text-right" : "pl-10 pr-3"
        )}
        placeholder="0"
      />
      {prefix && (
        <div className={cn("absolute inset-y-0 flex items-center px-3 pointer-events-none text-slate-400 text-[9px] font-black uppercase", isRtl ? "left-0" : "right-0")}>
          {prefix}
        </div>
      )}
    </div>
  </div>
);

export default function DailyProfit({ language }: { language: 'ar' | 'en' }) {
  const isRtl = language === 'ar';
  const [history, setHistory] = useState<DailyProfitRecord[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<DailyProfitRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [timeFilter, setTimeFilter] = useState<'Today' | 'Yesterday' | 'This Week' | 'Last Week' | 'This Month' | 'Last Month' | 'This Year' | 'Custom' | 'All'>('All');
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
  
  const [isMonthlyMode, setIsMonthlyMode] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncDate, setSyncDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Use string state for inputs to allow typing decimals easily
  const [inputs, setInputs] = useState<Record<keyof ProfitInputs, string>>({
    totalOrders: '',
    deliveredCount: '',
    returnedCount: '',
    refusedCount: '',
    sellPrice: '200',
    buyPrice: '85',
    packagingCost: '1',
    confirmationCost: '10',
    shippingCost: '31',
    returnCost: '5',
    refusedCost: '15',
    adSpend: '',
    fixedMonthlyCost: '1030',
    extraExpenses: '',
    extraIncome: ''
  });

  const numericInputs = useMemo(() => {
    const result: any = {};
    Object.keys(inputs).forEach(key => {
      const val = inputs[key as keyof ProfitInputs];
      result[key] = val === '' ? 0 : parseFloat(val) || 0;
    });
    return result as ProfitInputs;
  }, [inputs]);

  const results = useMemo(() => calculateDailyProfit(numericInputs, isMonthlyMode), [numericInputs, isMonthlyMode]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'dailyProfits'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DailyProfitRecord));
      setHistory(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'dailyProfits'));
    return () => unsubscribe();
  }, [auth.currentUser]);

  const syncFromOrders = async () => {
    if (!auth.currentUser) return;
    setIsSyncing(true);
    try {
      const targetDate = syncDate;
      const ordersRef = collection(db, 'orders');
      // We'll fetch all orders and filter client-side for simplicity and to avoid complex indexes for now
      // In a real app with millions of orders, we'd use a more targeted query
      const snapshot = await onSnapshot(ordersRef, (snapshot) => {
        const allOrders = snapshot.docs.map(doc => doc.data());
        const dayOrders = allOrders.filter(o => {
          const orderDate = toDate(o.createdAt || o.date).toISOString().split('T')[0];
          return orderDate === targetDate;
        });

        const delivered = dayOrders.filter(o => o.status === 'Livrée').length;
        const returned = dayOrders.filter(o => o.status === 'Retournée').length;
        const refused = dayOrders.filter(o => o.status === 'Refuse').length;
        const total = dayOrders.length;

        setInputs(prev => ({
          ...prev,
          totalOrders: total.toString(),
          deliveredCount: delivered.toString(),
          returnedCount: returned.toString(),
          refusedCount: refused.toString()
        }));
        
        toast.success(isRtl ? `تم سحب البيانات بنجاح لـ ${targetDate}` : `Data synced successfully for ${targetDate}`);
        setIsSyncing(false);
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'orders');
        setIsSyncing(false);
      });
      
      // Since we want a one-time fetch for sync, we unsubscribe immediately after first result
      // But onSnapshot is tricky for one-time. Let's use getDocs instead for this specific action.
    } catch (error) {
      console.error("Sync error:", error);
      setIsSyncing(false);
    }
  };

  const handleSync = async () => {
    if (!auth.currentUser) return;
    setIsSyncing(true);
    try {
      const { getDocs, query, where, collection } = await import('firebase/firestore');
      const targetDate = syncDate;
      
      // We need to handle different date formats in the DB
      // For now, let's fetch all and filter as it's safer for varying formats
      const querySnapshot = await getDocs(collection(db, 'orders'));
      const allOrders = querySnapshot.docs.map(doc => doc.data());
      
      const dayOrders = allOrders.filter(o => {
        try {
          const orderDate = toDate(o.createdAt || o.date).toISOString().split('T')[0];
          return orderDate === targetDate;
        } catch (e) {
          return false;
        }
      });

      const delivered = dayOrders.filter(o => o.status === 'Livrée').length;
      const returned = dayOrders.filter(o => o.status === 'Retournée').length;
      const refused = dayOrders.filter(o => o.status === 'Refuse' || o.status === 'Refusée').length;
      const total = dayOrders.length;

      setInputs(prev => ({
        ...prev,
        totalOrders: total.toString(),
        deliveredCount: delivered.toString(),
        returnedCount: returned.toString(),
        refusedCount: refused.toString()
      }));

      toast.success(isRtl ? `تم تحديث الأرقام من الطلبات (${dayOrders.length} طلب)` : `Updated counts from orders (${dayOrders.length} orders)`);
    } catch (error) {
      console.error("Sync error:", error);
      toast.error(isRtl ? 'فشل سحب البيانات' : 'Failed to sync data');
    } finally {
      setIsSyncing(false);
    }
  };

  const filteredHistory = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    
    const startOfLastWeek = new Date(startOfWeek);
    startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);
    
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    return history.filter(record => {
      const recordDate = new Date(record.date);
      if (timeFilter === 'Today') return recordDate >= today;
      if (timeFilter === 'Yesterday') return recordDate >= yesterday && recordDate < today;
      if (timeFilter === 'This Week') return recordDate >= startOfWeek;
      if (timeFilter === 'Last Week') return recordDate >= startOfLastWeek && recordDate < startOfWeek;
      if (timeFilter === 'This Month') return recordDate >= startOfMonth;
      if (timeFilter === 'Last Month') return recordDate >= startOfLastMonth && recordDate < startOfMonth;
      if (timeFilter === 'This Year') return recordDate >= startOfYear;
      if (timeFilter === 'Custom') {
        if (!dateRange.start && !dateRange.end) return true;
        const start = dateRange.start ? new Date(dateRange.start) : new Date(0);
        const end = dateRange.end ? new Date(dateRange.end) : new Date();
        end.setHours(23, 59, 59, 999);
        return recordDate >= start && recordDate <= end;
      }
      return true;
    });
  }, [history, timeFilter, dateRange]);

  const totals = useMemo(() => {
    return filteredHistory.reduce((acc, curr) => ({
      revenue: acc.revenue + curr.revenue,
      netProfit: acc.netProfit + curr.netProfit,
      totalCosts: acc.totalCosts + curr.totalCosts,
      returnedLoss: acc.returnedLoss + (curr.returnedLoss || 0),
      totalOrders: acc.totalOrders + curr.totalOrders,
      deliveredCount: acc.deliveredCount + curr.deliveredCount,
    }), { revenue: 0, netProfit: 0, totalCosts: 0, returnedLoss: 0, totalOrders: 0, deliveredCount: 0 });
  }, [filteredHistory]);

  const handleInputChange = (field: keyof ProfitInputs, value: string) => {
    setInputs(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setIsSubmitting(true);
    try {
      const data = {
        ...numericInputs,
        ...results,
        date: editingRecord ? editingRecord.date : new Date().toISOString().split('T')[0],
        updatedAt: serverTimestamp()
      };

      if (editingRecord) {
        await updateDoc(doc(db, 'dailyProfits', editingRecord.id), data);
        toast.success(isRtl ? 'تم تحديث البيانات بنجاح' : 'Data updated successfully');
      } else {
        await addDoc(collection(db, 'dailyProfits'), {
          ...data,
          createdAt: serverTimestamp()
        });
        toast.success(isRtl ? 'تم حفظ بيانات اليوم بنجاح' : 'Daily data saved successfully');
      }
      setIsModalOpen(false);
      setEditingRecord(null);
      resetInputs();
    } catch (error) {
      console.error("Error saving daily profit:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetInputs = () => {
    setInputs({
      totalOrders: '',
      deliveredCount: '',
      returnedCount: '',
      refusedCount: '',
      sellPrice: '200',
      buyPrice: '85',
      packagingCost: '0.55',
      confirmationCost: '10',
      shippingCost: '31',
      returnCost: '5',
      refusedCost: '15',
      adSpend: '',
      fixedMonthlyCost: '1030',
      extraExpenses: '',
      extraIncome: ''
    });
  };

  const openEditModal = (record: DailyProfitRecord) => {
    setEditingRecord(record);
    setInputs({
      totalOrders: record.totalOrders.toString(),
      deliveredCount: record.deliveredCount.toString(),
      returnedCount: record.returnedCount.toString(),
      refusedCount: (record.refusedCount || 0).toString(),
      sellPrice: record.sellPrice.toString(),
      buyPrice: record.buyPrice.toString(),
      packagingCost: record.packagingCost.toString(),
      confirmationCost: record.confirmationCost.toString(),
      shippingCost: record.shippingCost.toString(),
      returnCost: record.returnCost.toString(),
      refusedCost: (record.refusedCost || 0).toString(),
      adSpend: record.adSpend.toString(),
      fixedMonthlyCost: (record.fixedMonthlyCost || 0).toString(),
      extraExpenses: record.extraExpenses.toString(),
      extraIncome: record.extraIncome.toString()
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm(isRtl ? 'هل أنت متأكد من حذف هذا السجل؟' : 'Are you sure you want to delete this record?')) {
      try {
        await deleteDoc(doc(db, 'dailyProfits', id));
      } catch (error) {
        console.error("Error deleting record:", error);
      }
    }
  };

  return (
    <div className="p-6 lg:p-10 space-y-10 max-w-[1600px] mx-auto">
      {/* Header Section */}
      <div className={cn("flex flex-col lg:flex-row lg:items-end justify-between gap-8", isRtl ? "lg:flex-row-reverse" : "")}>
        <div className={cn("space-y-2", isRtl ? "text-right" : "text-left")}>
          <div className={cn("flex items-center gap-3 mb-2", isRtl ? "flex-row-reverse" : "")}>
            <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-blue-500/20">
              <TrendingUp className="w-6 h-6" />
            </div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              {isRtl ? 'تحليل الأرباح' : 'Profit Analytics'}
            </h1>
          </div>
          <p className="text-slate-500 dark:text-slate-400 font-medium max-w-md">
            {isRtl ? 'تتبع أداء عملك المالي بالتفصيل وحلل العوائد والمصاريف.' : 'Track your business financial performance, analyze returns, and expenses.'}
          </p>
        </div>

        <div className={cn("flex flex-col sm:flex-row items-stretch sm:items-center gap-4", isRtl ? "sm:flex-row-reverse" : "")}>
          <div className={cn("flex bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm", isRtl ? "flex-row-reverse" : "")}>
            {(['Today', 'This Week', 'This Month', 'All'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setTimeFilter(f)}
                className={cn(
                  "px-5 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest",
                  timeFilter === f 
                    ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-lg" 
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {f === 'Today' ? (isRtl ? 'اليوم' : 'Today') :
                 f === 'This Week' ? (isRtl ? 'الأسبوع' : 'Week') :
                 f === 'This Month' ? (isRtl ? 'الشهر' : 'Month') :
                 (isRtl ? 'الكل' : 'All')}
              </button>
            ))}
            <button
              onClick={() => setTimeFilter('Custom')}
              className={cn(
                "px-5 py-2 rounded-xl text-xs font-black transition-all uppercase tracking-widest flex items-center gap-2",
                timeFilter === 'Custom' 
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              <Calendar className="w-3.5 h-3.5" />
              {isRtl ? 'مخصص' : 'Custom'}
            </button>
          </div>

          <button 
            onClick={() => {
              setEditingRecord(null);
              resetInputs();
              setIsModalOpen(true);
            }}
            className="flex items-center justify-center gap-3 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/25 group"
          >
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
            {isRtl ? 'إضافة بيانات' : 'Add Daily Data'}
          </button>
        </div>
      </div>

      {timeFilter === 'Custom' && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn("flex flex-wrap items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}
        >
          <div className="space-y-1">
            <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1", isRtl ? "text-right" : "")}>{isRtl ? 'من' : 'From'}</label>
            <input 
              type="date" 
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="bg-white dark:bg-slate-900 border-2 border-transparent focus:border-blue-500 rounded-xl px-4 py-2 text-sm font-bold outline-none shadow-sm"
            />
          </div>
          <div className="space-y-1">
            <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block px-1", isRtl ? "text-right" : "")}>{isRtl ? 'إلى' : 'To'}</label>
            <input 
              type="date" 
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="bg-white dark:bg-slate-900 border-2 border-transparent focus:border-blue-500 rounded-xl px-4 py-2 text-sm font-bold outline-none shadow-sm"
            />
          </div>
        </motion.div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:shadow-xl transition-all">
          <div className={cn("flex flex-col gap-4", isRtl ? "items-end" : "items-start")}>
            <div className="p-4 bg-blue-500/10 rounded-2xl">
              <DollarSign className="w-8 h-8 text-blue-500" />
            </div>
            <div className={isRtl ? "text-right" : ""}>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{isRtl ? 'إجمالي الإيرادات' : 'Total Revenue'}</p>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{totals.revenue.toLocaleString()} <span className="text-sm font-bold opacity-50">MAD</span></h3>
            </div>
          </div>
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <DollarSign className="w-24 h-24" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:shadow-xl transition-all">
          <div className={cn("flex flex-col gap-4", isRtl ? "items-end" : "items-start")}>
            <div className="p-4 bg-emerald-500/10 rounded-2xl">
              <TrendingUp className="w-8 h-8 text-emerald-500" />
            </div>
            <div className={isRtl ? "text-right" : ""}>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{isRtl ? 'صافي الربح' : 'Net Profit'}</p>
              <h3 className={cn("text-3xl font-black tracking-tight", totals.netProfit >= 0 ? "text-emerald-500" : "text-rose-500")}>
                {totals.netProfit.toLocaleString()} <span className="text-sm font-bold opacity-50">MAD</span>
              </h3>
            </div>
          </div>
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <TrendingUp className="w-24 h-24" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:shadow-xl transition-all">
          <div className={cn("flex flex-col gap-4", isRtl ? "items-end" : "items-start")}>
            <div className="p-4 bg-rose-500/10 rounded-2xl">
              <AlertCircle className="w-8 h-8 text-rose-500" />
            </div>
            <div className={isRtl ? "text-right" : ""}>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{isRtl ? 'إجمالي الخسائر' : 'Total Losses'}</p>
              <h3 className="text-3xl font-black text-rose-500 tracking-tight">{totals.returnedLoss.toLocaleString()} <span className="text-sm font-bold opacity-50">MAD</span></h3>
            </div>
          </div>
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <AlertCircle className="w-24 h-24" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group hover:shadow-xl transition-all">
          <div className={cn("flex flex-col gap-4", isRtl ? "items-end" : "items-start")}>
            <div className="p-4 bg-amber-500/10 rounded-2xl">
              <Target className="w-8 h-8 text-amber-500" />
            </div>
            <div className={isRtl ? "text-right" : ""}>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{isRtl ? 'معدل التوصيل' : 'Delivery Rate'}</p>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {totals.totalOrders > 0 ? ((totals.deliveredCount / totals.totalOrders) * 100).toFixed(1) : 0}<span className="text-sm font-bold opacity-50">%</span>
              </h3>
            </div>
          </div>
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
            <Target className="w-24 h-24" />
          </div>
        </div>

        <div className="bg-slate-900 dark:bg-white p-8 rounded-[2rem] shadow-2xl relative overflow-hidden group text-white dark:text-slate-900">
          <div className={cn("flex flex-col gap-4", isRtl ? "items-end" : "items-start")}>
            <div className="p-4 bg-white/10 dark:bg-slate-900/10 rounded-2xl">
              <Calculator className="w-8 h-8" />
            </div>
            <div className={isRtl ? "text-right" : ""}>
              <p className="text-[10px] font-black opacity-60 uppercase tracking-[0.2em] mb-1">{isRtl ? 'صافي الراتب المتوقع' : 'Expected Salary'}</p>
              <h3 className="text-3xl font-black tracking-tight">
                {(totals.netProfit - (timeFilter === 'This Month' ? 1030 : 0)).toLocaleString()} <span className="text-sm font-bold opacity-50">MAD</span>
              </h3>
            </div>
          </div>
          {timeFilter === 'This Month' && (
            <div className="mt-4 pt-4 border-t border-white/10 dark:border-slate-900/10">
              <p className="text-[10px] font-bold opacity-60">{isRtl ? 'بعد خصم المصاريف الثابتة (1,030 MAD)' : 'After fixed expenses (1,030 MAD)'}</p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className={cn("p-8 border-b dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50", isRtl ? "flex-row-reverse" : "")}>
          <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
            <div className="w-10 h-10 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center justify-center">
              <History className="w-5 h-5 text-slate-500" />
            </div>
            <div className={isRtl ? "text-right" : ""}>
              <h3 className="font-black text-slate-900 dark:text-white">{isRtl ? 'سجل الأرباح اليومية' : 'Daily Profit History'}</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{isRtl ? 'عرض وتحرير السجلات السابقة' : 'View and edit past records'}</p>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={cn("bg-slate-50 dark:bg-slate-800/50 text-slate-400 font-black uppercase tracking-widest text-[10px]", isRtl ? "text-right" : "text-left")}>
                <th className="px-8 py-5">{isRtl ? 'التاريخ' : 'Date'}</th>
                <th className="px-8 py-5">{isRtl ? 'الطلبات' : 'Orders'}</th>
                <th className="px-8 py-5">{isRtl ? 'الإيرادات' : 'Revenue'}</th>
                <th className="px-8 py-5">{isRtl ? 'الإعلانات' : 'Ad Spend'}</th>
                <th className="px-8 py-5">{isRtl ? 'تكلفة المبيعة' : 'CPA'}</th>
                <th className="px-8 py-5">{isRtl ? 'صافي الربح' : 'Net Profit'}</th>
                <th className="px-8 py-5">{isRtl ? 'نسبة النجاح' : 'Success Rate'}</th>
                <th className="px-8 py-5"></th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-slate-800">
              {filteredHistory.map((record) => (
                <tr key={record.id} className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all">
                  <td className="px-8 py-5 font-bold text-slate-900 dark:text-white">{record.date}</td>
                  <td className="px-8 py-5">
                    <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                      <span className="font-black text-slate-900 dark:text-white">{record.deliveredCount}</span>
                      <span className="text-slate-400">/</span>
                      <span className="text-slate-500 font-medium">{record.totalOrders}</span>
                    </div>
                  </td>
                  <td className="px-8 py-5 font-black text-slate-900 dark:text-white">{record.revenue.toLocaleString()} <span className="text-[10px] opacity-40">MAD</span></td>
                  <td className="px-8 py-5 text-slate-600 dark:text-slate-400 font-bold">{record.adSpend.toLocaleString()} <span className="text-[10px] opacity-40">MAD</span></td>
                  <td className="px-8 py-5 text-slate-600 dark:text-slate-400 font-bold">{(record.adCostPerSale || 0).toFixed(2)} <span className="text-[10px] opacity-40">MAD</span></td>
                  <td className={cn("px-8 py-5 font-black", record.netProfit >= 0 ? "text-emerald-600" : "text-rose-600")}>
                    {record.netProfit.toLocaleString()} <span className="text-[10px] opacity-40">MAD</span>
                  </td>
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 w-16 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div 
                          className={cn("h-full rounded-full", record.successRate > 70 ? "bg-emerald-500" : record.successRate > 40 ? "bg-amber-500" : "bg-rose-500")}
                          style={{ width: `${record.successRate}%` }}
                        />
                      </div>
                      <span className="text-xs font-black text-slate-900 dark:text-white">
                        {record.successRate.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-8 py-5">
                    <div className={cn("flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity", isRtl ? "flex-row-reverse" : "")}>
                      <button 
                        onClick={() => openEditModal(record)}
                        className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-blue-600 hover:border-blue-200 rounded-xl transition-all shadow-sm"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(record.id)}
                        className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:border-rose-200 rounded-xl transition-all shadow-sm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-6xl bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800"
            >
              <div className={cn("p-8 border-b dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50", isRtl ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                  <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                    {editingRecord ? <Edit2 className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                  </div>
                  <div className={isRtl ? "text-right" : ""}>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                      {editingRecord ? (isRtl ? 'تعديل بيانات اليوم' : 'Edit Daily Data') : (isRtl ? 'إضافة بيانات اليوم' : 'Add Daily Data')}
                    </h3>
                    <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mt-1">
                      {editingRecord ? new Date(editingRecord.date).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US', { day: '2-digit', month: 'long', year: 'numeric' }) : (isRtl ? 'أدخل تفاصيل الأداء المالي أدناه' : 'Enter financial performance details below')}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)} 
                  className="p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all"
                  disabled={isSubmitting}
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <div className="p-8 overflow-y-auto max-h-[75vh] no-scrollbar bg-slate-50/50 dark:bg-slate-950/50">
                {/* Sync Section */}
                <div className={cn("mb-8 p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm", isRtl ? "flex-row-reverse" : "")}>
                  <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                    <div className="w-14 h-14 bg-blue-600/10 text-blue-600 rounded-2xl flex items-center justify-center">
                      <RefreshCw className={cn("w-7 h-7", isSyncing ? "animate-spin" : "")} />
                    </div>
                    <div className={isRtl ? "text-right" : ""}>
                      <p className="text-lg font-black text-slate-900 dark:text-white">{isRtl ? 'سحب البيانات من الطلبات' : 'Sync Data from Orders'}</p>
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{isRtl ? 'تحديث الأرقام تلقائياً من قاعدة البيانات' : 'Auto-update counts from database'}</p>
                    </div>
                  </div>
                  <div className={cn("flex items-center gap-3 w-full md:w-auto", isRtl ? "flex-row-reverse" : "")}>
                    <input 
                      type="date" 
                      value={syncDate}
                      onChange={(e) => setSyncDate(e.target.value)}
                      className="flex-1 md:w-44 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl px-5 py-3 text-sm font-bold outline-none transition-all"
                    />
                    <button 
                      onClick={handleSync}
                      disabled={isSyncing}
                      className="px-8 py-3 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 flex items-center gap-2"
                    >
                      {isSyncing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                      {isRtl ? 'تحديث' : 'Sync'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-8 space-y-8">
                    {/* Section: Counts */}
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                      <div className={cn("flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4", isRtl ? "flex-row-reverse" : "")}>
                        <Calculator className="w-5 h-5 text-blue-500" />
                        <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">{isRtl ? 'الكميات والطلبات' : 'Counts & Orders'}</h4>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                        <InputField label={isRtl ? 'إجمالي المرسلة' : 'Total Sent'} field="totalOrders" icon={Calculator} inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'عدد المسلَّمة' : 'Delivered Count'} field="deliveredCount" icon={TrendingUp} inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'عدد المرتجعة' : 'Returned Count'} field="returnedCount" icon={RefreshCw} inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'عدد المرفوضة' : 'Refused Count'} field="refusedCount" icon={XCircle} inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                      </div>
                    </div>

                    {/* Section: Pricing & Costs */}
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                      <div className={cn("flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4", isRtl ? "flex-row-reverse" : "")}>
                        <DollarSign className="w-5 h-5 text-emerald-500" />
                        <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">{isRtl ? 'الأسعار والتكاليف' : 'Pricing & Costs'}</h4>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                        <InputField label={isRtl ? 'سعر البيع' : 'Sell Price'} field="sellPrice" icon={DollarSign} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'تكلفة المنتج' : 'Product Cost'} field="buyPrice" icon={Package} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'تكلفة التغليف' : 'Packaging Cost'} field="packagingCost" icon={Package} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'تكلفة التأكيد' : 'Confirmation Cost'} field="confirmationCost" icon={Target} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'تكلفة التوصيل' : 'Shipping Cost'} field="shippingCost" icon={Truck} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'رسوم المرتجعة' : 'Return Fee'} field="returnCost" icon={RefreshCw} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'خسارة المرفوضة' : 'Refusal Loss'} field="refusedCost" icon={XCircle} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'مبلغ الإعلانات' : 'Ad Spend'} field="adSpend" icon={Target} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        <InputField label={isRtl ? 'المصاريف الثابتة' : 'Fixed Cost'} field="fixedMonthlyCost" icon={Minus} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                      </div>
                    </div>

                    {/* Section: Additional */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                        <div className={cn("flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4", isRtl ? "flex-row-reverse" : "")}>
                          <Plus className="w-5 h-5 text-amber-500" />
                          <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">{isRtl ? 'إضافات' : 'Additional'}</h4>
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                          <InputField label={isRtl ? 'مصاريف إضافية' : 'Extra Expenses'} field="extraExpenses" icon={Minus} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                          <InputField label={isRtl ? 'دخل إضافي' : 'Extra Income'} field="extraIncome" icon={Plus} prefix="MAD" inputs={inputs} handleInputChange={handleInputChange} isRtl={isRtl} />
                        </div>
                      </div>

                      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                        <div className={cn("flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4", isRtl ? "flex-row-reverse" : "")}>
                          <Calendar className="w-5 h-5 text-blue-500" />
                          <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">{isRtl ? 'خيارات الحساب' : 'Calculation Options'}</h4>
                        </div>
                        <div className="flex flex-col space-y-4">
                          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                            <div className={isRtl ? "text-right" : ""}>
                              <p className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-widest">{isRtl ? 'حساب شهري كامل' : 'Full Monthly Calculation'}</p>
                              <p className="text-[10px] font-bold text-slate-400">{isRtl ? 'تضمين المصاريف الثابتة' : 'Include fixed expenses'}</p>
                            </div>
                            <button 
                              onClick={() => setIsMonthlyMode(!isMonthlyMode)}
                              className={cn(
                                "w-12 h-6 rounded-full transition-all relative",
                                isMonthlyMode ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-700"
                              )}
                            >
                              <div className={cn(
                                "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                                isMonthlyMode ? (isRtl ? "left-1" : "right-1") : (isRtl ? "right-1" : "left-1")
                              )} />
                            </button>
                          </div>
                          {isMonthlyMode && (
                            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl text-[10px] text-blue-600 dark:text-blue-400 space-y-2 font-bold">
                              <div className="flex justify-between"><span>WiFi</span><span>250 MAD</span></div>
                              <div className="flex justify-between"><span>YouCan</span><span>300 MAD</span></div>
                              <div className="flex justify-between"><span>eGrow</span><span>400 MAD</span></div>
                              <div className="flex justify-between"><span>joc.ma</span><span>80 MAD</span></div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-4 space-y-6">
                    <div className={cn(
                      "p-8 rounded-[2.5rem] text-white shadow-2xl sticky top-0",
                      results.netProfit >= 0 ? "bg-emerald-600 shadow-emerald-500/20" : "bg-rose-600 shadow-rose-500/20"
                    )}>
                      <p className="text-[10px] font-black opacity-60 mb-2 uppercase tracking-[0.2em]">{isRtl ? 'صافي الربح النهائي' : 'Final Net Profit'}</p>
                      <h2 className="text-5xl font-black tracking-tighter">{results.netProfit.toLocaleString()} <span className="text-xl opacity-60">MAD</span></h2>
                      
                      <div className="mt-8 space-y-4 pt-8 border-t border-white/20">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold opacity-80 uppercase tracking-widest">{isRtl ? 'إجمالي الإيرادات' : 'Total Revenue'}</span>
                          <span className="font-black text-lg">+{results.revenue.toLocaleString()} MAD</span>
                        </div>
                        
                        <div className="space-y-3 pt-4">
                          <p className="font-black opacity-40 uppercase text-[10px] tracking-widest">{isRtl ? 'تفاصيل المصاريف' : 'Expenses Breakdown'}</p>
                          <div className="flex justify-between text-xs">
                            <span className="opacity-80">{isRtl ? 'تكلفة الإعلان/طلبية' : 'Ad Cost/Order'}</span>
                            <span className="font-black">{results.breakdown.adCostPerOrder.toFixed(2)} MAD</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="opacity-80">{isRtl ? 'التكلفة لكل مسلَّمة' : 'Cost/Delivered'}</span>
                            <span className="font-black">{results.breakdown.fullCostPerDelivered.toFixed(2)} MAD</span>
                          </div>
                          <div className="flex justify-between text-xs pt-2 border-t border-white/10">
                            <span className="opacity-80">{isRtl ? 'إجمالي التكاليف' : 'Total Costs'}</span>
                            <span className="font-black">-{results.breakdown.adsCost + results.breakdown.productCost + results.breakdown.deliveryCost + results.breakdown.confirmationCost + results.breakdown.packagingCost} MAD</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="opacity-80">{isRtl ? 'رسوم المرتجعة' : 'Return Fees'}</span>
                            <span className="font-black">-{results.breakdown.returnCost.toLocaleString()} MAD</span>
                          </div>
                          <div className="flex justify-between text-xs">
                            <span className="opacity-80">{isRtl ? 'خسارة المرفوضة' : 'Refusal Loss'}</span>
                            <span className="font-black">-{results.breakdown.refusedCost.toLocaleString()} MAD</span>
                          </div>
                        </div>

                        <div className="flex justify-between pt-6 border-t border-white/20">
                          <span className="text-xs font-bold opacity-80 uppercase tracking-widest">{isRtl ? 'معدل التسليم (DR)' : 'Delivery Rate (DR)'}</span>
                          <span className="font-black text-lg">{results.successRate.toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between pt-2">
                          <span className="text-xs font-bold opacity-80 uppercase tracking-widest">{isRtl ? 'تكلفة الإعلان/مبيعة' : 'Ad Cost/Sale'}</span>
                          <span className="font-black text-lg">{results.adCostPerSale.toFixed(2)} MAD</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <button 
                        onClick={handleSave}
                        disabled={isSubmitting}
                        className="w-full flex items-center justify-center gap-3 px-8 py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-3xl font-black hover:opacity-90 transition-all shadow-2xl disabled:opacity-50"
                      >
                        {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Save className="w-6 h-6" />}
                        {editingRecord ? (isRtl ? 'تحديث البيانات' : 'Update Data') : (isRtl ? 'حفظ البيانات' : 'Save Data')}
                      </button>
                      {editingRecord && (
                        <button 
                          onClick={() => {
                            handleDelete(editingRecord.id);
                            setIsModalOpen(false);
                          }}
                          className="w-full py-4 text-rose-600 font-black rounded-2xl hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all flex items-center justify-center gap-2 uppercase text-xs tracking-widest"
                        >
                          <Trash2 className="w-4 h-4" />
                          {isRtl ? 'حذف السجل' : 'Delete Record'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
