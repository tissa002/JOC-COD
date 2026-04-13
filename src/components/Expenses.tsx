import { useState, useEffect, useMemo } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Calendar, 
  Tag, 
  DollarSign, 
  MoreVertical,
  XCircle,
  ArrowUpCircle,
  ArrowDownCircle,
  Edit2,
  Trash2,
  Loader2
} from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

interface Transaction {
  id: string;
  type: 'expense' | 'income';
  title: string;
  category: string;
  amount: number;
  date: string;
  notes?: string;
}

export default function Expenses({ language }: { language: 'ar' | 'en' }) {
  const isRtl = language === 'ar';
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'expenses'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Transaction));
      setTransactions(data);
    });
    return () => unsubscribe();
  }, [auth.currentUser]);

  const stats = useMemo(() => {
    const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    return { income, expenses, balance: income - expenses };
  }, [transactions]);

  const filteredTransactions = transactions.filter(t => 
    t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    t.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const amount = parseFloat(formData.get('amount') as string);
    if (isNaN(amount)) {
      toast.error(isRtl ? 'يرجى إدخال مبلغ صحيح' : 'Please enter a valid amount');
      setIsSubmitting(false);
      return;
    }

    const data = {
      type,
      title: formData.get('title') as string,
      category: formData.get('category') as string,
      amount,
      date: formData.get('date') as string || new Date().toISOString().split('T')[0],
      notes: formData.get('notes') as string,
      updatedAt: serverTimestamp()
    };

    try {
      if (editingTransaction) {
        await updateDoc(doc(db, 'expenses', editingTransaction.id), data);
        toast.success(isRtl ? 'تم تحديث السجل بنجاح' : 'Record updated successfully');
      } else {
        await addDoc(collection(db, 'expenses'), {
          ...data,
          createdAt: serverTimestamp()
        });
        toast.success(isRtl ? 'تم إضافة السجل بنجاح' : 'Record added successfully');
      }
      setIsModalOpen(false);
      setEditingTransaction(null);
    } catch (error) {
      console.error("Error saving transaction:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء الحفظ' : 'Error saving record');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm(isRtl ? 'هل أنت متأكد من حذف هذا السجل؟' : 'Are you sure you want to delete this record?')) {
      try {
        await deleteDoc(doc(db, 'expenses', id));
        toast.success(isRtl ? 'تم حذف السجل بنجاح' : 'Record deleted successfully');
      } catch (error) {
        console.error("Error deleting transaction:", error);
        toast.error(isRtl ? 'حدث خطأ أثناء الحذف' : 'Error deleting record');
      }
    }
  };

  const openEditModal = (t: Transaction) => {
    setEditingTransaction(t);
    setType(t.type);
    setIsModalOpen(true);
  };

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-4", isRtl ? "md:flex-row-reverse" : "")}>
        <div className={isRtl ? "text-right" : "text-left"}>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            {isRtl ? 'المصاريف والمداخيل' : 'Expenses & Income'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            {isRtl ? 'تتبع التدفقات النقدية والمصاريف التشغيلية.' : 'Track cash flows and operational expenses.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => { setType('expense'); setEditingTransaction(null); setIsModalOpen(true); }}
            className="flex items-center gap-2 px-6 py-3 bg-rose-600 text-white rounded-xl font-semibold hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20"
          >
            <ArrowDownCircle className="w-5 h-5" />
            {isRtl ? 'إضافة مصروف' : 'Add Expense'}
          </button>
          <button 
            onClick={() => { setType('income'); setEditingTransaction(null); setIsModalOpen(true); }}
            className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20"
          >
            <ArrowUpCircle className="w-5 h-5" />
            {isRtl ? 'إضافة دخل' : 'Add Income'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"
        >
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 rounded-xl">
              <ArrowUpCircle className="w-6 h-6" />
            </div>
            <div className={isRtl ? "text-right" : "text-left"}>
              <p className="text-sm text-slate-500">{isRtl ? 'إجمالي المداخيل' : 'Total Income'}</p>
              <h3 className="text-2xl font-black text-emerald-600">{stats.income.toLocaleString()} MAD</h3>
            </div>
          </div>
        </motion.div>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"
        >
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-600 rounded-xl">
              <ArrowDownCircle className="w-6 h-6" />
            </div>
            <div className={isRtl ? "text-right" : "text-left"}>
              <p className="text-sm text-slate-500">{isRtl ? 'إجمالي المصاريف' : 'Total Expenses'}</p>
              <h3 className="text-2xl font-black text-rose-600">{stats.expenses.toLocaleString()} MAD</h3>
            </div>
          </div>
        </motion.div>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm"
        >
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className={cn("p-3 rounded-xl", stats.balance >= 0 ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600" : "bg-amber-50 dark:bg-amber-900/20 text-amber-600")}>
              <DollarSign className="w-6 h-6" />
            </div>
            <div className={isRtl ? "text-right" : "text-left"}>
              <p className="text-sm text-slate-500">{isRtl ? 'صافي الرصيد' : 'Net Balance'}</p>
              <h3 className={cn("text-2xl font-black", stats.balance >= 0 ? "text-blue-600" : "text-amber-600")}>
                {stats.balance.toLocaleString()} MAD
              </h3>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className={cn("p-4 border-b dark:border-slate-800 flex items-center bg-slate-50/50 dark:bg-slate-800/50", isRtl ? "flex-row-reverse" : "")}>
          <div className="relative flex-1 max-w-md">
            <Search className={cn("absolute inset-y-0 flex items-center px-3 pointer-events-none text-slate-400 w-4 h-4", isRtl ? "right-0" : "left-0")} />
            <input 
              type="text" 
              placeholder={isRtl ? 'البحث في السجلات...' : 'Search records...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={cn(
                "w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-2 text-sm focus:ring-2 focus:ring-blue-500 transition-all",
                isRtl ? "pr-10 text-right" : "pl-10"
              )}
            />
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={cn("bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-medium", isRtl ? "text-right" : "text-left")}>
                <th className="px-6 py-4">{isRtl ? 'العنوان' : 'Title'}</th>
                <th className="px-6 py-4">{isRtl ? 'الفئة' : 'Category'}</th>
                <th className="px-6 py-4">{isRtl ? 'المبلغ' : 'Amount'}</th>
                <th className="px-6 py-4">{isRtl ? 'التاريخ' : 'Date'}</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-slate-800">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                    {isRtl ? 'لا توجد سجلات حالياً' : 'No records found'}
                  </td>
                </tr>
              ) : filteredTransactions.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all group">
                  <td className="px-6 py-4">
                    <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                      <div className={cn(
                        "p-2 rounded-lg transition-transform group-hover:scale-110",
                        t.type === 'income' ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"
                      )}>
                        {t.type === 'income' ? <ArrowUpCircle className="w-4 h-4" /> : <ArrowDownCircle className="w-4 h-4" />}
                      </div>
                      <div className={cn("flex flex-col", isRtl ? "items-end" : "items-start")}>
                        <span className="font-semibold text-slate-900 dark:text-white">{t.title}</span>
                        {t.notes && <span className="text-xs text-slate-500">{t.notes}</span>}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2 py-1 bg-slate-100 dark:bg-slate-800 rounded text-xs text-slate-600 dark:text-slate-400 font-bold">
                      {t.category}
                    </span>
                  </td>
                  <td className={cn("px-6 py-4 font-black", t.type === 'income' ? "text-emerald-600" : "text-rose-600")}>
                    {t.type === 'income' ? '+' : '-'}{t.amount.toLocaleString()} MAD
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    <div className={cn("flex items-center gap-1 font-medium", isRtl ? "flex-row-reverse" : "")}>
                      <Calendar className="w-3 h-3" />
                      {t.date}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className={cn("flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity", isRtl ? "flex-row-reverse" : "")}>
                      <button 
                        onClick={() => openEditModal(t)}
                        className="p-2 text-slate-400 hover:text-blue-600 transition-all rounded-lg hover:bg-blue-50"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(t.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 transition-all rounded-lg hover:bg-rose-50"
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

        {/* Mobile Card View */}
        <div className="md:hidden p-4 space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-12 text-slate-500">
                {isRtl ? 'لا توجد سجلات حالياً' : 'No records found'}
              </div>
            ) : filteredTransactions.map((t, idx) => (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: idx * 0.05 }}
                className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                    <div className={cn(
                      "p-2 rounded-xl",
                      t.type === 'income' ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"
                    )}>
                      {t.type === 'income' ? <ArrowUpCircle className="w-5 h-5" /> : <ArrowDownCircle className="w-5 h-5" />}
                    </div>
                    <div className={isRtl ? "text-right" : ""}>
                      <h4 className="font-black text-slate-900 dark:text-white text-sm">{t.title}</h4>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t.category}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button 
                      onClick={() => openEditModal(t)}
                      className="p-2 text-slate-400 hover:text-blue-600 transition-all"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => handleDelete(t.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className={cn("flex items-center justify-between pt-3 border-t dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                  <div className={isRtl ? "text-right" : ""}>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'المبلغ' : 'Amount'}</p>
                    <p className={cn("text-lg font-black", t.type === 'income' ? "text-emerald-600" : "text-rose-600")}>
                      {t.type === 'income' ? '+' : '-'}{t.amount.toLocaleString()} MAD
                    </p>
                  </div>
                  <div className={cn("flex items-center gap-1.5 text-[10px] font-bold text-slate-400", isRtl ? "flex-row-reverse" : "")}>
                    <Calendar className="w-3 h-3" />
                    {t.date}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !isSubmitting && setIsModalOpen(false)} className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border dark:border-slate-800">
              <div className={cn("p-6 border-b dark:border-slate-800 flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {editingTransaction ? (isRtl ? 'تعديل السجل' : 'Edit Record') : (type === 'income' ? (isRtl ? 'إضافة دخل' : 'Add Income') : (isRtl ? 'إضافة مصروف' : 'Add Expense'))}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600" disabled={isSubmitting}><XCircle className="w-6 h-6" /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>{isRtl ? 'العنوان' : 'Title'}</label>
                  <input name="title" defaultValue={editingTransaction?.title} required className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>{isRtl ? 'الفئة' : 'Category'}</label>
                    <input name="category" defaultValue={editingTransaction?.category} required className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")} />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>{isRtl ? 'المبلغ' : 'Amount'}</label>
                    <input name="amount" type="number" step="0.01" defaultValue={editingTransaction?.amount} required className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>{isRtl ? 'التاريخ' : 'Date'}</label>
                  <input name="date" type="date" defaultValue={editingTransaction?.date || new Date().toISOString().split('T')[0]} className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")} />
                </div>
                <div className="pt-4">
                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className={cn(
                      "w-full py-3 text-white font-bold rounded-xl transition-all shadow-lg flex items-center justify-center gap-2",
                      type === 'income' ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20" : "bg-rose-600 hover:bg-rose-700 shadow-rose-500/20"
                    )}
                  >
                    {isSubmitting && <Loader2 className="w-5 h-5 animate-spin" />}
                    {isRtl ? 'حفظ' : 'Save'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
