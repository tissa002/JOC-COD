import React from 'react';
import { motion } from 'motion/react';
import { Package } from 'lucide-react';
import { cn } from '../../lib/utils';

interface TopProductsListProps {
  products: any[];
  isRtl: boolean;
}

const TopProductsList: React.FC<TopProductsListProps> = ({ products, isRtl }) => {
  return (
    <div className="col-span-12 lg:col-span-4 app-card border-none shadow-soft">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
          {isRtl ? 'الأكثر مبيعاً' : 'Top Products'}
        </h3>
        <Package className="w-5 h-5 text-primary/20" />
      </div>
      <div className="space-y-3">
        {products.map((product, i) => (
          <div key={product.name} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800/50 rounded-2xl group hover:bg-white dark:hover:bg-slate-800 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700 shadow-sm">
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shadow-md group-hover:scale-110 transition-transform",
              i === 0 ? "bg-amber-100 text-amber-600" : 
              i === 1 ? "bg-slate-200 text-slate-600" : 
              i === 2 ? "bg-orange-100 text-orange-600" : 
              "bg-white dark:bg-slate-900 text-slate-400"
            )}>
              {i + 1}
            </div>
            <div className="flex-1">
              <p className="text-xs font-black text-slate-900 dark:text-white line-clamp-1">{product.name}</p>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden shadow-inner">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (product.stock || 0) / 10)}%` }}
                  transition={{ duration: 1, delay: i * 0.1 }}
                  className="bg-gradient-to-r from-primary to-secondary h-full rounded-full" 
                ></motion.div>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-black text-slate-900 dark:text-white block">{product.stock}</span>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'قطعة' : 'pcs'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TopProductsList;
