import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  RotateCcw, 
  Trash2, 
  XCircle 
} from 'lucide-react';

interface BulkActionsBarProps {
  selectedCount: number;
  onStatusUpdate: () => void;
  onDelete: () => void;
  onDeselect: () => void;
  isRtl: boolean;
}

const BulkActionsBar: React.FC<BulkActionsBarProps> = ({
  selectedCount,
  onStatusUpdate,
  onDelete,
  onDeselect,
  isRtl
}) => {
  return (
    <AnimatePresence>
      {selectedCount > 0 && (
        <motion.div 
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 w-[90%] max-w-2xl"
        >
          <div className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-[2rem] p-4 shadow-2xl flex items-center justify-between gap-4 border border-white/10 dark:border-slate-200">
            <div className="flex items-center gap-4 px-4">
              <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white font-black shadow-lg shadow-primary/30 animate-pulse">
                {selectedCount}
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-60">{isRtl ? 'طلبات مختارة' : 'Orders Selected'}</p>
                <p className="text-base font-black tracking-tight">{isRtl ? 'إجراءات جماعية' : 'Bulk Actions'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={onStatusUpdate}
                className="flex items-center gap-2 px-6 py-4 bg-primary text-white rounded-2xl font-black text-sm hover:bg-primary/90 transition-all shadow-xl shadow-primary/20 active:scale-95"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isRtl ? 'تغيير الحالة' : 'Status'}</span>
              </button>
              <button 
                onClick={onDelete}
                className="flex items-center gap-2 px-6 py-4 bg-rose-500 text-white rounded-2xl font-black text-sm hover:bg-rose-600 transition-all shadow-xl shadow-rose-500/20 active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isRtl ? 'حذف' : 'Delete'}</span>
              </button>
              <div className="w-px h-10 bg-white/10 dark:bg-slate-200 mx-1"></div>
              <button 
                onClick={onDeselect}
                className="p-4 hover:bg-white/10 dark:hover:bg-slate-100 rounded-2xl transition-all group"
                title={isRtl ? 'إلغاء التحديد' : 'Deselect All'}
              >
                <XCircle className="w-6 h-6 text-slate-400 group-hover:text-rose-500 transition-colors" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BulkActionsBar;
