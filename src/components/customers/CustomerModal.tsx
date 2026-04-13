import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  XCircle, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  FileText,
  ArrowLeft
} from 'lucide-react';
import { Customer } from '../../types';

interface CustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCustomer: Customer | null;
  formData: Partial<Customer>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<Customer>>>;
  onSubmit: (e: React.FormEvent) => void;
  isRtl: boolean;
}

const CustomerModal: React.FC<CustomerModalProps> = ({
  isOpen,
  onClose,
  editingCustomer,
  formData,
  setFormData,
  onSubmit,
  isRtl
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white dark:bg-slate-900 w-full h-full md:h-auto md:max-w-2xl md:rounded-[2.5rem] shadow-2xl border-none md:border md:border-slate-100 dark:md:border-slate-800 overflow-hidden flex flex-col"
          >
            <div className="sticky top-0 z-10 p-5 md:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <button 
                  onClick={onClose}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl hover:bg-primary hover:text-white transition-all"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h2 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {editingCustomer ? (isRtl ? 'تعديل العميل' : 'Edit Customer') : (isRtl ? 'عميل جديد' : 'New Customer')}
                </h2>
              </div>
              <button 
                onClick={onClose}
                className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-500 hover:bg-rose-500 hover:text-white rounded-2xl transition-all shadow-sm"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <form onSubmit={onSubmit} className="p-6 md:p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'الاسم الكامل' : 'Full Name'}</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="text" 
                        required
                        placeholder={isRtl ? 'أدخل الاسم الكامل...' : 'Enter full name...'}
                        value={formData.name || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="input-field pl-11 py-3.5 rounded-2xl font-bold"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'رقم الهاتف' : 'Phone Number'}</label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="tel" 
                        required
                        placeholder="06XXXXXXXX"
                        value={formData.phone || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        className="input-field pl-11 py-3.5 rounded-2xl font-bold"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'البريد الإلكتروني' : 'Email'}</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="email" 
                        placeholder="example@mail.com"
                        value={formData.email || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        className="input-field pl-11 py-3.5 rounded-2xl font-bold"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'المدينة' : 'City'}</label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="text" 
                        placeholder={isRtl ? 'المدينة...' : 'City...'}
                        value={formData.city || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, city: e.target.value }))}
                        className="input-field pl-11 py-3.5 rounded-2xl font-bold"
                      />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'العنوان' : 'Address'}</label>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-4 w-4 h-4 text-slate-400" />
                    <textarea 
                      placeholder={isRtl ? 'العنوان الكامل...' : 'Full address...'}
                      value={formData.address || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                      className="input-field pl-11 py-4 rounded-2xl h-24 font-bold"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'ملاحظات' : 'Notes'}</label>
                  <div className="relative">
                    <FileText className="absolute left-4 top-4 w-4 h-4 text-slate-400" />
                    <textarea 
                      placeholder={isRtl ? 'ملاحظات إضافية...' : 'Additional notes...'}
                      value={formData.notes || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      className="input-field pl-11 py-4 rounded-2xl h-24 font-bold"
                    />
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row items-center justify-end gap-4">
                  <button 
                    type="button"
                    onClick={onClose}
                    className="w-full md:w-auto px-8 py-4 text-sm font-black text-slate-500 hover:text-rose-500 transition-all bg-slate-50 dark:bg-slate-800 md:bg-transparent rounded-2xl"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button 
                    type="submit"
                    className="w-full md:w-auto btn-primary py-4 px-12 text-sm shadow-vibrant"
                  >
                    {editingCustomer ? (isRtl ? 'حفظ التغييرات' : 'Save Changes') : (isRtl ? 'إضافة العميل' : 'Add Customer')}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default CustomerModal;
