import React, { useState, useMemo, useCallback } from 'react';
import { 
  Plus, 
  Search, 
  DollarSign, 
  User, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Trash2,
  Edit2,
  XCircle,
  Phone,
  MessageCircle,
  ArrowUpRight,
  ArrowDownLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useOffline } from '../hooks/useOffline';
import { cn } from '../lib/utils';
import { formatCurrency } from '../utils/format';
import { Debt } from '../types';

const Debts: React.FC = () => {
  const { debts, settings, addDebt, updateDebt, deleteDebt } = useOffline();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<Debt>>({
    customerName: '',
    phone: '',
    amount: 0,
    paidAmount: 0,
    type: 'to_me',
    status: 'Pending',
    dueDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  React.useEffect(() => {
    if (editingDebt) {
      setFormData(editingDebt);
    } else {
      setFormData({
        customerName: '',
        phone: '',
        amount: 0,
        paidAmount: 0,
        type: 'to_me',
        status: 'Pending',
        dueDate: new Date().toISOString().split('T')[0],
        notes: ''
      });
    }
  }, [editingDebt]);

  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  const filteredDebts = useMemo(() => debts.filter(debt => {
    const name = debt.customerName || '';
    const phone = debt.phone || '';
    return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           phone.includes(searchTerm);
  }), [debts, searchTerm]);

  const stats = useMemo(() => {
    const totalToMe = debts.filter(d => d.type === 'to_me' && d.status !== 'Paid').reduce((sum, d) => sum + (d.amount - (d.paidAmount || 0)), 0);
    const totalIMowe = debts.filter(d => d.type === 'i_owe' && d.status !== 'Paid').reduce((sum, d) => sum + (d.amount - (d.paidAmount || 0)), 0);
    return { totalToMe, totalIMowe };
  }, [debts]);

  const { totalToMe, totalIMowe } = stats;

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const debtData = {
        ...formData,
        id: editingDebt?.id || crypto.randomUUID(),
        amount: Number(formData.amount) || 0,
        paidAmount: Number(formData.paidAmount) || 0,
        createdAt: editingDebt?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      } as Debt;

      // Ensure status is correct based on paid amount
      if (debtData.paidAmount >= debtData.amount) {
        debtData.status = 'Paid';
      } else if (debtData.paidAmount > 0) {
        debtData.status = 'Partial';
      } else {
        debtData.status = 'Pending';
      }

      if (editingDebt) {
        await updateDebt(editingDebt.id, debtData);
      } else {
        await addDebt(debtData);
      }
      setIsModalOpen(false);
      setEditingDebt(null);
      setFormData({
        customerName: '',
        phone: '',
        amount: 0,
        paidAmount: 0,
        type: 'to_me',
        status: 'Pending',
        dueDate: new Date().toISOString().split('T')[0],
        notes: ''
      });
    } catch (error) {
      console.error('Failed to save debt:', error);
    }
  }, [formData, editingDebt, updateDebt, addDebt]);

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-rose-500 to-orange-500 p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <DollarSign className="w-8 h-8 text-rose-500" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'إدارة الديون' : 'Debt Management'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Clock className="w-4 h-4 text-rose-500" />
              {isRtl ? 'تتبع المستحقات والديون' : 'Track receivables and payables'}
            </p>
          </div>
        </div>
        <button 
          onClick={() => { setEditingDebt(null); setIsModalOpen(true); }}
          className="btn-primary py-4 px-8 text-sm shadow-vibrant bg-rose-600 hover:bg-rose-700"
        >
          <Plus className="w-5 h-5" />
          <span>{isRtl ? 'إضافة دين' : 'Add Debt'}</span>
        </button>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="app-card border-none shadow-soft p-8 bg-emerald-50 dark:bg-emerald-900/10 border-l-4 border-emerald-500">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <ArrowDownLeft className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-black text-emerald-600 uppercase tracking-widest">{isRtl ? 'مستحقات لي' : 'Receivables (To Me)'}</h3>
          </div>
          <p className="text-4xl font-black text-emerald-700 dark:text-emerald-400 tracking-tighter">{formatCurrency(totalToMe)}</p>
        </div>
        <div className="app-card border-none shadow-soft p-8 bg-rose-50 dark:bg-rose-900/10 border-l-4 border-rose-500">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-lg shadow-rose-500/20">
              <ArrowUpRight className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-black text-rose-600 uppercase tracking-widest">{isRtl ? 'ديون علي' : 'Payables (I Owe)'}</h3>
          </div>
          <p className="text-4xl font-black text-rose-700 dark:text-rose-400 tracking-tighter">{formatCurrency(totalIMowe)}</p>
        </div>
      </div>

      {/* Search */}
      <div className="app-card border-none shadow-soft p-4 lg:p-6">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <Search className="w-5 h-5 text-slate-400 group-focus-within:text-rose-500 transition-colors" />
          </div>
          <input 
            type="text" 
            placeholder={isRtl ? 'بحث باسم العميل أو الهاتف...' : 'Search by name or phone...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-14 py-4 rounded-[1.5rem] bg-slate-50 dark:bg-slate-800/50 border-transparent focus:bg-white dark:focus:bg-slate-800"
          />
        </div>
      </div>

      {/* Debts List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredDebts.map((debt) => (
          <motion.div 
            key={debt.id}
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="app-card border-none shadow-soft p-6 relative overflow-hidden group"
          >
            <div className={cn(
              "absolute top-0 right-0 w-24 h-24 blur-3xl opacity-10 transition-opacity group-hover:opacity-20",
              debt.type === 'to_me' ? "bg-emerald-500" : "bg-rose-500"
            )}></div>

            <div className="flex items-center justify-between mb-6">
              <div className={cn(
                "px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2",
                debt.type === 'to_me' ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
              )}>
                {debt.type === 'to_me' ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                {debt.type === 'to_me' ? (isRtl ? 'لي' : 'To Me') : (isRtl ? 'علي' : 'I Owe')}
              </div>
              <div className={cn(
                "px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest",
                debt.status === 'Paid' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
              )}>
                {debt.status === 'Paid' ? (isRtl ? 'مدفوع' : 'Paid') : (isRtl ? 'معلق' : 'Pending')}
              </div>
            </div>

            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-1">{debt.customerName}</h3>
            <p className="text-sm font-bold text-slate-400 mb-6">{debt.phone}</p>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl mb-6">
              <div className="flex justify-between items-end mb-2">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'المبلغ الإجمالي' : 'Total Amount'}</p>
                  <p className={cn(
                    "text-2xl font-black tracking-tighter",
                    debt.type === 'to_me' ? "text-emerald-600" : "text-rose-600"
                  )}>{formatCurrency(debt.amount)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'المتبقي' : 'Remaining'}</p>
                  <p className="text-lg font-black text-slate-900 dark:text-white tracking-tighter">{formatCurrency(debt.amount - (debt.paidAmount || 0))}</p>
                </div>
              </div>
              <div className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className={cn(
                    "h-full transition-all duration-500",
                    debt.type === 'to_me' ? "bg-emerald-500" : "bg-rose-500"
                  )}
                  style={{ width: `${Math.min(100, ((debt.paidAmount || 0) / debt.amount) * 100)}%` }}
                ></div>
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-bold text-slate-500 mb-6">
              <Calendar className="w-4 h-4" />
              <span>{isRtl ? 'تاريخ الاستحقاق:' : 'Due Date:'} {new Date(debt.dueDate).toLocaleDateString(isRtl ? 'ar-EG' : 'en-US')}</span>
            </div>

            <div className="flex items-center gap-2">
              <button 
                onClick={() => { setEditingDebt(debt); setFormData(debt); setIsModalOpen(true); }}
                className="flex-1 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl font-black text-xs hover:bg-slate-200 transition-all"
              >
                {isRtl ? 'تعديل' : 'Edit'}
              </button>
              <button 
                onClick={() => deleteDebt(debt.id)}
                className="p-3 bg-rose-50 text-rose-500 rounded-xl hover:bg-rose-100 transition-all"
              >
                <Trash2 className="w-5 h-5" />
              </button>
              {debt.status !== 'Paid' && (
                <button 
                  onClick={() => updateDebt(debt.id, { status: 'Paid' })}
                  className="p-3 bg-emerald-50 text-emerald-500 rounded-xl hover:bg-emerald-100 transition-all"
                >
                  <CheckCircle2 className="w-5 h-5" />
                </button>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Empty State */}
      {filteredDebts.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center">
          <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-6">
            <DollarSign className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">
            {isRtl ? 'لا توجد ديون' : 'No Debts Found'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-medium max-w-xs mx-auto">
            {isRtl ? 'ابدأ بتتبع ديونك ومستحقاتك من هنا.' : 'Start tracking your debts and receivables from here.'}
          </p>
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg h-full md:h-auto md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[2.5rem] shadow-2xl border-none md:border md:border-slate-100 md:dark:border-slate-800"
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
                    {editingDebt ? (isRtl ? 'تعديل الدين' : 'Edit Debt') : (isRtl ? 'إضافة دين جديد' : 'New Debt')}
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
                <div className="grid grid-cols-2 gap-4 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, type: 'to_me' }))}
                    className={cn(
                      "py-3 rounded-xl font-black text-xs transition-all",
                      formData.type === 'to_me' ? "bg-white dark:bg-slate-700 text-emerald-600 shadow-sm" : "text-slate-500"
                    )}
                  >
                    {isRtl ? 'لي' : 'To Me'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, type: 'i_owe' }))}
                    className={cn(
                      "py-3 rounded-xl font-black text-xs transition-all",
                      formData.type === 'i_owe' ? "bg-white dark:bg-slate-700 text-rose-600 shadow-sm" : "text-slate-500"
                    )}
                  >
                    {isRtl ? 'علي' : 'I Owe'}
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الاسم' : 'Name'}</label>
                    <input 
                      type="text" 
                      required
                      value={formData.customerName}
                      onChange={(e) => setFormData(prev => ({ ...prev, customerName: e.target.value }))}
                      className="input-field py-3 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الهاتف' : 'Phone'}</label>
                    <input 
                      type="tel" 
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      className="input-field py-3 rounded-xl"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'المبلغ الإجمالي' : 'Total Amount'}</label>
                      <input 
                        type="text"
                        inputMode="decimal"
                        required
                        value={formData.amount || ''}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9.]/g, '');
                          setFormData(prev => ({ ...prev, amount: parseFloat(val) || 0 }));
                        }}
                        className="input-field py-3 rounded-xl font-black"
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'المبلغ المدفوع' : 'Paid Amount'}</label>
                      <input 
                        type="text"
                        inputMode="decimal"
                        value={formData.paidAmount || ''}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9.]/g, '');
                          setFormData(prev => ({ ...prev, paidAmount: parseFloat(val) || 0 }));
                        }}
                        className="input-field py-3 rounded-xl font-black text-emerald-600"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'تاريخ الاستحقاق' : 'Due Date'}</label>
                    <input 
                      type="date" 
                      required
                      value={formData.dueDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                      className="input-field py-3 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'ملاحظات' : 'Notes'}</label>
                    <textarea 
                      value={formData.notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      className="input-field py-3 rounded-xl h-24"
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
                    className="btn-primary py-4 px-12 text-sm shadow-vibrant bg-rose-600 hover:bg-rose-700"
                  >
                    {editingDebt ? (isRtl ? 'حفظ التغييرات' : 'Save Changes') : (isRtl ? 'إضافة الدين' : 'Add Debt')}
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

export default Debts;
