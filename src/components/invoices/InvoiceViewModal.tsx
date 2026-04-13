import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  XCircle, 
  Download, 
  Printer, 
  Share2 
} from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { cn } from '../../lib/utils';
import { formatCurrency } from '../../utils/format';
import { Invoice } from '../../types';

interface InvoiceViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  isRtl: boolean;
  storeSettings: any;
  onDownload: (invoice: Invoice) => void;
}

const InvoiceViewModal: React.FC<InvoiceViewModalProps> = ({
  isOpen,
  onClose,
  invoice,
  isRtl,
  storeSettings,
  onDownload
}) => {
  if (!invoice) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="bg-white dark:bg-slate-900 w-full max-w-4xl h-full md:h-auto md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[2.5rem] shadow-2xl"
          >
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md z-10">
              <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                {isRtl ? 'عرض' : 'View'} {invoice.type === 'quote' ? (isRtl ? 'عرض السعر' : 'Quote') : (isRtl ? 'الفاتورة' : 'Invoice')}
              </h2>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => onDownload(invoice)}
                  className="p-2 bg-primary/10 text-primary rounded-xl hover:bg-primary hover:text-white transition-all"
                  title={isRtl ? 'تحميل' : 'Download'}
                >
                  <Download className="w-5 h-5" />
                </button>
                <button 
                  className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-xl hover:text-primary transition-all"
                  title={isRtl ? 'طباعة' : 'Print'}
                >
                  <Printer className="w-5 h-5" />
                </button>
                <button 
                  className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-xl hover:text-primary transition-all"
                  title={isRtl ? 'مشاركة' : 'Share'}
                >
                  <Share2 className="w-5 h-5" />
                </button>
                <button 
                  onClick={onClose}
                  className="p-2 text-slate-400 hover:text-rose-500 transition-all"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="p-10">
              <div className="bg-white p-10 rounded-3xl border border-slate-100 shadow-sm text-slate-900" style={{ direction: isRtl ? 'rtl' : 'ltr' }}>
                <div className="flex justify-between items-start mb-12">
                  <div className="flex-1">
                    {(invoice.logo || storeSettings?.logo) && (
                      <img 
                        src={invoice.logo || storeSettings?.logo} 
                        alt="Logo" 
                        className="max-h-20 max-w-[200px] mb-4 object-contain" 
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <h1 className="text-2xl font-black tracking-tight">{storeSettings?.name || 'JOC COD'}</h1>
                    <p className="text-sm text-slate-500 mt-1 max-w-xs">{storeSettings?.address}</p>
                    <p className="text-sm text-slate-500">{storeSettings?.phone}</p>
                  </div>
                  <div className={cn("text-right flex-1", isRtl ? 'text-left' : 'text-right')}>
                    <h2 className="text-4xl font-black text-primary tracking-tighter mb-2">
                      {invoice.type === 'quote' ? (isRtl ? 'عرض سعر' : 'QUOTE') : (isRtl ? 'فاتورة' : 'INVOICE')}
                    </h2>
                    <div className="space-y-1">
                      <p className="text-lg font-black tracking-tight">#{invoice.invoiceNumber}</p>
                      <p className="text-sm text-slate-500">
                        {isRtl ? 'التاريخ' : 'Date'}: {format(new Date(invoice.date), 'PPP', { locale: isRtl ? ar : undefined })}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-10 mb-12">
                  <div className="bg-slate-50 p-6 rounded-2xl">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                      {isRtl ? 'إلى' : 'BILL TO'}
                    </h3>
                    <p className="text-lg font-black">{invoice.customerName}</p>
                    <p className="text-sm text-slate-500 mt-1">{invoice.customerPhone}</p>
                    <p className="text-sm text-slate-500">{invoice.customerAddress}, {invoice.customerCity}</p>
                  </div>
                  {invoice.dueDate && (
                    <div className="bg-slate-50 p-6 rounded-2xl">
                      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                        {isRtl ? 'تاريخ الاستحقاق' : 'DUE DATE'}
                      </h3>
                      <p className="text-lg font-black">
                        {format(new Date(invoice.dueDate), 'PPP', { locale: isRtl ? ar : undefined })}
                      </p>
                    </div>
                  )}
                </div>

                <table className="w-full mb-12">
                  <thead>
                    <tr className="border-b-2 border-slate-100">
                      <th className={cn("py-4 text-xs font-black text-slate-400 uppercase tracking-widest", isRtl ? 'text-right' : 'text-left')}>{isRtl ? 'المنتج' : 'PRODUCT'}</th>
                      <th className="py-4 text-center text-xs font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الكمية' : 'QTY'}</th>
                      <th className="py-4 text-center text-xs font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'السعر' : 'PRICE'}</th>
                      <th className={cn("py-4 text-xs font-black text-slate-400 uppercase tracking-widest", isRtl ? 'text-left' : 'text-right')}>{isRtl ? 'المجموع' : 'TOTAL'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {invoice.items.map((item, i) => (
                      <tr key={i}>
                        <td className="py-4 text-sm font-bold">{item.productName}</td>
                        <td className="py-4 text-center text-sm">{item.quantity}</td>
                        <td className="py-4 text-center text-sm">{formatCurrency(item.price)}</td>
                        <td className={cn("py-4 text-sm font-black", isRtl ? 'text-left' : 'text-right')}>{formatCurrency(item.price * item.quantity)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="flex justify-end">
                  <div className="w-64 space-y-3">
                    <div className="flex justify-between text-sm text-slate-500">
                      <span>{isRtl ? 'المجموع الفرعي' : 'Subtotal'}</span>
                      <span className="font-bold">{formatCurrency(invoice.totalAmount)}</span>
                    </div>
                    <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                      <span className="text-lg font-black">{isRtl ? 'الإجمالي' : 'TOTAL'}</span>
                      <span className="text-2xl font-black text-primary tracking-tighter">{formatCurrency(invoice.totalAmount)}</span>
                    </div>
                  </div>
                </div>

                {invoice.notes && (
                  <div className="mt-12 p-6 bg-slate-50 rounded-2xl">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                      {isRtl ? 'ملاحظات' : 'NOTES'}
                    </h4>
                    <p className="text-sm text-slate-500">{invoice.notes}</p>
                  </div>
                )}

                <div className="mt-16 pt-8 border-t border-slate-50 text-center">
                  <p className="text-sm font-black text-slate-300 uppercase tracking-widest">{isRtl ? 'شكراً لتعاملكم معنا!' : 'Thank you for your business!'}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default InvoiceViewModal;
