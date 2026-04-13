import React from 'react';
import { Search } from 'lucide-react';
import { cn } from '../../lib/utils';
import { OrderStatusConfig } from '../../types';

interface OrderFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  statuses: OrderStatusConfig[];
  isRtl: boolean;
}

const OrderFilters: React.FC<OrderFiltersProps> = ({
  searchTerm,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  statuses,
  isRtl
}) => {
  return (
    <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder={isRtl ? 'البحث بالاسم، الهاتف، رقم الطلب، أو التتبع...' : 'Search by name, phone, order ID, tracking...'}
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className={cn(
              "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-2.5 pl-11 pr-4 text-sm font-bold focus:ring-2 focus:ring-primary transition-all",
              isRtl ? "text-right" : ""
            )}
          />
        </div>
        
        <div className="flex items-center gap-2 overflow-x-auto pb-2 lg:pb-0 scrollbar-hide">
          <button 
            onClick={() => onStatusFilterChange('all')}
            className={cn(
              "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all",
              statusFilter === 'all' 
                ? "bg-primary text-white" 
                : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
            )}
          >
            {isRtl ? 'الكل' : 'All'}
          </button>
          {statuses.map((status) => (
            <button
              key={status.id}
              onClick={() => onStatusFilterChange(status.id)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all",
                statusFilter === status.id 
                  ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900" 
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
              )}
            >
              {isRtl ? status.labelAr : status.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OrderFilters;
