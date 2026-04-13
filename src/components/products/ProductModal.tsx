import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  XCircle, 
  ImageIcon 
} from 'lucide-react';
import { Product } from '../../types';

interface ProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct: Product | null;
  formData: Partial<Product>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<Product>>>;
  onSubmit: (e: React.FormEvent) => void;
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  isRtl: boolean;
}

const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  onClose,
  editingProduct,
  formData,
  setFormData,
  onSubmit,
  onImageUpload,
  isRtl
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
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
                  {editingProduct ? (isRtl ? 'تعديل المنتج' : 'Edit Product') : (isRtl ? 'منتج جديد' : 'New Product')}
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                {/* Image Upload Section */}
                <div className="space-y-6">
                  <h3 className="text-sm font-black text-primary uppercase tracking-widest">{isRtl ? 'صورة المنتج' : 'Product Image'}</h3>
                  <div className="relative group aspect-square rounded-[2.5rem] bg-slate-50 dark:bg-slate-800/50 border-2 border-dashed border-slate-200 dark:border-slate-700 overflow-hidden flex items-center justify-center transition-all hover:border-primary/50">
                    {formData.imageUrl ? (
                      <>
                        <img 
                          src={formData.imageUrl} 
                          alt="Preview" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <label className="cursor-pointer p-4 bg-white rounded-2xl text-primary font-black text-sm shadow-xl transform scale-90 group-hover:scale-100 transition-transform">
                            {isRtl ? 'تغيير الصورة' : 'Change Image'}
                            <input type="file" accept="image/*" className="hidden" onChange={onImageUpload} />
                          </label>
                        </div>
                      </>
                    ) : (
                      <label className="cursor-pointer flex flex-col items-center gap-4 text-slate-400 hover:text-primary transition-colors">
                        <div className="w-16 h-16 rounded-3xl bg-white dark:bg-slate-900 flex items-center justify-center shadow-sm">
                          <Plus className="w-8 h-8" />
                        </div>
                        <span className="text-sm font-black">{isRtl ? 'إضافة صورة' : 'Add Image'}</span>
                        <input type="file" accept="image/*" className="hidden" onChange={onImageUpload} />
                      </label>
                    )}
                  </div>
                </div>

                {/* Details Section */}
                <div className="space-y-6">
                  <h3 className="text-sm font-black text-secondary uppercase tracking-widest">{isRtl ? 'تفاصيل المنتج' : 'Product Details'}</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'اسم المنتج' : 'Product Name'}</label>
                      <input 
                        type="text" 
                        required
                        value={formData.name || ''}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="input-field py-4 rounded-2xl"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">SKU / {isRtl ? 'الكود' : 'Code'}</label>
                        <input 
                          type="text" 
                          value={formData.code || ''}
                          onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value }))}
                          className="input-field py-4 rounded-2xl"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'الفئة' : 'Category'}</label>
                        <input 
                          type="text" 
                          value={formData.category || ''}
                          onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                          className="input-field py-4 rounded-2xl"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'سعر الشراء' : 'Buying Price'}</label>
                        <input 
                          type="text"
                          inputMode="decimal"
                          required
                          value={formData.cost || ''}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9.]/g, '');
                            setFormData(prev => ({ ...prev, cost: parseFloat(val) || 0 }));
                          }}
                          className="input-field py-4 rounded-2xl font-black"
                          placeholder="0.00"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'سعر البيع' : 'Selling Price'}</label>
                        <input 
                          type="text"
                          inputMode="decimal"
                          required
                          value={formData.sellingPrice || ''}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9.]/g, '');
                            setFormData(prev => ({ ...prev, sellingPrice: parseFloat(val) || 0 }));
                          }}
                          className="input-field py-4 rounded-2xl font-black text-primary"
                          placeholder="0.00"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'المخزون' : 'Stock'}</label>
                        <input 
                          type="text"
                          inputMode="numeric"
                          required
                          value={formData.stock || ''}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, '');
                            setFormData(prev => ({ ...prev, stock: parseInt(val) || 0 }));
                          }}
                          className="input-field py-4 rounded-2xl font-black"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block">{isRtl ? 'تنبيه نقص المخزون' : 'Low Stock Alert'}</label>
                        <input 
                          type="text"
                          inputMode="numeric"
                          required
                          value={formData.lowStockThreshold || ''}
                          onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, '');
                            setFormData(prev => ({ ...prev, lowStockThreshold: parseInt(val) || 0 }));
                          }}
                          className="input-field py-4 rounded-2xl font-black"
                          placeholder="5"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-8 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-4">
                <button 
                  type="button"
                  onClick={onClose}
                  className="px-8 py-4 text-sm font-black text-slate-500 hover:text-slate-700 transition-all"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button 
                  type="submit"
                  className="btn-primary py-4 px-12 text-sm shadow-vibrant"
                >
                  {editingProduct ? (isRtl ? 'حفظ التغييرات' : 'Save Changes') : (isRtl ? 'إضافة المنتج' : 'Add Product')}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ProductModal;
