import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { XCircle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { OrderStatusConfig } from '../../types';

interface BulkStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  statuses: OrderStatusConfig[];
  bulkStatus: string;
  onBulkStatusChange: (status: string) => void;
  onUpdate: () => void;
  isRtl: boolean;
}

const BulkStatusModal: React.FC<BulkStatusModalProps> = ({
  isOpen,
  onClose,
  statuses,
  bulkStatus,
  onBulkStatusChange,
  onUpdate,
  isRtl
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                {isRtl ? 'تحديث الحالة جماعياً' : 'Bulk Status Update'}
              </h2>
              <button 
                onClick={onClose}
                className="p-2 hover:bg-white dark:hover:bg-slate-800 rounded-xl transition-all"
              >
                <XCircle className="w-6 h-6 text-slate-400" />
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">
                  {isRtl ? 'اختر الحالة الجديدة' : 'Select New Status'}
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {statuses.map((status) => (
                    <button
                      key={status.id}
                      onClick={() => onBulkStatusChange(status.id)}
                      className={cn(
                        "flex items-center justify-between p-4 rounded-2xl border-2 transition-all font-bold text-sm",
                        bulkStatus === status.id 
                          ? "border-primary bg-primary/5 text-primary shadow-lg shadow-primary/10" 
                          : "border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-primary/20"
                      )}
                    >
                      <span>{isRtl ? status.labelAr : status.label}</span>
                      <div className="w-4 h-4 rounded-full" style={{ backgroundColor: status.color }}></div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-4 pt-4">
                <button 
                  onClick={onClose}
                  className="flex-1 py-4 text-sm font-black text-slate-500 hover:text-slate-700 transition-all"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button 
                  onClick={onUpdate}
                  disabled={!bulkStatus}
                  className="flex-1 btn-primary py-4 px-8 text-sm shadow-vibrant disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRtl ? 'تحديث الكل' : 'Update All'}
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default BulkStatusModal;
