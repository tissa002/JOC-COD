import React from 'react';
import { motion } from 'motion/react';
import { LucideIcon } from 'lucide-react';
import { cn } from '../../lib/utils';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color: string;
  today?: boolean;
  isRtl: boolean;
  index: number;
}

const StatCard: React.FC<StatCardProps> = React.memo(({
  label,
  value,
  icon: Icon,
  color,
  today,
  isRtl,
  index
}) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="col-span-12 md:col-span-6 lg:col-span-3 app-card group relative overflow-hidden border-none shadow-soft hover:shadow-vibrant transition-all duration-500"
    >
      <div className="absolute -right-6 -top-6 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-all duration-700"></div>
      <div className="flex items-center justify-between mb-4">
        <div className={cn(
          "w-12 h-12 rounded-xl flex items-center justify-center text-white transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 shadow-lg",
          color === 'blue' ? "bg-gradient-to-br from-blue-500 to-indigo-600 shadow-blue-500/30" :
          color === 'emerald' ? "bg-gradient-to-br from-emerald-400 to-teal-600 shadow-emerald-500/30" :
          color === 'indigo' ? "bg-gradient-to-br from-violet-500 to-purple-600 shadow-violet-500/30" :
          color === 'rose' ? "bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-500/30" :
          "bg-gradient-to-br from-amber-400 to-orange-600 shadow-amber-500/30"
        )}>
          <Icon className="w-6 h-6" />
        </div>
        {today && (
          <div className="px-2 py-1 bg-emerald-500/10 text-emerald-600 text-[8px] font-black rounded-lg uppercase tracking-wider">
            {isRtl ? 'اليوم' : 'Today'}
          </div>
        )}
      </div>
      <p className="text-slate-400 dark:text-slate-500 text-[9px] font-black uppercase tracking-[0.2em]">{label}</p>
      <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-1 tracking-tighter">{value}</h3>
    </motion.div>
  );
});

export default StatCard;
