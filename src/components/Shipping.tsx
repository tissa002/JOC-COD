import { useState, useEffect, useMemo } from 'react';
import { 
  Truck, 
  Plus, 
  Edit2, 
  Trash2, 
  Check, 
  X, 
  Search, 
  DollarSign,
  ShieldCheck,
  Zap,
  Globe,
  MoreVertical,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { ShippingMethod } from '../types';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

const StatCard = ({ title, value, icon: Icon, color, isRtl }: any) => (
  <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
    <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
      <div className={cn("p-3 rounded-2xl", color.replace('text-', 'bg-').replace('500', '500/10'))}>
        <Icon className={cn("w-6 h-6", color)} />
      </div>
      <div className={isRtl ? "text-right" : "text-left"}>
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">{title}</p>
        <h3 className="text-2xl font-black text-slate-900 dark:text-white">{value}</h3>
      </div>
    </div>
  </div>
);

export default function Shipping({ language }: { language: 'ar' | 'en' }) {
  const isRtl = language === 'ar';
  const [methods, setMethods] = useState<ShippingMethod[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [methodToDelete, setMethodToDelete] = useState<string | null>(null);
  const [editingMethod, setEditingMethod] = useState<ShippingMethod | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'company' as 'company' | 'courier',
    baseCost: 0,
    active: true
  });

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsubscribe = onSnapshot(collection(db, 'shippingMethods'), (snapshot) => {
      const methodsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ShippingMethod));
      setMethods(methodsData);
    });
    return () => unsubscribe();
  }, [auth.currentUser]);

  const stats = useMemo(() => {
    const active = methods.filter(m => m.active).length;
    const avgCost = methods.length > 0 ? methods.reduce((sum, m) => sum + m.baseCost, 0) / methods.length : 0;
    return { active, avgCost: Math.round(avgCost), total: methods.length };
  }, [methods]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMethod) {
        await updateDoc(doc(db, 'shippingMethods', editingMethod.id), formData);
        toast.success(isRtl ? 'تم تحديث طريقة الشحن بنجاح' : 'Shipping method updated successfully');
      } else {
        await addDoc(collection(db, 'shippingMethods'), formData);
        toast.success(isRtl ? 'تم إضافة طريقة الشحن الجديدة' : 'New shipping method added');
      }
      setIsModalOpen(false);
      setEditingMethod(null);
      setFormData({ name: '', type: 'company', baseCost: 0, active: true });
    } catch (error) {
      console.error("Error saving shipping method:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء الحفظ' : 'Error saving method');
    }
  };

  const confirmDelete = async () => {
    if (!methodToDelete) return;
    try {
      await deleteDoc(doc(db, 'shippingMethods', methodToDelete));
      toast.success(isRtl ? 'تم حذف طريقة الشحن' : 'Shipping method deleted');
      setIsDeleteModalOpen(false);
      setMethodToDelete(null);
    } catch (error) {
      console.error("Error deleting shipping method:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء الحذف' : 'Error deleting method');
    }
  };

  return (
    <div className="p-6 lg:p-10 space-y-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      {/* Header */}
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-6", isRtl ? "md:flex-row-reverse" : "")}>
        <div className={isRtl ? "text-right" : "text-left"}>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            {isRtl ? 'إعدادات الشحن' : 'Shipping Settings'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">
            {isRtl ? 'إدارة شركات التوصيل وتكاليف الشحن' : 'Manage delivery companies and shipping costs'}
          </p>
        </div>
        <button 
          onClick={() => {
            setEditingMethod(null);
            setFormData({ name: '', type: 'company', baseCost: 0, active: true });
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-blue-500/20 group"
        >
          <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform" />
          <span>{isRtl ? 'إضافة شركة شحن' : 'Add Shipping Method'}</span>
        </button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title={isRtl ? 'إجمالي الطرق' : 'Total Methods'} 
          value={stats.total} 
          icon={Truck} 
          color="text-blue-500"
          isRtl={isRtl}
        />
        <StatCard 
          title={isRtl ? 'الطرق النشطة' : 'Active Methods'} 
          value={stats.active} 
          icon={ShieldCheck} 
          color="text-emerald-500"
          isRtl={isRtl}
        />
        <StatCard 
          title={isRtl ? 'متوسط التكلفة' : 'Avg. Cost'} 
          value={`${stats.avgCost} MAD`} 
          icon={Zap} 
          color="text-amber-500"
          isRtl={isRtl}
        />
      </div>

      {/* Methods Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <AnimatePresence mode="popLayout">
          {methods.map((method) => (
            <motion.div 
              key={method.id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all overflow-hidden group"
            >
              <div className="p-8">
                <div className="flex items-start justify-between mb-6">
                  <div className={cn(
                    "p-4 rounded-2xl transition-all",
                    method.active 
                      ? "bg-blue-500/10 text-blue-600 group-hover:bg-blue-600 group-hover:text-white" 
                      : "bg-slate-100 dark:bg-slate-800 text-slate-400"
                  )}>
                    <Truck className="w-8 h-8" />
                  </div>
                  <div className="flex gap-1">
                    <button 
                      onClick={() => {
                        setEditingMethod(method);
                        setFormData({ name: method.name, type: method.type, baseCost: method.baseCost, active: method.active });
                        setIsModalOpen(true);
                      }}
                      className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-all"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={() => {
                        setMethodToDelete(method.id);
                        setIsDeleteModalOpen(true);
                      }}
                      className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                
                <div className={isRtl ? "text-right" : "text-left"}>
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-xl font-black text-slate-900 dark:text-white">{method.name}</h3>
                    {method.active && <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>}
                  </div>
                  <p className="text-xs text-slate-400 uppercase tracking-widest font-black mb-6">
                    {method.type === 'company' ? (isRtl ? 'شركة شحن رسمية' : 'Official Company') : (isRtl ? 'موزع خاص' : 'Private Courier')}
                  </p>
                  
                  <div className="flex items-end justify-between bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl">
                    <div>
                      <p className="text-[10px] text-slate-400 font-black uppercase mb-1">{isRtl ? 'سعر التوصيل' : 'Delivery Price'}</p>
                      <p className="text-2xl font-black text-slate-900 dark:text-white">{method.baseCost} <span className="text-xs text-slate-400">MAD</span></p>
                    </div>
                    <div className={cn(
                      "px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider",
                      method.active 
                        ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20" 
                        : "bg-slate-200 dark:bg-slate-700 text-slate-500"
                    )}>
                      {method.active ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'متوقف' : 'Inactive')}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800"
            >
              <div className="p-8 border-b dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
                <div>
                  <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                    {editingMethod ? (isRtl ? 'تعديل البيانات' : 'Edit Details') : (isRtl ? 'إضافة شركة جديدة' : 'Add New Company')}
                  </h2>
                  <p className="text-xs text-slate-500 font-bold mt-1">{isRtl ? 'أدخل معلومات شركة الشحن بدقة' : 'Enter shipping company info accurately'}</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-3 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-800 rounded-2xl transition-all shadow-sm">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">
                      {isRtl ? 'اسم الشركة' : 'Company Name'}
                    </label>
                    <input 
                      type="text" 
                      required
                      placeholder={isRtl ? 'مثال: أمانة' : 'e.g. Amana'}
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded-2xl transition-all outline-none font-bold"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">
                      {isRtl ? 'نوع الشحن' : 'Shipping Type'}
                    </label>
                    <select 
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value as 'company' | 'courier' })}
                      className="w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded-2xl transition-all outline-none font-bold appearance-none"
                    >
                      <option value="company">{isRtl ? 'شركة شحن' : 'Shipping Company'}</option>
                      <option value="courier">{isRtl ? 'موزع خاص' : 'Private Courier'}</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider ml-1">
                    {isRtl ? 'التكلفة الأساسية (MAD)' : 'Base Cost (MAD)'}
                  </label>
                  <div className="relative">
                    <DollarSign className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                    <input 
                      type="number" 
                      required
                      placeholder="0.00"
                      value={formData.baseCost}
                      onChange={(e) => setFormData({ ...formData, baseCost: Number(e.target.value) })}
                      className="w-full pl-12 pr-5 py-3.5 bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 rounded-2xl transition-all outline-none font-black text-xl"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2 rounded-lg", formData.active ? "bg-emerald-500/10 text-emerald-500" : "bg-slate-200 text-slate-400")}>
                      <Zap className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900 dark:text-white">{isRtl ? 'تفعيل الطريقة' : 'Activate Method'}</p>
                      <p className="text-[10px] text-slate-500 font-bold">{isRtl ? 'ستظهر هذه الشركة في قائمة الطلبات' : 'This company will appear in order list'}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, active: !formData.active })}
                    className={cn(
                      "w-12 h-6 rounded-full transition-all relative",
                      formData.active ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                    )}
                  >
                    <div className={cn(
                      "absolute top-1 w-4 h-4 rounded-full bg-white transition-all shadow-sm",
                      formData.active ? "right-1" : "right-7"
                    )}></div>
                  </button>
                </div>

                <div className="pt-4 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-4 px-6 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-4 px-6 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20"
                  >
                    {isRtl ? 'حفظ البيانات' : 'Save Details'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2rem] p-8 shadow-2xl border border-slate-200 dark:border-slate-800 text-center"
            >
              <div className="w-20 h-20 bg-rose-500/10 text-rose-500 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">{isRtl ? 'هل أنت متأكد؟' : 'Are you sure?'}</h3>
              <p className="text-slate-500 font-medium mb-8">
                {isRtl ? 'سيتم حذف شركة الشحن نهائياً من النظام ولا يمكن التراجع.' : 'This shipping method will be permanently deleted and cannot be undone.'}
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
                >
                  {isRtl ? 'تراجع' : 'Back'}
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 py-3.5 bg-rose-600 text-white font-black rounded-2xl hover:bg-rose-700 transition-all shadow-xl shadow-rose-500/20"
                >
                  {isRtl ? 'نعم، احذف' : 'Yes, Delete'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
