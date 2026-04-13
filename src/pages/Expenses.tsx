import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Wallet, 
  Plus, 
  TrendingDown, 
  TrendingUp, 
  DollarSign, 
  Search, 
  Calendar, 
  Tag, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  XCircle,
  Filter,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useOffline } from '../hooks/useOffline';
import { formatCurrency } from '../utils/format';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Expense } from '../types';

const Expenses: React.FC = () => {
  const { expenses, settings, addExpense, updateExpense, deleteExpense } = useOffline();
  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  const [formData, setFormData] = useState<Partial<Expense>>({
    category: '',
    amount: 0,
    description: '',
    date: new Date().toISOString().split('T')[0],
    type: 'expense'
  });

  React.useEffect(() => {
    if (editingExpense) {
      setFormData(editingExpense);
    } else {
      setFormData({
        category: '',
        amount: 0,
        description: '',
        date: new Date().toISOString().split('T')[0],
        type: activeTab
      });
    }
  }, [editingExpense, activeTab]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const expenseData = {
      ...formData,
      id: editingExpense?.id || crypto.randomUUID(),
      createdAt: editingExpense?.createdAt || new Date().toISOString()
    } as Expense;

    if (editingExpense) {
      await updateExpense(editingExpense.id, expenseData);
    } else {
      await addExpense(expenseData);
    }
    setIsModalOpen(false);
    setEditingExpense(null);
  }, [formData, editingExpense, updateExpense, addExpense]);

  const filteredExpenses = useMemo(() => expenses.filter(exp => 
    exp.type === activeTab &&
    (exp.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
     exp.description.toLowerCase().includes(searchTerm.toLowerCase()))
  ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()), [expenses, activeTab, searchTerm]);

  const stats = useMemo(() => {
    const totalThisMonth = expenses
      .filter(exp => {
        const expDate = new Date(exp.date);
        const now = new Date();
        return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
      });

    const totalExpenses = totalThisMonth
      .filter(exp => exp.type === 'expense')
      .reduce((sum, exp) => sum + exp.amount, 0);

    const totalIncome = totalThisMonth
      .filter(exp => exp.type === 'income')
      .reduce((sum, exp) => sum + exp.amount, 0);

    const netBalance = totalIncome - totalExpenses;

    return { totalExpenses, totalIncome, netBalance };
  }, [expenses]);

  const { totalExpenses, totalIncome, netBalance } = stats;

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-rose-500 to-pink-600 p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <Wallet className="w-8 h-8 text-rose-500" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'المصاريف والدخل' : 'Expenses & Income'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-rose-500" />
              {isRtl ? 'إدارة التدفقات النقدية والمصاريف التشغيلية' : 'Manage cash flows and operational expenses'}
            </p>
          </div>
        </div>
        <button 
          onClick={() => { setEditingExpense(null); setIsModalOpen(true); }}
          className="btn-primary py-4 px-8 text-sm shadow-vibrant"
        >
          <Plus className="w-5 h-5" />
          <span>{isRtl ? (activeTab === 'expense' ? 'إضافة مصروف' : 'إضافة دخل') : (activeTab === 'expense' ? 'Add Expense' : 'Add Income')}</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          whileHover={{ y: -5 }}
          className="app-card border-none shadow-soft group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-rose-50 dark:bg-rose-900/20 rounded-2xl flex items-center justify-center text-rose-500 group-hover:scale-110 transition-transform">
              <TrendingDown className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'إجمالي المصاريف' : 'Total Expenses'}</span>
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">{formatCurrency(totalExpenses)}</p>
          <div className="flex items-center gap-2 mt-2 text-rose-500 font-bold text-xs">
            <ArrowDownRight className="w-4 h-4" />
            <span>{isRtl ? 'هذا الشهر' : 'This Month'}</span>
          </div>
        </motion.div>

        <motion.div 
          whileHover={{ y: -5 }}
          className="app-card border-none shadow-soft group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'إجمالي الدخل' : 'Total Income'}</span>
          </div>
          <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">{formatCurrency(totalIncome)}</p>
          <div className="flex items-center gap-2 mt-2 text-emerald-500 font-bold text-xs">
            <ArrowUpRight className="w-4 h-4" />
            <span>{isRtl ? 'هذا الشهر' : 'This Month'}</span>
          </div>
        </motion.div>

        <motion.div 
          whileHover={{ y: -5 }}
          className="app-card border-none shadow-soft group"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
              <DollarSign className="w-6 h-6" />
            </div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الصافي' : 'Net Balance'}</span>
          </div>
          <p className={cn(
            "text-3xl font-black tracking-tighter",
            netBalance >= 0 ? "text-emerald-600" : "text-rose-600"
          )}>
            {formatCurrency(netBalance)}
          </p>
          <div className="flex items-center gap-2 mt-2 text-blue-500 font-bold text-xs">
            <Calendar className="w-4 h-4" />
            <span>{isRtl ? 'هذا الشهر' : 'This Month'}</span>
          </div>
        </motion.div>
      </div>

      {/* Tabs & Search */}
      <div className="app-card border-none shadow-soft p-0 overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center">
          <div className="flex border-b lg:border-b-0 lg:border-r border-slate-100 dark:border-slate-800">
            <button 
              onClick={() => setActiveTab('expense')}
              className={cn(
                "px-8 py-6 text-sm font-black transition-all flex items-center gap-3",
                activeTab === 'expense' ? "text-rose-500 bg-rose-50/50 dark:bg-rose-900/10 border-b-2 lg:border-b-0 lg:border-r-2 border-rose-500" : "text-slate-400 hover:text-slate-600"
              )}
            >
              <TrendingDown className="w-4 h-4" />
              {isRtl ? 'المصاريف' : 'Expenses'}
            </button>
            <button 
              onClick={() => setActiveTab('income')}
              className={cn(
                "px-8 py-6 text-sm font-black transition-all flex items-center gap-3",
                activeTab === 'income' ? "text-emerald-500 bg-emerald-50/50 dark:bg-emerald-900/10 border-b-2 lg:border-b-0 lg:border-r-2 border-emerald-500" : "text-slate-400 hover:text-slate-600"
              )}
            >
              <TrendingUp className="w-4 h-4" />
              {isRtl ? 'الدخل الإضافي' : 'Extra Income'}
            </button>
          </div>
          <div className="flex-1 p-4 lg:p-0 lg:px-6">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors" />
              <input 
                type="text" 
                placeholder={isRtl ? 'بحث بالفئة أو الوصف...' : 'Search by category or description...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-4 bg-transparent border-none text-sm font-bold focus:ring-0 outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredExpenses.map((expense) => (
          <motion.div 
            key={expense.id}
            layout
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="app-card border-none shadow-soft group hover:shadow-vibrant transition-all p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className={cn(
                  "w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm",
                  expense.type === 'expense' ? "bg-rose-50 text-rose-500 dark:bg-rose-900/20" : "bg-emerald-50 text-emerald-500 dark:bg-emerald-900/20"
                )}>
                  {expense.type === 'expense' ? <TrendingDown className="w-6 h-6" /> : <TrendingUp className="w-6 h-6" />}
                </div>
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-[10px] font-black text-primary uppercase tracking-widest bg-primary/5 px-2 py-1 rounded-lg border border-primary/10">
                      {expense.category}
                    </span>
                    <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {format(new Date(expense.date), 'PPP', { locale: isRtl ? ar : undefined })}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">{expense.description}</h3>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-8">
                <p className={cn(
                  "text-2xl font-black tracking-tighter",
                  expense.type === 'expense' ? "text-rose-600" : "text-emerald-600"
                )}>
                  {expense.type === 'expense' ? '-' : '+'}{formatCurrency(expense.amount)}
                </p>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => { setEditingExpense(expense); setIsModalOpen(true); }}
                    className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-primary hover:bg-primary/10 transition-all"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={() => deleteExpense(expense.id)}
                    className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        ))}

        {filteredExpenses.length === 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-16 text-center shadow-soft">
            <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-3xl flex items-center justify-center text-slate-300 mx-auto mb-6">
              <Wallet className="w-10 h-10" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
              {isRtl ? 'لا توجد سجلات' : 'No Records Found'}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 font-bold max-w-xs mx-auto">
              {isRtl ? 'ابدأ بإضافة المصاريف أو الدخل الإضافي لتتبع ميزانيتك.' : 'Start adding expenses or extra income to track your budget.'}
            </p>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-xl h-full md:h-auto md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[2.5rem] shadow-2xl border-none md:border md:border-slate-100 md:dark:border-slate-800"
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
                    {editingExpense ? (isRtl ? 'تعديل السجل' : 'Edit Record') : (isRtl ? (activeTab === 'expense' ? 'إضافة مصروف' : 'إضافة دخل') : (activeTab === 'expense' ? 'Add Expense' : 'Add Income'))}
                  </h2>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="hidden md:block p-3 hover:bg-white dark:hover:bg-slate-800 rounded-2xl transition-all shadow-sm"
                >
                  <XCircle className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الفئة' : 'Category'}</label>
                    <select 
                      required
                      value={formData.category}
                      onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                      className="input-field py-3 rounded-xl appearance-none font-bold"
                    >
                      <option value="">{isRtl ? 'اختر الفئة' : 'Select Category'}</option>
                      {activeTab === 'expense' ? (
                        <>
                          <option value="Ads">{isRtl ? 'إعلانات' : 'Ads'}</option>
                          <option value="Shipping">{isRtl ? 'شحن' : 'Shipping'}</option>
                          <option value="Packaging">{isRtl ? 'تغليف' : 'Packaging'}</option>
                          <option value="Rent">{isRtl ? 'إيجار' : 'Rent'}</option>
                          <option value="Salaries">{isRtl ? 'رواتب' : 'Salaries'}</option>
                          <option value="Other">{isRtl ? 'أخرى' : 'Other'}</option>
                        </>
                      ) : (
                        <>
                          <option value="Sales">{isRtl ? 'مبيعات' : 'Sales'}</option>
                          <option value="Refund">{isRtl ? 'استرداد' : 'Refund'}</option>
                          <option value="Bonus">{isRtl ? 'مكافأة' : 'Bonus'}</option>
                          <option value="Other">{isRtl ? 'أخرى' : 'Other'}</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'المبلغ' : 'Amount'}</label>
                    <div className="relative">
                      <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="number" 
                        required
                        step="0.01"
                        value={formData.amount}
                        onChange={(e) => setFormData(prev => ({ ...prev, amount: parseFloat(e.target.value) }))}
                        className="input-field pl-11 py-3 rounded-xl font-bold"
                      />
                    </div>
                  </div>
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
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الوصف' : 'Description'}</label>
                    <textarea 
                      required
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      className="input-field py-3 rounded-xl h-24 font-bold"
                      placeholder={isRtl ? 'أدخل تفاصيل إضافية...' : 'Enter additional details...'}
                    />
                  </div>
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
                    className={cn(
                      "btn-primary py-4 px-12 text-sm shadow-vibrant",
                      activeTab === 'expense' ? "bg-rose-500 hover:bg-rose-600 shadow-rose-500/20" : "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20"
                    )}
                  >
                    {editingExpense ? (isRtl ? 'حفظ التغييرات' : 'Save Changes') : (isRtl ? 'إضافة السجل' : 'Add Record')}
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

export default Expenses;
