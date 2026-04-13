import React from 'react';
import { motion } from 'motion/react';
import { 
  Edit2, 
  Trash2, 
  Image as ImageIcon, 
  Box 
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { formatCurrency } from '../../utils/format';
import { Product } from '../../types';

interface ProductCardProps {
  product: Product;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
  isRtl: boolean;
}

const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  onEdit,
  onDelete,
  isRtl
}) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="app-card border-none shadow-soft overflow-hidden group hover:shadow-vibrant transition-all duration-500 p-0 relative"
    >
      <div className="relative h-64 bg-slate-100 dark:bg-slate-800 overflow-hidden">
        {product.imageUrl ? (
          <img 
            src={product.imageUrl} 
            alt={product.name} 
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300">
            <ImageIcon className="w-16 h-16" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
        <div className="absolute top-4 right-4 flex flex-col gap-2 translate-x-12 group-hover:translate-x-0 transition-transform duration-300">
          <button 
            onClick={() => onEdit(product)}
            className="p-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl text-slate-600 dark:text-slate-300 shadow-xl hover:text-primary transition-all"
          >
            <Edit2 className="w-5 h-5" />
          </button>
          <button 
            onClick={() => onDelete(product.id)}
            className="p-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl text-rose-600 shadow-xl hover:bg-rose-50 transition-all"
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
        {product.stock <= (product.lowStockThreshold || 5) && (
          <div className="absolute top-4 left-4 px-4 py-1.5 bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg animate-pulse">
            {isRtl ? 'نقص المخزون' : 'Low Stock'}
          </div>
        )}
      </div>
      
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-black text-primary uppercase tracking-widest bg-primary/5 dark:bg-primary/10 px-3 py-1.5 rounded-xl border border-primary/10">
            {product.category || (isRtl ? 'عام' : 'General')}
          </span>
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            SKU: {product.code || 'N/A'}
          </span>
        </div>
        <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 line-clamp-1 tracking-tight group-hover:text-primary transition-colors">{product.name}</h3>
        
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 group-hover:border-primary/20 transition-all shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'سعر البيع' : 'Selling Price'}</p>
            <p className="text-lg font-black text-slate-900 dark:text-white tracking-tighter">{formatCurrency(product.sellingPrice)}</p>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 group-hover:border-primary/20 transition-all shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'المخزون' : 'Stock'}</p>
            <p className={cn(
              "text-lg font-black tracking-tighter",
              product.stock <= (product.lowStockThreshold || 5) ? "text-rose-600" : "text-emerald-600"
            )}>
              {product.stock}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-2.5 h-2.5 rounded-full shadow-sm",
              product.active ? "bg-emerald-500 shadow-emerald-500/20" : "bg-slate-300 shadow-slate-300/20"
            )}></div>
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{product.active ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'غير نشط' : 'Inactive')}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Box className="w-4 h-4" />
            <span className="text-xs font-black">{product.wholesalePrice ? formatCurrency(product.wholesalePrice) : 'N/A'}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

export default ProductCard;
