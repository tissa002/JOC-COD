import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Truck, 
  Plus, 
  Settings2, 
  Phone, 
  Mail, 
  Globe, 
  Trash2, 
  Edit2, 
  XCircle,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useOffline } from '../hooks/useOffline';
import { cn } from '../lib/utils';
import { ShippingCompany } from '../types';
import { formatCurrency } from '../utils/format';

const Shipping: React.FC = () => {
  const { shippingCompanies, settings, addShippingCompany, updateShippingCompany, deleteShippingCompany } = useOffline();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<ShippingCompany | null>(null);

  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  const [formData, setFormData] = useState<Partial<ShippingCompany>>({
    name: '',
    type: 'company',
    baseCost: 0,
    active: true,
    phone: '',
    email: '',
    website: ''
  });

  React.useEffect(() => {
    if (editingCompany) {
      setFormData(editingCompany);
    } else {
      setFormData({
        name: '',
        type: 'company',
        baseCost: 0,
        active: true,
        phone: '',
        email: '',
        website: ''
      });
    }
  }, [editingCompany]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const companyData = {
      ...formData,
      id: editingCompany?.id || crypto.randomUUID()
    } as ShippingCompany;

    if (editingCompany) {
      await updateShippingCompany(editingCompany.id, companyData);
    } else {
      await addShippingCompany(companyData);
    }
    setIsModalOpen(false);
    setEditingCompany(null);
  }, [formData, editingCompany, updateShippingCompany, addShippingCompany]);

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-indigo-500 to-blue-600 p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <Truck className="w-8 h-8 text-indigo-500" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'إعدادات الشحن' : 'Shipping Settings'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-indigo-500" />
              {isRtl ? 'إدارة شركات التوصيل وتكاليف الشحن' : 'Manage delivery companies and shipping costs'}
            </p>
          </div>
        </div>
        <button 
          onClick={() => { setEditingCompany(null); setIsModalOpen(true); }}
          className="btn-primary py-4 px-8 text-sm shadow-vibrant"
        >
          <Plus className="w-5 h-5" />
          <span>{isRtl ? 'إضافة شركة' : 'Add Company'}</span>
        </button>
      </div>

      {/* Companies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {shippingCompanies.map((company) => (
          <motion.div 
            key={company.id}
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="app-card border-none shadow-soft group hover:shadow-vibrant transition-all duration-500 relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-8">
              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-[1.5rem] flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-all duration-500 group-hover:scale-110 group-hover:rotate-3">
                <Truck className="w-8 h-8" />
              </div>
              <div className="flex items-center gap-2">
                <div className={cn(
                  "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm border",
                  company.active ? "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/30" : "bg-slate-50 text-slate-400 border-slate-100 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700"
                )}>
                  {company.active ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'معطل' : 'Disabled')}
                </div>
                <button 
                  onClick={() => deleteShippingCompany(company.id)}
                  className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2 tracking-tight group-hover:text-primary transition-colors">{company.name}</h3>
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-8">
              {isRtl ? 'نوع التوصيل: ' : 'Type: '}
              {company.type === 'company' ? (isRtl ? 'شركة شحن' : 'Shipping Company') : (isRtl ? 'موزع خاص' : 'Private Courier')}
            </p>
            
            <div className="grid grid-cols-1 gap-4 mb-8">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 group-hover:border-primary/20 transition-all shadow-sm">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'التكلفة الافتراضية' : 'Default Cost'}</p>
                <p className="text-xl font-black text-primary tracking-tighter">{formatCurrency(company.baseCost)}</p>
              </div>
            </div>

            <div className="space-y-3 mb-8">
              {company.phone && (
                <div className="flex items-center gap-3 text-sm font-bold text-slate-500 dark:text-slate-400">
                  <Phone className="w-4 h-4 text-primary" />
                  {company.phone}
                </div>
              )}
              {company.email && (
                <div className="flex items-center gap-3 text-sm font-bold text-slate-500 dark:text-slate-400">
                  <Mail className="w-4 h-4 text-primary" />
                  {company.email}
                </div>
              )}
            </div>

            <button 
              onClick={() => { setEditingCompany(company); setIsModalOpen(true); }}
              className="w-full flex items-center justify-center gap-2 py-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-[1.25rem] font-black text-sm hover:bg-primary hover:text-white transition-all shadow-sm"
            >
              <Edit2 className="w-4 h-4" />
              <span>{isRtl ? 'تعديل البيانات' : 'Edit Details'}</span>
            </button>
          </motion.div>
        ))}
      </div>

      {/* Empty State */}
      {shippingCompanies.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-20 text-center shadow-soft">
          <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center text-slate-300 mx-auto mb-8">
            <Truck className="w-12 h-12" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">
            {isRtl ? 'لا توجد شركات شحن' : 'No Shipping Companies'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-bold max-w-md mx-auto text-lg leading-relaxed">
            {isRtl ? 'ابدأ بإضافة شركات التوصيل التي تتعامل معها لتنظيم عمليات الشحن.' : 'Start by adding the delivery companies you work with to organize your shipping operations.'}
          </p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="mt-10 btn-primary py-4 px-10 text-sm shadow-vibrant"
          >
            <Plus className="w-5 h-5" />
            {isRtl ? 'إضافة شركة شحن' : 'Add Shipping Company'}
          </button>
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {editingCompany ? (isRtl ? 'تعديل الشركة' : 'Edit Company') : (isRtl ? 'إضافة شركة شحن' : 'Add Shipping Company')}
                </h2>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-3 hover:bg-white dark:hover:bg-slate-800 rounded-2xl transition-all shadow-sm"
                >
                  <XCircle className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'اسم الشركة' : 'Company Name'}</label>
                    <input 
                      type="text" 
                      required
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="input-field py-3 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'النوع' : 'Type'}</label>
                    <select 
                      required
                      value={formData.type}
                      onChange={(e) => setFormData(prev => ({ ...prev, type: e.target.value as 'company' | 'courier' }))}
                      className="input-field py-3 rounded-xl appearance-none"
                    >
                      <option value="company">{isRtl ? 'شركة شحن' : 'Shipping Company'}</option>
                      <option value="courier">{isRtl ? 'موزع خاص' : 'Private Courier'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'التكلفة الافتراضية' : 'Default Cost'}</label>
                    <input 
                      type="number" 
                      required
                      value={formData.baseCost}
                      onChange={(e) => setFormData(prev => ({ ...prev, baseCost: parseFloat(e.target.value) }))}
                      className="input-field py-3 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'رقم الهاتف' : 'Phone Number'}</label>
                    <input 
                      type="tel" 
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      className="input-field py-3 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'البريد الإلكتروني' : 'Email'}</label>
                    <input 
                      type="email" 
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      className="input-field py-3 rounded-xl"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الموقع الإلكتروني' : 'Website'}</label>
                    <input 
                      type="url" 
                      value={formData.website}
                      onChange={(e) => setFormData(prev => ({ ...prev, website: e.target.value }))}
                      className="input-field py-3 rounded-xl"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className="relative">
                        <input 
                          type="checkbox" 
                          checked={formData.active}
                          onChange={(e) => setFormData(prev => ({ ...prev, active: e.target.checked }))}
                          className="sr-only peer"
                        />
                        <div className="w-12 h-6 bg-slate-200 dark:bg-slate-700 rounded-full peer peer-checked:bg-primary transition-all after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6 shadow-sm"></div>
                      </div>
                      <span className="text-sm font-black text-slate-700 dark:text-slate-300 group-hover:text-primary transition-colors">{isRtl ? 'نشط' : 'Active'}</span>
                    </label>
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
                    className="btn-primary py-4 px-12 text-sm shadow-vibrant"
                  >
                    {editingCompany ? (isRtl ? 'حفظ التغييرات' : 'Save Changes') : (isRtl ? 'إضافة الشركة' : 'Add Company')}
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

export default Shipping;
