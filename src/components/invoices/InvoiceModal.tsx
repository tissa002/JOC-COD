import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  XCircle, 
  Plus, 
  User, 
  Phone, 
  Trash2, 
  Image as ImageIcon 
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatCurrency } from '../../utils/format';
import { Invoice, Product } from '../../types';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingInvoice: Invoice | null;
  formData: Partial<Invoice>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<Invoice>>>;
  products: Product[];
  selectedProduct: string;
  setSelectedProduct: (id: string) => void;
  quantity: number;
  setQuantity: (q: number) => void;
  onAddProduct: () => void;
  onRemoveProduct: (index: number) => void;
  onSubmit: (e: React.FormEvent) => void;
  isRtl: boolean;
  storeSettings: any;
}

const InvoiceModal: React.FC<InvoiceModalProps> = ({
  isOpen,
  onClose,
  editingInvoice,
  formData,
  setFormData,
  products,
  selectedProduct,
  setSelectedProduct,
  quantity,
  setQuantity,
  onAddProduct,
  onRemoveProduct,
  onSubmit,
  isRtl,
  storeSettings
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white dark:bg-slate-900 w-full max-w-4xl h-full md:h-auto md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[2.5rem] shadow-2xl border-none md:border md:border-slate-100 md:dark:border-slate-800"
          >
            <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md z-10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button 
                  onClick={onClose}
                  className="md:hidden p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
                >
                  <Plus className="w-6 h-6 text-slate-400 rotate-45" />
                </button>
                <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {editingInvoice ? (isRtl ? 'تعديل' : 'Edit') : (isRtl ? 'جديد' : 'New')} {formData.type === 'quote' ? (isRtl ? 'عرض سعر' : 'Quote') : (isRtl ? 'فاتورة' : 'Invoice')}
                </h2>
              </div>
              <button 
                onClick={onClose}
                className="hidden md:block p-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all"
              >
                <XCircle className="w-6 h-6 text-slate-400" />
              </button>
            </div>

            <form onSubmit={onSubmit} className="p-6 md:p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit">
                    <button 
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, type: 'invoice' }))}
                      className={cn(
                        "px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                        formData.type === 'invoice' ? "bg-white dark:bg-slate-700 text-primary shadow-sm" : "text-slate-400"
                      )}
                    >
                      {isRtl ? 'فاتورة' : 'Invoice'}
                    </button>
                    <button 
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, type: 'quote' }))}
                      className={cn(
                        "px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all",
                        formData.type === 'quote' ? "bg-white dark:bg-slate-700 text-primary shadow-sm" : "text-slate-400"
                      )}
                    >
                      {isRtl ? 'عرض سعر' : 'Quote'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'رقم الفاتورة' : 'Invoice #'}</label>
                      <input 
                        type="text" 
                        required
                        value={formData.invoiceNumber}
                        onChange={(e) => setFormData(prev => ({ ...prev, invoiceNumber: e.target.value }))}
                        className="input-field py-3 rounded-xl font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الحالة' : 'Status'}</label>
                      <select 
                        value={formData.status}
                        onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as any }))}
                        className="input-field py-3 rounded-xl appearance-none font-bold"
                      >
                        <option value="unpaid">{isRtl ? 'غير مدفوعة' : 'Unpaid'}</option>
                        <option value="paid">{isRtl ? 'مدفوعة' : 'Paid'}</option>
                        <option value="draft">{isRtl ? 'مسودة' : 'Draft'}</option>
                        <option value="cancelled">{isRtl ? 'ملغاة' : 'Cancelled'}</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الأولوية' : 'Priority'}</label>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { id: 'low', label: isRtl ? 'منخفض' : 'Low' },
                          { id: 'medium', label: isRtl ? 'متوسط' : 'Medium' },
                          { id: 'high', label: isRtl ? 'عالي' : 'High' },
                        ].map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, priority: p.id as any }))}
                            className={cn(
                              "py-2.5 rounded-xl border-2 transition-all text-[10px] font-black uppercase tracking-widest",
                              formData.priority === p.id 
                                ? "border-primary bg-primary/5 text-primary shadow-sm" 
                                : "border-slate-100 dark:border-slate-800 text-slate-400 hover:border-primary/20"
                            )}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-sm font-black text-primary uppercase tracking-widest">{isRtl ? 'معلومات العميل' : 'Customer Info'}</h3>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الاسم الكامل' : 'Full Name'}</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          type="text" 
                          required
                          value={formData.customerName}
                          onChange={(e) => setFormData(prev => ({ ...prev, customerName: e.target.value }))}
                          className="input-field pl-11 py-3 rounded-xl font-bold"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'رقم الهاتف' : 'Phone Number'}</label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <input 
                          type="tel" 
                          value={formData.customerPhone}
                          onChange={(e) => setFormData(prev => ({ ...prev, customerPhone: e.target.value }))}
                          className="input-field pl-11 py-3 rounded-xl font-bold"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'المدينة' : 'City'}</label>
                        <input 
                          type="text" 
                          value={formData.customerCity}
                          onChange={(e) => setFormData(prev => ({ ...prev, customerCity: e.target.value }))}
                          className="input-field py-3 rounded-xl font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'العنوان' : 'Address'}</label>
                        <input 
                          type="text" 
                          value={formData.customerAddress}
                          onChange={(e) => setFormData(prev => ({ ...prev, customerAddress: e.target.value }))}
                          className="input-field py-3 rounded-xl font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">{isRtl ? 'شعار الفاتورة' : 'Invoice Logo'}</label>
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 flex items-center justify-center overflow-hidden relative group">
                        {formData.logo || storeSettings?.logo ? (
                          <>
                            <img src={formData.logo || storeSettings?.logo} alt="Logo" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                            {formData.logo && (
                              <button 
                                type="button"
                                onClick={() => setFormData(prev => ({ ...prev, logo: '' }))}
                                className="absolute inset-0 bg-rose-500/80 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        ) : (
                          <ImageIcon className="w-6 h-6 text-slate-300" />
                        )}
                      </div>
                      <div className="flex-1">
                        <label className="flex items-center justify-center w-full px-4 py-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-all group">
                          <div className="flex items-center gap-2">
                            <Plus className="w-4 h-4 text-slate-400 group-hover:text-primary" />
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                              {isRtl ? 'رفع شعار مخصص' : 'Upload custom logo'}
                            </span>
                          </div>
                          <input 
                            type="file" 
                            className="hidden" 
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                  setFormData(prev => ({ ...prev, logo: reader.result as string }));
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>
                        <p className="text-[9px] text-slate-400 font-bold mt-1">{isRtl ? 'اتركه فارغاً لاستخدام شعار المتجر الافتراضي' : 'Leave empty to use default store logo'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-sm font-black text-secondary uppercase tracking-widest">{isRtl ? 'المنتجات' : 'Products'}</h3>
                  <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-4">
                    <div className="flex gap-2">
                      <select 
                        value={selectedProduct}
                        onChange={(e) => setSelectedProduct(e.target.value)}
                        className="input-field py-3 rounded-xl flex-1 font-bold"
                      >
                        <option value="">{isRtl ? 'اختر منتجاً...' : 'Select product...'}</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name} - {formatCurrency(p.sellingPrice)}</option>
                        ))}
                      </select>
                      <input 
                        type="number" 
                        min="1"
                        value={quantity}
                        onChange={(e) => setQuantity(parseInt(e.target.value))}
                        className="input-field py-3 rounded-xl w-20 text-center font-bold"
                      />
                      <button 
                        type="button"
                        onClick={onAddProduct}
                        className="p-3 bg-primary text-white rounded-xl shadow-lg shadow-primary/20"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                      {formData.items?.map((item, i) => (
                        <div key={i} className="flex items-center justify-between p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 shadow-sm">
                          <div className="flex flex-col">
                            <span className="text-xs font-black text-slate-900 dark:text-white">{item.productName}</span>
                            <span className="text-[10px] font-bold text-slate-400">{item.quantity} x {formatCurrency(item.price)}</span>
                          </div>
                          <button 
                            type="button"
                            onClick={() => onRemoveProduct(i)}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'المجموع الإجمالي' : 'Total Amount'}</span>
                      <span className="text-xl font-black text-primary tracking-tighter">{formatCurrency(formData.totalAmount || 0)}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'ملاحظات' : 'Notes'}</label>
                    <textarea 
                      rows={4}
                      value={formData.notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      className="input-field py-3 rounded-2xl font-bold min-h-[120px]"
                      placeholder={isRtl ? 'أضف أي ملاحظات إضافية هنا...' : 'Add any additional notes here...'}
                    ></textarea>
                  </div>
                </div>
              </div>

              <div className="pt-8 flex gap-4">
                <button 
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-4 text-sm font-black text-slate-500 hover:text-rose-500 transition-all"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button 
                  type="submit"
                  className="flex-[2] btn-primary py-4 text-sm shadow-vibrant"
                >
                  {editingInvoice ? (isRtl ? 'حفظ التغييرات' : 'Save Changes') : (isRtl ? 'إنشاء الفاتورة' : 'Create Invoice')}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default InvoiceModal;
