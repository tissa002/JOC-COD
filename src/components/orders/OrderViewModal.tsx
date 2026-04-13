import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  XCircle, 
  User, 
  Phone, 
  MapPin, 
  Calendar, 
  Package, 
  Truck, 
  DollarSign,
  Clock,
  ExternalLink
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Order, Product, OrderStatusConfig } from '../../types';
import { formatCurrency } from '../../utils/format';

interface OrderViewModalProps {
  order: Order | null;
  onClose: () => void;
  products: Product[];
  statuses: OrderStatusConfig[];
  isRtl: boolean;
}

const OrderViewModal: React.FC<OrderViewModalProps> = ({
  order,
  onClose,
  products,
  statuses,
  isRtl
}) => {
  if (!order) return null;

  const statusObj = statuses.find(s => s.id === order.status);

  return (
    <AnimatePresence>
      {order && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white dark:bg-slate-900 w-full max-w-2xl h-full md:h-auto md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[2.5rem] shadow-2xl"
          >
            <div className="p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md z-10 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {isRtl ? 'تفاصيل الطلب' : 'Order Details'}
                </h2>
                <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  #{order.orderNumber}
                </span>
              </div>
              <button 
                onClick={onClose}
                className="p-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all"
              >
                <XCircle className="w-6 h-6 text-slate-400" />
              </button>
            </div>

            <div className="p-8 space-y-8">
              {/* Status Banner */}
              <div className={cn(
                "p-6 rounded-[2rem] flex items-center justify-between",
                order.status === 'Livre' ? "bg-emerald-50 dark:bg-emerald-900/20" :
                order.status === 'Retourner' ? "bg-rose-50 dark:bg-rose-900/20" :
                order.status === 'Expédié' ? "bg-indigo-50 dark:bg-indigo-900/20" :
                "bg-blue-50 dark:bg-blue-900/20"
              )}>
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg",
                    order.status === 'Livre' ? "bg-emerald-500 shadow-emerald-500/30" :
                    order.status === 'Retourner' ? "bg-rose-500 shadow-rose-500/30" :
                    order.status === 'Expédié' ? "bg-indigo-500 shadow-indigo-500/30" :
                    "bg-blue-500 shadow-blue-500/30"
                  )}>
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الحالة الحالية' : 'Current Status'}</p>
                    <h3 className={cn(
                      "text-xl font-black tracking-tight",
                      order.status === 'Livre' ? "text-emerald-600" :
                      order.status === 'Retourner' ? "text-rose-600" :
                      order.status === 'Expédié' ? "text-indigo-600" :
                      "text-blue-600"
                    )}>
                      {isRtl ? statusObj?.labelAr : statusObj?.label}
                    </h3>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'تاريخ الطلب' : 'Order Date'}</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {new Date(order.date).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Customer Info */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <User className="w-4 h-4" />
                    {isRtl ? 'معلومات العميل' : 'Customer Info'}
                  </h3>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl space-y-4">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'الاسم الكامل' : 'Full Name'}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{order.customerName}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'رقم الهاتف' : 'Phone Number'}</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{order.phone}</p>
                        <a href={`tel:${order.phone}`} className="p-1.5 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-all">
                          <Phone className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'العنوان' : 'Address'}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{order.city}, {order.address}</p>
                    </div>
                  </div>
                </div>

                {/* Shipping Info */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Truck className="w-4 h-4" />
                    {isRtl ? 'معلومات الشحن' : 'Shipping Info'}
                  </h3>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-3xl space-y-4">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'رقم التتبع' : 'Tracking Number'}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{order.trackingNumber || (isRtl ? 'غير متوفر' : 'Not available')}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'شركة الشحن' : 'Shipping Company'}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{order.provider || (isRtl ? 'غير محدد' : 'Not specified')}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'نوع التوصيل' : 'Delivery Type'}</p>
                      <p className="text-sm font-bold text-slate-900 dark:text-white capitalize">{order.deliveryType || (isRtl ? 'غير محدد' : 'Not specified')}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Items */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  {isRtl ? 'المنتجات' : 'Products'}
                </h3>
                <div className="border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                        <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'المنتج' : 'Product'}</th>
                        <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">{isRtl ? 'الكمية' : 'Qty'}</th>
                        <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">{isRtl ? 'السعر' : 'Price'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {order.items.map((item, index) => (
                        <tr key={index}>
                          <td className="p-4">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{item.productName}</p>
                          </td>
                          <td className="p-4 text-center">
                            <p className="text-sm font-bold text-slate-500">{item.quantity}</p>
                          </td>
                          <td className="p-4 text-right">
                            <p className="text-sm font-bold text-slate-900 dark:text-white">{formatCurrency(item.price * item.quantity)}</p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-50 dark:bg-slate-800/50">
                        <td colSpan={2} className="p-4 text-right">
                          <p className="text-sm font-black text-slate-900 dark:text-white">{isRtl ? 'المجموع الإجمالي' : 'Total Amount'}</p>
                        </td>
                        <td className="p-4 text-right">
                          <p className="text-lg font-black text-primary">{formatCurrency(order.totalPrice)}</p>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* Financial Summary */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <DollarSign className="w-4 h-4" />
                  {isRtl ? 'الملخص المالي' : 'Financial Summary'}
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'تكلفة الشحن' : 'Shipping'}</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{formatCurrency(order.shippingCost)}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'الإعلانات' : 'Ads'}</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{formatCurrency(order.adSpend || 0)}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'التغليف' : 'Packaging'}</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{formatCurrency(order.packagingCost || 0)}</p>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'أخرى' : 'Extra'}</p>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{formatCurrency(order.extraExpenses || 0)}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button 
                  onClick={onClose}
                  className="px-8 py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black text-sm hover:opacity-90 transition-all shadow-xl"
                >
                  {isRtl ? 'إغلاق' : 'Close'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default OrderViewModal;
