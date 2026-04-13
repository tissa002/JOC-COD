import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  XCircle, 
  ShoppingCart, 
  Calendar, 
  Package,
  ArrowLeft
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatCurrency } from '../../utils/format';
import { Customer, Order } from '../../types';

interface CustomerHistoryModalProps {
  customer: Customer | null;
  onClose: () => void;
  orders: Order[];
  isRtl: boolean;
}

const CustomerHistoryModal: React.FC<CustomerHistoryModalProps> = ({
  customer,
  onClose,
  orders,
  isRtl
}) => {
  if (!customer) return null;

  return (
    <AnimatePresence>
      {customer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white dark:bg-slate-900 w-full h-full md:h-auto md:max-w-3xl md:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col"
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
                  {isRtl ? 'سجل طلبات العميل' : 'Customer Order History'}
                </h2>
              </div>
              <button 
                onClick={onClose}
                className="p-3 bg-rose-50 dark:bg-rose-900/20 text-rose-500 hover:bg-rose-500 hover:text-white rounded-2xl transition-all shadow-sm"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6">
              <div className="flex items-center gap-4 p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-800">
                <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-primary/30">
                  {customer.name[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{customer.name}</h3>
                  <p className="text-xs font-bold text-slate-500">{customer.phone}</p>
                </div>
              </div>

              <div className="space-y-4">
                {orders.length > 0 ? (
                  orders.map((order) => (
                    <div key={order.id} className="p-6 bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 hover:border-primary/20 transition-all shadow-sm group">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors">
                            <ShoppingCart className="w-5 h-5" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-900 dark:text-white">#{order.orderNumber}</p>
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400">
                              <Calendar className="w-3 h-3" />
                              <span>{new Date(order.date).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US')}</span>
                            </div>
                          </div>
                        </div>
                        <div className={cn(
                          "px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest",
                          order.status === 'Livre' ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400" :
                          order.status === 'Retourner' ? "bg-rose-50 text-rose-600 dark:bg-rose-900/20 dark:text-rose-400" :
                          "bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400"
                        )}>
                          {order.status}
                        </div>
                      </div>

                      <div className="space-y-2">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                            <div className="flex items-center gap-2">
                              <Package className="w-3 h-3 text-slate-300" />
                              <span>{item.productName}</span>
                            </div>
                            <span>x{item.quantity}</span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 pt-4 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'المجموع' : 'Total'}</p>
                        <p className="text-base font-black text-primary">{formatCurrency(order.totalPrice)}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12">
                    <p className="text-slate-400 font-bold">{isRtl ? 'لا توجد طلبات سابقة' : 'No previous orders found'}</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default CustomerHistoryModal;
