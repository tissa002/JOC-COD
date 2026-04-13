import React from 'react';
import { motion } from 'motion/react';
import { 
  FileCheck, 
  FileQuestion, 
  User, 
  Calendar, 
  Eye, 
  Download, 
  Edit2, 
  Trash2 
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '../../lib/utils';
import { formatCurrency } from '../../utils/format';
import { Invoice } from '../../types';

interface InvoiceCardProps {
  invoice: Invoice;
  isRtl: boolean;
  onView: (invoice: Invoice) => void;
  onDownload: (invoice: Invoice) => void;
  onEdit: (invoice: Invoice) => void;
  onDelete: (id: string) => void;
}

const InvoiceCard: React.FC<InvoiceCardProps> = React.memo(({
  invoice,
  isRtl,
  onView,
  onDownload,
  onEdit,
  onDelete
}) => {
  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="app-card border-none shadow-soft group hover:shadow-vibrant transition-all p-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className={cn(
            "w-14 h-14 rounded-2xl flex items-center justify-center transition-all",
            invoice.type === 'quote' ? "bg-blue-50 text-blue-500 dark:bg-blue-900/20" : "bg-amber-50 text-amber-500 dark:bg-amber-900/20"
          )}>
            {invoice.type === 'quote' ? <FileQuestion className="w-6 h-6" /> : <FileCheck className="w-6 h-6" />}
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="text-lg font-black text-slate-900 dark:text-white tracking-tight">#{invoice.invoiceNumber}</span>
              <span className={cn(
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                invoice.type === 'quote' ? "bg-blue-100 text-blue-600 dark:bg-blue-900/40" : "bg-amber-100 text-amber-600 dark:bg-amber-900/40"
              )}>
                {isRtl ? (invoice.type === 'quote' ? 'عرض سعر' : 'فاتورة') : invoice.type}
              </span>
              <div className={cn(
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                invoice.status === 'paid' ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20" : 
                invoice.status === 'unpaid' ? "bg-amber-50 text-amber-600 dark:bg-amber-900/20" :
                "bg-slate-50 text-slate-400 dark:bg-slate-800"
              )}>
                {isRtl ? (invoice.status === 'paid' ? 'مدفوعة' : invoice.status === 'unpaid' ? 'غير مدفوعة' : 'مسودة') : invoice.status}
              </div>
              {invoice.priority && (
                <div className={cn(
                  "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                  invoice.priority === 'high' ? "bg-rose-500/10 text-rose-500 border border-rose-500/20" :
                  invoice.priority === 'medium' ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" :
                  "bg-slate-500/10 text-slate-500 border border-slate-500/20"
                )}>
                  {isRtl ? (
                    invoice.priority === 'high' ? 'عالي' : 
                    invoice.priority === 'medium' ? 'متوسط' : 'منخفض'
                  ) : invoice.priority}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-400">
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                {invoice.customerName}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {format(new Date(invoice.date), 'PPP', { locale: isRtl ? ar : undefined })}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-8">
          <div className="text-right">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{isRtl ? 'المبلغ الإجمالي' : 'Total Amount'}</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">{formatCurrency(invoice.totalAmount)}</p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => onView(invoice)}
              className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-primary hover:bg-primary/10 transition-all"
              title={isRtl ? 'عرض' : 'View'}
            >
              <Eye className="w-5 h-5" />
            </button>
            <button 
              onClick={() => onDownload(invoice)}
              className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-primary hover:bg-primary/10 transition-all"
              title={isRtl ? 'تحميل PDF' : 'Download PDF'}
            >
              <Download className="w-5 h-5" />
            </button>
            <button 
              onClick={() => onEdit(invoice)}
              className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-primary hover:bg-primary/10 transition-all"
              title={isRtl ? 'تعديل' : 'Edit'}
            >
              <Edit2 className="w-5 h-5" />
            </button>
            <button 
              onClick={() => onDelete(invoice.id)}
              className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all"
              title={isRtl ? 'حذف' : 'Delete'}
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

export default InvoiceCard;
