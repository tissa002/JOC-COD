import React, { useCallback } from 'react';
import { 
  FileText, 
  Search, 
  Plus, 
  Clock,
  XCircle
} from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
// @ts-ignore
import html2pdf from 'html2pdf.js';
import { useInvoices } from '../hooks/useInvoices';
import { Invoice } from '../types';

// Modular Components
import InvoiceCard from '../components/invoices/InvoiceCard';
import InvoiceModal from '../components/invoices/InvoiceModal';
import InvoiceViewModal from '../components/invoices/InvoiceViewModal';

const Invoices: React.FC = () => {
  const {
    invoices,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    isModalOpen,
    setIsModalOpen,
    editingInvoice,
    setEditingInvoice,
    viewingInvoice,
    setViewingInvoice,
    isViewModalOpen,
    setIsViewModalOpen,
    formData,
    setFormData,
    selectedProduct,
    setSelectedProduct,
    quantity,
    setQuantity,
    handleAddProduct,
    handleRemoveProduct,
    handleSubmit,
    resetForm,
    isRtl,
    storeSettings,
    products,
    deleteInvoice
  } = useInvoices();

  const generatePDF = useCallback(async (invoice: Invoice) => {
    const originalElement = document.getElementById(`invoice-template-${invoice.id}`);
    if (!originalElement) {
      toast.error(isRtl ? 'لم يتم العثور على قالب الفاتورة' : 'Invoice template not found');
      return;
    }

    const toastId = toast.loading(isRtl ? 'جاري تحضير الفاتورة...' : 'Preparing invoice...');

    try {
      // Create a temporary container for capture
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'fixed';
      tempContainer.style.left = '0';
      tempContainer.style.top = '0';
      tempContainer.style.width = '210mm';
      tempContainer.style.zIndex = '-9999';
      tempContainer.style.background = 'white';
      
      // Clone the template
      const clone = originalElement.cloneNode(true) as HTMLElement;
      clone.style.position = 'relative';
      clone.style.left = '0';
      clone.style.top = '0';
      clone.style.visibility = 'visible';
      clone.style.display = 'block';
      clone.style.opacity = '1';
      clone.style.transform = 'none';
      
      tempContainer.appendChild(clone);
      document.body.appendChild(tempContainer);

      // Ensure images are loaded in the clone
      const images = tempContainer.getElementsByTagName('img');
      const imagePromises = Array.from(images).map(img => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      });

      await Promise.all(imagePromises);
      // Small delay to ensure rendering is complete
      await new Promise(resolve => setTimeout(resolve, 800));

      const opt = {
        margin: 0,
        filename: `${invoice.type === 'quote' ? (isRtl ? 'عرض_سعر' : 'Quote') : (isRtl ? 'فاتورة' : 'Invoice')}-${invoice.invoiceNumber}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          useCORS: true, 
          allowTaint: true,
          logging: false,
          backgroundColor: '#ffffff',
          windowWidth: 1000
        },
        jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
      };

      await html2pdf().from(clone).set(opt).save();
      
      // Cleanup
      document.body.removeChild(tempContainer);
      
      toast.success(isRtl ? 'تم تحميل الفاتورة بنجاح' : 'Invoice downloaded successfully', { id: toastId });
    } catch (error) {
      console.error('PDF Generation Error:', error);
      toast.error(isRtl ? 'فشل تحميل الفاتورة' : 'Failed to download invoice', { id: toastId });
    }
  }, [isRtl]);

  const handleView = useCallback((inv: Invoice) => {
    setViewingInvoice(inv);
    setIsViewModalOpen(true);
  }, [setViewingInvoice, setIsViewModalOpen]);

  const handleEdit = useCallback((inv: Invoice) => {
    setEditingInvoice(inv);
    setFormData(inv);
    setIsModalOpen(true);
  }, [setEditingInvoice, setFormData, setIsModalOpen]);

  const handleDelete = useCallback((id: string) => {
    if (window.confirm(isRtl ? 'هل أنت متأكد من حذف هذه الفاتورة؟' : 'Are you sure you want to delete this invoice?')) {
      deleteInvoice(id);
    }
  }, [isRtl, deleteInvoice]);

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-amber-500 to-orange-600 p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <FileText className="w-8 h-8 text-amber-500" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'الفواتير والعروض' : 'Invoices & Quotes'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              {isRtl ? 'إدارة فواتير الطلبات وعروض الأسعار' : 'Manage order invoices and price quotes'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => { resetForm(); setEditingInvoice(null); setIsModalOpen(true); }}
            className="btn-primary py-4 px-8 text-sm shadow-vibrant"
          >
            <Plus className="w-5 h-5" />
            <span>{isRtl ? 'فاتورة جديدة' : 'New Invoice'}</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="app-card border-none shadow-soft p-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors" />
            <input 
              type="text" 
              placeholder={isRtl ? 'بحث برقم الفاتورة أو اسم العميل...' : 'Search by invoice # or customer name...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-12 py-4 rounded-2xl"
            />
          </div>
          <div className="flex items-center gap-3 overflow-x-auto pb-2 lg:pb-0 no-scrollbar">
            {(['all', 'paid', 'unpaid', 'draft'] as const).map((status) => (
              <button 
                key={status}
                onClick={() => setStatusFilter(status)}
                className={cn(
                  "px-6 py-3 rounded-xl text-xs font-black uppercase tracking-widest whitespace-nowrap transition-all border",
                  statusFilter === status ? "bg-primary text-white border-primary shadow-vibrant" : "bg-white dark:bg-slate-800 text-slate-400 border-slate-100 dark:border-slate-800"
                )}
              >
                {isRtl ? (status === 'all' ? 'الكل' : status === 'paid' ? 'مدفوعة' : status === 'unpaid' ? 'غير مدفوعة' : 'مسودة') : status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Invoices List */}
      <div className="grid grid-cols-1 gap-4">
        {invoices.map((invoice) => (
          <React.Fragment key={invoice.id}>
            <InvoiceCard 
              invoice={invoice}
              isRtl={isRtl}
              onView={handleView}
              onDownload={generatePDF}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
            
            {/* Hidden Invoice Template for PDF Generation */}
            <div 
              id={`invoice-template-${invoice.id}`} 
              style={{ 
                position: 'absolute', 
                left: '-9999px', 
                top: '0', 
                width: '210mm', 
                minHeight: '297mm',
                background: 'white', 
                color: '#1e293b',
                visibility: 'visible',
                display: 'block',
                zIndex: -1000,
                pointerEvents: 'none',
                opacity: 1
              }}
            >
              {/* Template content... same as before but simplified for readability here if needed, 
                  but I'll keep the full template from the original file to ensure PDF quality */}
              <div style={{ padding: '20mm', fontFamily: 'Arial, sans-serif', direction: isRtl ? 'rtl' : 'ltr', background: 'white' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '40px' }}>
                  <div style={{ flex: 1 }}>
                    {(invoice.logo || storeSettings?.logo) && (
                      <img 
                        src={invoice.logo || storeSettings?.logo} 
                        alt="Logo" 
                        style={{ maxHeight: '80px', maxWidth: '200px', marginBottom: '15px', display: 'block' }} 
                        crossOrigin="anonymous"
                      />
                    )}
                    <h1 style={{ fontSize: '24px', fontWeight: '900', margin: '0', color: '#1e293b' }}>{storeSettings?.name || 'JOC COD'}</h1>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '5px 0', maxWidth: '300px' }}>{storeSettings?.address}</p>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '0' }}>{storeSettings?.phone}</p>
                  </div>
                  <div style={{ textAlign: isRtl ? 'left' : 'right', flex: 1 }}>
                    <h2 style={{ fontSize: '36px', fontWeight: '900', color: '#4f46e5', margin: '0', letterSpacing: '-1px' }}>
                      {invoice.type === 'quote' ? (isRtl ? 'عرض سعر' : 'QUOTE') : (isRtl ? 'فاتورة' : 'INVOICE')}
                    </h2>
                    <div style={{ marginTop: '15px' }}>
                      <p style={{ fontSize: '14px', fontWeight: '900', margin: '0', color: '#1e293b' }}>#{invoice.invoiceNumber}</p>
                      <p style={{ fontSize: '12px', color: '#64748b', margin: '5px 0' }}>
                        {isRtl ? 'التاريخ' : 'Date'}: {new Date(invoice.date).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US', { dateStyle: 'full' })}
                      </p>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', marginBottom: '40px' }}>
                  <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px' }}>
                    <h3 style={{ fontSize: '10px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '10px' }}>
                      {isRtl ? 'إلى' : 'BILL TO'}
                    </h3>
                    <p style={{ fontSize: '16px', fontWeight: '900', margin: '0' }}>{invoice.customerName}</p>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '5px 0' }}>{invoice.customerPhone}</p>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '0' }}>{invoice.customerAddress}, {invoice.customerCity}</p>
                  </div>
                  {invoice.dueDate && (
                    <div style={{ background: '#f8fafc', padding: '20px', borderRadius: '12px' }}>
                      <h3 style={{ fontSize: '10px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '10px' }}>
                        {isRtl ? 'تاريخ الاستحقاق' : 'DUE DATE'}
                      </h3>
                      <p style={{ fontSize: '16px', fontWeight: '900', margin: '0' }}>
                        {new Date(invoice.dueDate).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US', { dateStyle: 'full' })}
                      </p>
                    </div>
                  )}
                </div>

                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '40px' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                      <th style={{ textAlign: isRtl ? 'right' : 'left', padding: '12px', fontSize: '12px', fontWeight: '900', color: '#64748b' }}>{isRtl ? 'المنتج' : 'PRODUCT'}</th>
                      <th style={{ textAlign: 'center', padding: '12px', fontSize: '12px', fontWeight: '900', color: '#64748b' }}>{isRtl ? 'الكمية' : 'QTY'}</th>
                      <th style={{ textAlign: 'center', padding: '12px', fontSize: '12px', fontWeight: '900', color: '#64748b' }}>{isRtl ? 'السعر' : 'PRICE'}</th>
                      <th style={{ textAlign: isRtl ? 'left' : 'right', padding: '12px', fontSize: '12px', fontWeight: '900', color: '#64748b' }}>{isRtl ? 'المجموع' : 'TOTAL'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '12px', fontSize: '14px', fontWeight: '700' }}>{item.productName}</td>
                        <td style={{ textAlign: 'center', padding: '12px', fontSize: '14px' }}>{item.quantity}</td>
                        <td style={{ textAlign: 'center', padding: '12px', fontSize: '14px' }}>{item.price} DH</td>
                        <td style={{ textAlign: isRtl ? 'left' : 'right', padding: '12px', fontSize: '14px', fontWeight: '700' }}>{item.price * item.quantity} DH</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <div style={{ width: '250px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid #f1f5f9' }}>
                      <span style={{ fontSize: '14px', color: '#64748b' }}>{isRtl ? 'المجموع الفرعي' : 'Subtotal'}</span>
                      <span style={{ fontSize: '14px', fontWeight: '700' }}>{invoice.totalAmount} DH</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '20px 0' }}>
                      <span style={{ fontSize: '18px', fontWeight: '900' }}>{isRtl ? 'الإجمالي' : 'TOTAL'}</span>
                      <span style={{ fontSize: '18px', fontWeight: '900', color: '#4f46e5' }}>{invoice.totalAmount} DH</span>
                    </div>
                  </div>
                </div>

                {invoice.notes && (
                  <div style={{ marginTop: '40px', padding: '20px', background: '#f8fafc', borderRadius: '12px' }}>
                    <h4 style={{ fontSize: '10px', fontWeight: '900', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '10px' }}>
                      {isRtl ? 'ملاحظات' : 'NOTES'}
                    </h4>
                    <p style={{ fontSize: '12px', color: '#64748b', margin: '0' }}>{invoice.notes}</p>
                  </div>
                )}

                <div style={{ marginTop: '60px', textAlign: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '20px' }}>
                  <p style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '700' }}>{isRtl ? 'شكراً لتعاملكم معنا!' : 'Thank you for your business!'}</p>
                </div>
              </div>
            </div>
          </React.Fragment>
        ))}

        {invoices.length === 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-20 text-center shadow-soft">
            <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center text-slate-300 mx-auto mb-8">
              <FileText className="w-12 h-12" />
            </div>
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">
              {isRtl ? 'لا توجد فواتير' : 'No Invoices Found'}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 font-bold max-w-md mx-auto text-lg leading-relaxed">
              {isRtl ? 'ابدأ بإنشاء أول فاتورة أو عرض سعر لعملائك.' : 'Start by creating your first invoice or price quote for your customers.'}
            </p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="mt-10 btn-primary py-4 px-10 text-sm shadow-vibrant"
            >
              <Plus className="w-5 h-5" />
              {isRtl ? 'فاتورة جديدة' : 'New Invoice'}
            </button>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <InvoiceModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingInvoice={editingInvoice}
        formData={formData}
        setFormData={setFormData}
        products={products}
        selectedProduct={selectedProduct}
        setSelectedProduct={setSelectedProduct}
        quantity={quantity}
        setQuantity={setQuantity}
        onAddProduct={handleAddProduct}
        onRemoveProduct={handleRemoveProduct}
        onSubmit={handleSubmit}
        isRtl={isRtl}
        storeSettings={storeSettings}
      />

      {/* View Modal */}
      <InvoiceViewModal 
        isOpen={isViewModalOpen}
        onClose={() => setIsViewModalOpen(false)}
        invoice={viewingInvoice}
        isRtl={isRtl}
        storeSettings={storeSettings}
        onDownload={generatePDF}
      />
    </div>
  );
};

export default Invoices;
