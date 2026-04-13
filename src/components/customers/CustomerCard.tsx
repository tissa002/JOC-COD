import React from 'react';
import { motion } from 'motion/react';
import { 
  Phone, 
  MessageCircle, 
  MapPin, 
  Star, 
  History,
  Edit2,
  Trash2
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatCurrency } from '../../utils/format';
import { Customer, Order } from '../../types';

interface CustomerCardProps {
  customer: Customer;
  score: number;
  customerOrders: Order[];
  onEdit: (customer: Customer) => void;
  onDelete: (id: string) => void;
  onViewHistory: (customer: Customer) => void;
  isRtl: boolean;
}

const CustomerCard: React.FC<CustomerCardProps> = React.memo(({
  customer,
  score,
  customerOrders,
  onEdit,
  onDelete,
  onViewHistory,
  isRtl
}) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="app-card border-none shadow-soft group hover:shadow-vibrant transition-all duration-500 relative overflow-hidden p-0"
    >
      <div className="absolute -right-4 -top-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all"></div>
      
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-primary/30 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500">
            {customer.name[0].toUpperCase()}
          </div>
          <div className="flex flex-col gap-2 items-end">
            <div className={cn(
              "px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-sm border",
              score >= 80 ? "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-900/30" :
              score >= 50 ? "bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-900/30" :
              "bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-900/20 dark:text-rose-400 dark:border-rose-900/30"
            )}>
              <Star className="w-3 h-3 fill-current" />
              {score}% {isRtl ? 'موثوقية' : 'Reliability'}
            </div>
            <div className="flex items-center gap-1">
              <button 
                onClick={() => onEdit(customer)}
                className="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-all"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button 
                onClick={() => onDelete(customer.id)}
                className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <h3 className="text-xl font-black text-slate-900 dark:text-white mb-1 line-clamp-1 tracking-tighter group-hover:text-primary transition-colors">{customer.name}</h3>
        <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 mb-6 uppercase tracking-widest">
          <MapPin className="w-3.5 h-3.5 text-primary" />
          <span>{customer.city || (isRtl ? 'مدينة غير معروفة' : 'Unknown City')}</span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 group-hover:border-primary/20 transition-all shadow-sm">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'الطلبيات' : 'Orders'}</p>
            <p className="text-lg font-black text-slate-900 dark:text-white tracking-tighter">{customerOrders.length}</p>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 group-hover:border-primary/20 transition-all shadow-sm">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'إجمالي الإنفاق' : 'Total Spent'}</p>
            <p className="text-lg font-black text-slate-900 dark:text-white tracking-tighter">{formatCurrency(customerOrders.reduce((sum, o) => sum + o.totalPrice, 0))}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-3">
          <a 
            href={`tel:${customer.phone}`}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-black text-xs hover:bg-slate-200 transition-all shadow-sm"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{isRtl ? 'اتصال' : 'Call'}</span>
          </a>
          <a 
            href={`https://wa.me/${customer.phone.replace(/\D/g, '')}`}
            target="_blank"
            rel="noreferrer"
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-emerald-500 text-white rounded-xl font-black text-xs hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/25"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp</span>
          </a>
        </div>

        <button 
          onClick={() => onViewHistory(customer)}
          className="w-full flex items-center justify-center gap-2 py-3 bg-primary/5 dark:bg-primary/10 text-primary rounded-xl font-black text-xs hover:bg-primary hover:text-white transition-all border border-primary/10"
        >
          <History className="w-3.5 h-3.5" />
          <span>{isRtl ? 'سجل الطلبات' : 'Order History'}</span>
        </button>
      </div>
    </motion.div>
  );
});

export default CustomerCard;
