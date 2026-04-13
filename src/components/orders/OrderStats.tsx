import React from 'react';
import { motion } from 'motion/react';
import { 
  ShoppingCart, 
  CheckCircle2, 
  Truck, 
  DollarSign 
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { Order } from '../../types';

interface OrderStatsProps {
  orders: Order[];
  isRtl: boolean;
}

const OrderStats: React.FC<OrderStatsProps> = ({ orders, isRtl }) => {
  const stats = [
    { label: isRtl ? 'طلبات جديدة' : 'New Orders', value: orders.filter(o => o.status === 'New order').length, icon: ShoppingCart, color: 'blue' },
    { label: isRtl ? 'تم التأكيد' : 'Confirmed', value: orders.filter(o => o.status === 'Confirmer').length, icon: CheckCircle2, color: 'emerald' },
    { label: isRtl ? 'تم الشحن' : 'Shipped', value: orders.filter(o => o.status === 'Expédié').length, icon: Truck, color: 'indigo' },
    { label: isRtl ? 'تم التوصيل' : 'Delivered', value: orders.filter(o => o.status === 'Livre').length, icon: DollarSign, color: 'green' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <motion.div 
          key={stat.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4"
        >
          <div className={cn(
            "w-10 h-10 rounded-xl flex items-center justify-center text-white",
            stat.color === 'blue' ? "bg-blue-500" :
            stat.color === 'emerald' ? "bg-emerald-500" :
            stat.color === 'indigo' ? "bg-indigo-500" :
            "bg-green-500"
          )}>
            <stat.icon className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{stat.label}</p>
            <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{stat.value}</h3>
          </div>
        </motion.div>
      ))}
    </div>
  );
};

export default OrderStats;
