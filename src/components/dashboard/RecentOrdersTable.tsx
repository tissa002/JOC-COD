import React from 'react';
import { Clock } from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatCurrency } from '../../utils/format';
import { Order, OrderStatusConfig } from '../../types';

interface RecentOrdersTableProps {
  orders: Order[];
  customStatuses: OrderStatusConfig[];
  onViewAll: () => void;
  isRtl: boolean;
}

const RecentOrdersTable: React.FC<RecentOrdersTableProps> = React.memo(({
  orders,
  customStatuses,
  onViewAll,
  isRtl
}) => {
  return (
    <div className="col-span-12 lg:col-span-8 app-card border-none shadow-soft">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
            {isRtl ? 'آخر الطلبات' : 'Recent Orders'}
          </h3>
          <p className="text-slate-400 text-[10px] font-bold mt-0.5">{isRtl ? 'قائمة بآخر 5 طلبيات تم تسجيلها' : 'List of the last 5 orders registered'}</p>
        </div>
        <button 
          onClick={onViewAll}
          className="px-4 py-2 bg-primary/5 text-primary text-xs font-black rounded-xl hover:bg-primary/10 transition-all"
        >
          {isRtl ? 'عرض الكل' : 'View All'}
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="text-left border-b border-slate-100 dark:border-slate-800">
              <th className="pb-3 text-[9px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'الطلب' : 'Order'}</th>
              <th className="pb-3 text-[9px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'العميل' : 'Customer'}</th>
              <th className="pb-3 text-[9px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'المبلغ' : 'Amount'}</th>
              <th className="pb-3 text-[9px] font-black text-slate-400 uppercase tracking-widest px-2">{isRtl ? 'الحالة' : 'Status'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
            {orders.slice(0, 5).map((order) => (
              <tr key={order.id} className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all">
                <td className="py-4 px-2">
                  <div className="flex flex-col">
                    <span className="text-xs font-black text-slate-900 dark:text-white">#{order.orderNumber}</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <p className="text-[9px] font-bold text-slate-400 uppercase flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {new Date(order.date).toLocaleDateString()}
                      </p>
                      {order.priority && (
                        <div className={cn(
                          "w-1.5 h-1.5 rounded-full",
                          order.priority === 'high' ? "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)]" :
                          order.priority === 'medium' ? "bg-amber-500" : "bg-slate-400"
                        )} title={order.priority}></div>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-4 px-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{order.customerName}</span>
                  <p className="text-[9px] font-bold text-slate-400 mt-0.5">{order.phone}</p>
                </td>
                <td className="py-4 px-2">
                  <span className="text-xs font-black text-slate-900 dark:text-white">{formatCurrency(order.totalPrice)}</span>
                </td>
                <td className="py-4 px-2">
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-wider shadow-sm",
                    order.status === 'Livre' || order.status === 'Livrée' ? "bg-emerald-100 text-emerald-700 border border-emerald-200" :
                    order.status === 'Retourner' || order.status === 'Retournée' ? "bg-rose-100 text-rose-700 border border-rose-200" :
                    "bg-blue-100 text-blue-700 border border-blue-200"
                  )}>
                    {customStatuses.find(s => s.id === order.status)?.[isRtl ? 'labelAr' : 'label'] || order.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
});

export default RecentOrdersTable;
