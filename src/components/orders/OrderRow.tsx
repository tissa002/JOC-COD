import React from 'react';
import { 
  Edit2, 
  Trash2, 
  Eye, 
  Package,
  Phone
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatCurrency } from '../../utils/format';
import { Order, Product, OrderStatusConfig } from '../../types';

interface OrderRowProps {
  order: Order;
  product?: Product;
  statuses: OrderStatusConfig[];
  selected: boolean;
  onSelect: (id: string) => void;
  onStatusChange: (order: Order, newStatus: string) => void;
  onEdit: (order: Order) => void;
  onView: (order: Order) => void;
  onDelete: (id: string) => void;
  onUpdateTracking: (id: string, trackingNumber: string) => void;
  isRtl: boolean;
}

const OrderRow: React.FC<OrderRowProps> = React.memo(({
  order,
  product,
  statuses,
  selected,
  onSelect,
  onStatusChange,
  onEdit,
  onView,
  onDelete,
  onUpdateTracking,
  isRtl
}) => {
  const firstItem = order.items[0];

  return (
    <tr className={cn(
      "group hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-all",
      selected && "bg-primary/5 dark:bg-primary/10"
    )}>
      <td className="p-4">
        <input 
          type="checkbox" 
          checked={selected}
          onChange={() => onSelect(order.id)}
          className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary"
        />
      </td>
      <td className="p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-hidden flex-shrink-0 border border-slate-200 dark:border-slate-700">
            {product?.image ? (
              <img src={product.image} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <Package className="w-5 h-5 text-slate-400 m-2.5" />
            )}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[150px]">
              {firstItem?.productName || (isRtl ? 'منتج غير معروف' : 'Unknown Product')}
            </span>
            <span className="text-[10px] font-bold text-slate-500">
              Qty: {firstItem?.quantity || 0}
              {order.items.length > 1 && ` (+${order.items.length - 1})`}
            </span>
          </div>
        </div>
      </td>
      <td className="p-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1 group/edit">
            <span className="text-xs font-black text-slate-900 dark:text-white">#{order.orderNumber}</span>
            <button 
              onClick={() => onEdit(order)}
              className="opacity-0 group-hover/edit:opacity-100 p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded transition-all"
            >
              <Edit2 className="w-3 h-3 text-slate-400" />
            </button>
          </div>
          <div className="flex items-center gap-1 group/track">
            <input 
              type="text"
              defaultValue={order.trackingNumber || ''}
              placeholder={isRtl ? 'رقم التتبع' : 'Tracking #'}
              onBlur={(e) => {
                if (e.target.value !== order.trackingNumber) {
                  onUpdateTracking(order.id, e.target.value);
                }
              }}
              className="bg-transparent border-none p-0 text-[10px] font-bold text-slate-500 focus:ring-0 w-24 placeholder:text-slate-300"
            />
          </div>
        </div>
      </td>
      <td className="p-4">
        <div className="flex flex-col">
          <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{order.customerName}</span>
          <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
            <Phone className="w-3 h-3" />
            <span>{order.phone}</span>
          </div>
        </div>
      </td>
      <td className="p-4">
        <select 
          value={order.status}
          onChange={(e) => onStatusChange(order, e.target.value)}
          className={cn(
            "px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider border-none focus:ring-2 focus:ring-primary/20 cursor-pointer transition-all",
            order.status === 'Livre' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400" :
            order.status === 'Retourner' ? "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400" :
            order.status === 'Expédié' ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-400" :
            order.status === 'Confirmer' ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400" :
            "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
          )}
        >
          {statuses.map(s => (
            <option key={s.id} value={s.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
              {isRtl ? s.labelAr : s.label}
            </option>
          ))}
        </select>
      </td>
      <td className="p-4">
        <span className="text-sm font-black text-slate-900 dark:text-white">{formatCurrency(order.totalPrice)}</span>
      </td>
      <td className="p-4 text-right">
        <div className="flex items-center justify-end gap-1">
          <button 
            onClick={() => onView(order)}
            className="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-all"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button 
            onClick={() => onEdit(order)}
            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button 
            onClick={() => onDelete(order.id)}
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </td>
    </tr>
  );
});

export default OrderRow;
