import { useState, useEffect } from 'react';
import { 
  Wallet, 
  Plus, 
  Search, 
  Calendar, 
  User, 
  CheckCircle2, 
  Clock,
  MoreVertical,
  XCircle,
  Edit2,
  Trash2,
  Loader2
} from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { toast } from 'sonner';
import { db, auth } from '../firebase';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface Debt {
  id: string;
  name: string;
  amount: number;
  amountPaid: number;
  remaining: number;
  status: 'pending' | 'partially_paid' | 'paid';
  date: string;
  notes?: string;
}

export default function Debts({ language }: { language: 'ar' | 'en' }) {
  const isRtl = language === 'ar';
  const [debts, setDebts] = useState<Debt[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'debts'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const debtsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Debt));
      setDebts(debtsData);
    });
    return () => unsubscribe();
  }, [auth.currentUser]);

  const filteredDebts = debts.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.notes?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: debts.reduce((acc, d) => acc + d.amount, 0),
    paid: debts.reduce((acc, d) => acc + d.amountPaid, 0),
    remaining: debts.reduce((acc, d) => acc + d.remaining, 0)
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const amount = parseFloat(formData.get('amount') as string);
    const amountPaid = parseFloat(formData.get('amountPaid') as string) || 0;

    const debtData = {
      name: formData.get('name') as string,
      amount,
      amountPaid,
      remaining: amount - amountPaid,
      status: amountPaid === 0 ? 'pending' : (amountPaid >= amount ? 'paid' : 'partially_paid'),
      date: formData.get('date') as string || new Date().toISOString().split('T')[0],
      notes: formData.get('notes') as string,
      updatedAt: serverTimestamp()
    };

    try {
      if (editingDebt) {
        await updateDoc(doc(db, 'debts', editingDebt.id), debtData);
        toast.success(isRtl ? 'تم تحديث الدين بنجاح' : 'Debt updated successfully');
      } else {
        await addDoc(collection(db, 'debts'), {
          ...debtData,
          createdAt: serverTimestamp()
        });
        toast.success(isRtl ? 'تم إضافة الدين بنجاح' : 'Debt added successfully');
      }
      setIsModalOpen(false);
      setEditingDebt(null);
    } catch (error) {
      console.error("Error saving debt:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء حفظ الدين' : 'Error saving debt');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm(isRtl ? 'هل أنت متأكد من حذف هذا الدين؟' : 'Are you sure you want to delete this debt?')) {
      try {
        await deleteDoc(doc(db, 'debts', id));
        toast.success(isRtl ? 'تم حذف الدين بنجاح' : 'Debt deleted successfully');
      } catch (error) {
        console.error("Error deleting debt:", error);
        toast.error(isRtl ? 'حدث خطأ أثناء حذف الدين' : 'Error deleting debt');
      }
    }
  };

  return (
    <div className="p-4 lg:p-8 space-y-6 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-4", isRtl ? "md:flex-row-reverse" : "")}>
        <div className={isRtl ? "text-right" : "text-left"}>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2 justify-end">
            {isRtl ? 'إدارة الديون 💸' : 'Debt Management 💸'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            {isRtl ? 'تتبع الديون المستحقة والمدفوعات بشكل احترافي.' : 'Track outstanding debts and payments professionally.'}
          </p>
        </div>
        <button 
          onClick={() => {
            setEditingDebt(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
        >
          <Plus className="w-5 h-5" />
          {isRtl ? 'إضافة دين جديد' : 'Add New Debt'}
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-sm font-bold text-slate-500 mb-1">{isRtl ? 'إجمالي الديون' : 'Total Debts'}</p>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white">{stats.total} MAD</h3>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-sm font-bold text-emerald-500 mb-1">{isRtl ? 'المبلغ المدفوع' : 'Total Paid'}</p>
          <h3 className="text-2xl font-black text-emerald-600">{stats.paid} MAD</h3>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-sm font-bold text-rose-500 mb-1">{isRtl ? 'المبلغ المتبقي' : 'Total Remaining'}</p>
          <h3 className="text-2xl font-black text-rose-600">{stats.remaining} MAD</h3>
        </motion.div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b dark:border-slate-800">
          <div className="relative max-w-md">
            <Search className={cn("absolute inset-y-0 flex items-center px-3 pointer-events-none text-slate-400 w-4 h-4", isRtl ? "right-0" : "left-0")} />
            <input 
              type="text" 
              placeholder={isRtl ? 'بحث بالاسم أو الملاحظات...' : 'Search by name or notes...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={cn(
                "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2 text-sm focus:ring-2 focus:ring-blue-500 transition-all",
                isRtl ? "pr-10 text-right" : "pl-10"
              )}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={cn("bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 font-medium", isRtl ? "text-right" : "text-left")}>
                <th className="px-6 py-4">{isRtl ? 'الاسم' : 'Name'}</th>
                <th className="px-6 py-4">{isRtl ? 'المبلغ الإجمالي' : 'Total Amount'}</th>
                <th className="px-6 py-4">{isRtl ? 'المدفوع' : 'Paid'}</th>
                <th className="px-6 py-4">{isRtl ? 'المتبقي' : 'Remaining'}</th>
                <th className="px-6 py-4">{isRtl ? 'الحالة' : 'Status'}</th>
                <th className="px-6 py-4">{isRtl ? 'التاريخ' : 'Date'}</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-slate-800">
              {filteredDebts.map((debt) => (
                <tr key={debt.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all">
                  <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{debt.name}</td>
                  <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">{debt.amount} MAD</td>
                  <td className="px-6 py-4 text-emerald-600 font-bold">{debt.amountPaid} MAD</td>
                  <td className="px-6 py-4 text-rose-600 font-bold">{debt.remaining} MAD</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2 py-1 rounded-full text-xs font-bold",
                      debt.status === 'paid' ? "bg-emerald-100 text-emerald-700" : 
                      debt.status === 'partially_paid' ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700"
                    )}>
                      {debt.status === 'paid' ? (isRtl ? 'مدفوع' : 'Paid') : 
                       debt.status === 'partially_paid' ? (isRtl ? 'مدفوع جزئياً' : 'Partially Paid') : (isRtl ? 'معلق' : 'Pending')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500">{debt.date}</td>
                  <td className="px-6 py-4">
                    <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                      <button 
                        onClick={() => {
                          setEditingDebt(debt);
                          setIsModalOpen(true);
                        }}
                        className="p-2 text-slate-400 hover:text-blue-600 transition-all"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDelete(debt.id)}
                        className="p-2 text-slate-400 hover:text-rose-600 transition-all"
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => !isSubmitting && setIsModalOpen(false)} className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border dark:border-slate-800">
              <div className={cn("p-6 border-b dark:border-slate-800 flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {editingDebt ? (isRtl ? 'تعديل الدين' : 'Edit Debt') : (isRtl ? 'إضافة دين جديد' : 'Add New Debt')}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600"><XCircle className="w-6 h-6" /></button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>{isRtl ? 'الاسم' : 'Name'}</label>
                  <input name="name" defaultValue={editingDebt?.name} required className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>{isRtl ? 'المبلغ الإجمالي' : 'Total Amount'}</label>
                    <input name="amount" type="number" step="0.01" defaultValue={editingDebt?.amount} required className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")} />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>{isRtl ? 'المبلغ المدفوع' : 'Amount Paid'}</label>
                    <input name="amountPaid" type="number" step="0.01" defaultValue={editingDebt?.amountPaid || "0"} className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>{isRtl ? 'التاريخ' : 'Date'}</label>
                  <input name="date" type="date" defaultValue={editingDebt?.date || new Date().toISOString().split('T')[0]} className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")} />
                </div>
                <div className="space-y-2">
                  <label className={cn("text-sm font-medium text-slate-700 dark:text-slate-300 block", isRtl ? "text-right" : "")}>{isRtl ? 'ملاحظات' : 'Notes'}</label>
                  <textarea name="notes" defaultValue={editingDebt?.notes} className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px]", isRtl ? "text-right" : "")} />
                </div>
                <div className="pt-4">
                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2"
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
