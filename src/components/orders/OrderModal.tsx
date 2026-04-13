import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  XCircle, 
  Package, 
  Trash2,
  User,
  Phone,
  MapPin,
  Calendar,
  DollarSign,
  Truck
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Order, Product, OrderStatusConfig } from '../../types';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingOrder: Order | null;
  formData: Partial<Order>;
  setFormData: React.Dispatch<React.SetStateAction<Partial<Order>>>;
  products: Product[];
  statuses: OrderStatusConfig[];
  onSubmit: (e: React.FormEvent) => void;
  onAddCustomer: () => void;
  isRtl: boolean;
}

const OrderModal: React.FC<OrderModalProps> = ({
  isOpen,
  onClose,
  editingOrder,
  formData,
  setFormData,
  products,
  statuses,
  onSubmit,
  onAddCustomer,
  isRtl
}) => {
  const [selectedProduct, setSelectedProduct] = React.useState('');
  const [quantity, setQuantity] = React.useState(1);

  const handleAddProduct = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product) return;

    const newItem = {
      productId: product.id,
      productName: product.name,
      quantity: quantity,
      price: product.sellingPrice
    };

    setFormData(prev => ({
      ...prev,
      items: [...(prev.items || []), newItem],
      totalPrice: (prev.totalPrice || 0) + (newItem.price * newItem.quantity),
      buyingPrice: (prev.buyingPrice || 0) + ((product.wholesalePrice || 0) * newItem.quantity)
    }));
    setSelectedProduct('');
    setQuantity(1);
  };

  const handleRemoveProduct = (index: number) => {
    const item = formData.items![index];
    const product = products.find(p => p.id === item.productId);
    
    setFormData(prev => ({
      ...prev,
      items: prev.items!.filter((_, i) => i !== index),
      totalPrice: prev.totalPrice! - (item.price * item.quantity),
      buyingPrice: prev.buyingPrice! - ((product?.wholesalePrice || 0) * item.quantity)
    }));
  };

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
                  {editingOrder ? (isRtl ? 'تعديل الطلب' : 'Edit Order') : (isRtl ? 'طلب جديد' : 'New Order')}
                </h2>
              </div>
              <button 
                onClick={onClose}
                className="hidden md:block p-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all"
              >
                <XCircle className="w-6 h-6 text-slate-400" />
              </button>
            </div>

            <form onSubmit={onSubmit} className="p-8 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-primary uppercase tracking-widest">{isRtl ? 'معلومات العميل' : 'Customer Info'}</h3>
                    <button 
                      type="button"
                      onClick={onAddCustomer}
                      className="text-[10px] font-black text-primary hover:underline uppercase tracking-widest"
                    >
                      {isRtl ? 'إضافة عميل جديد' : 'Add New Customer'}
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'اسم العميل' : 'Customer Name'}</label>
                        <div className="relative">
                          <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input 
                            type="text"
                            required
                            value={formData.customerName || ''}
                            onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                            placeholder={isRtl ? 'أدخل اسم العميل' : 'Enter customer name'}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'رقم الهاتف' : 'Phone Number'}</label>
                        <div className="relative">
                          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input 
                            type="tel"
                            required
                            value={formData.phone || ''}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                            placeholder={isRtl ? '06XXXXXXXX' : '06XXXXXXXX'}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'المدينة' : 'City'}</label>
                        <div className="relative">
                          <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input 
                            type="text"
                            required
                            value={formData.city || ''}
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                            placeholder={isRtl ? 'أدخل المدينة' : 'Enter city'}
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'العنوان' : 'Address'}</label>
                        <div className="relative">
                          <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                          <input 
                            type="text"
                            required
                            value={formData.address || ''}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                            placeholder={isRtl ? 'أدخل العنوان الكامل' : 'Enter full address'}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-sm font-black text-primary uppercase tracking-widest">{isRtl ? 'تفاصيل الطلب' : 'Order Details'}</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'الحالة' : 'Status'}</label>
                        <select 
                          value={formData.status || 'New order'}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                        >
                          {statuses.map(s => (
                            <option key={s.id} value={s.id}>{isRtl ? s.labelAr : s.label}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'الأولوية' : 'Priority'}</label>
                        <select 
                          value={formData.priority || 'medium'}
                          onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                          className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                        >
                          <option value="low">{isRtl ? 'منخفضة' : 'Low'}</option>
                          <option value="medium">{isRtl ? 'متوسطة' : 'Medium'}</option>
                          <option value="high">{isRtl ? 'عالية' : 'High'}</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-end gap-2">
                        <div className="flex-1 space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'إضافة منتج' : 'Add Product'}</label>
                          <select 
                            value={selectedProduct}
                            onChange={(e) => setSelectedProduct(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                          >
                            <option value="">{isRtl ? 'اختر منتجاً' : 'Select a product'}</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.name} - {p.sellingPrice} DH</option>
                            ))}
                          </select>
                        </div>
                        <div className="w-24 space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'الكمية' : 'Qty'}</label>
                          <input 
                            type="number"
                            min="1"
                            value={quantity}
                            onChange={(e) => setQuantity(parseInt(e.target.value))}
                            className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                          />
                        </div>
                        <button 
                          type="button"
                          onClick={handleAddProduct}
                          disabled={!selectedProduct}
                          className="p-3.5 bg-primary text-white rounded-2xl hover:bg-primary/90 disabled:opacity-50 transition-all"
                        >
                          <Plus className="w-6 h-6" />
                        </button>
                      </div>

                      <div className="space-y-2">
                        {formData.items?.map((item, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 flex items-center justify-center">
                                <Package className="w-4 h-4 text-primary" />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-900 dark:text-white">{item.productName}</p>
                                <p className="text-[10px] font-bold text-slate-500">{item.quantity} x {item.price} DH</p>
                              </div>
                            </div>
                            <button 
                              type="button"
                              onClick={() => handleRemoveProduct(index)}
                              className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-all"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-8 border-t border-slate-100 dark:border-slate-800">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'تكلفة الشحن' : 'Shipping Cost'}</label>
                  <div className="relative">
                    <Truck className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="number"
                      value={formData.shippingCost || 0}
                      onChange={(e) => setFormData({ ...formData, shippingCost: parseFloat(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'الإعلانات' : 'Ad Spend'}</label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="number"
                      value={formData.adSpend || 0}
                      onChange={(e) => setFormData({ ...formData, adSpend: parseFloat(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'التغليف' : 'Packaging'}</label>
                  <div className="relative">
                    <Package className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="number"
                      value={formData.packagingCost || 0}
                      onChange={(e) => setFormData({ ...formData, packagingCost: parseFloat(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">{isRtl ? 'مصاريف أخرى' : 'Extra'}</label>
                  <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input 
                      type="number"
                      value={formData.extraExpenses || 0}
                      onChange={(e) => setFormData({ ...formData, extraExpenses: parseFloat(e.target.value) })}
                      className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col md:flex-row items-center justify-between gap-6 pt-8">
                <div className="text-center md:text-left">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'المجموع الإجمالي' : 'Total Amount'}</p>
                  <h3 className="text-3xl font-black text-primary tracking-tight">{formData.totalPrice || 0} DH</h3>
                </div>
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <button 
                    type="button"
                    onClick={onClose}
                    className="flex-1 md:flex-none px-8 py-4 text-sm font-black text-slate-500 hover:text-slate-700 transition-all"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 md:flex-none btn-primary py-4 px-12 text-sm shadow-vibrant"
                  >
                    {editingOrder ? (isRtl ? 'حفظ التعديلات' : 'Save Changes') : (isRtl ? 'إنشاء الطلب' : 'Create Order')}
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default OrderModal;
