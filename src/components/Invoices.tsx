import { useState, useEffect, useMemo } from 'react';
import { 
  FileText, 
  Download, 
  Search, 
  Eye, 
  Printer, 
  Trash2, 
  Calendar, 
  Plus,
  XCircle,
  Loader2,
  User,
  Phone,
  MapPin,
  DollarSign,
  Package
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, query, orderBy, deleteDoc, doc, getDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Order, StoreSettings } from '../types';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

import { generateInvoicePDF } from '../lib/invoice';

export default function Invoices({ language }: { language: 'ar' | 'en' }) {
  const isRtl = language === 'ar';
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [newInvoice, setNewInvoice] = useState({
    customerName: '',
    phone: '',
    city: '',
    address: '',
    totalPrice: 0,
    items: [{ productName: '', quantity: 1, price: 0 }]
  });

  useEffect(() => {
    if (!auth.currentUser) return;
    const unsubscribeSettings = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) setSettings(doc.data() as StoreSettings);
    });
    return () => unsubscribeSettings();
  }, [auth.currentUser]);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      setOrders(ordersData);
    });
    return () => unsubscribe();
  }, [auth.currentUser]);

  const statuses = useMemo(() => {
    if (!settings?.orderStatuses) return ['all', 'Livré', 'Expedié', 'Confirmé'];
    return ['all', ...settings.orderStatuses.map(s => s.id)];
  }, [settings]);

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.phone.includes(searchTerm);
    const matchesStatus = filterStatus === 'all' || order.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const generatePDF = (order: Order) => {
    generateInvoicePDF(order, settings);
    toast.success(isRtl ? 'تم تحميل الفاتورة' : 'Invoice downloaded');
  };

  const handleAddInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const orderNumber = `INV-${Date.now().toString().slice(-6)}`;
      const orderData = {
        ...newInvoice,
        orderNumber,
        status: 'Confirmé',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        totalQuantity: newInvoice.items.reduce((acc, item) => acc + item.quantity, 0),
        buyingPrice: 0,
        deliveryType: 'company',
        provider: '',
        shippingCost: 0
      };
      
      await addDoc(collection(db, 'orders'), orderData);
      toast.success(isRtl ? 'تم إضافة الفاتورة بنجاح' : 'Invoice added successfully');
      setIsModalOpen(false);
      setNewInvoice({
        customerName: '',
        phone: '',
        city: '',
        address: '',
        totalPrice: 0,
        items: [{ productName: '', quantity: 1, price: 0 }]
      });
    } catch (error) {
      console.error("Error adding invoice:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء إضافة الفاتورة' : 'Error adding invoice');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-8 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-4", isRtl ? "md:flex-row-reverse" : "")}>
        <div className={isRtl ? "text-right" : "text-left"}>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
            {isRtl ? 'إدارة الفواتير' : 'Invoice Management'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            {isRtl ? 'إصدار وتحميل فواتير العملاء' : 'Issue and download customer invoices'}
          </p>
        </div>
        <div className={cn("flex gap-3", isRtl ? "flex-row-reverse" : "")}>
          <div className="relative">
            <Search className={cn("absolute top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400", isRtl ? "right-3" : "left-3")} />
            <input
              type="text"
              placeholder={isRtl ? 'بحث عن فاتورة...' : 'Search invoices...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={cn(
                "pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 transition-all w-64",
                isRtl ? "pr-10 pl-4 text-right" : ""
              )}
            />
          </div>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20"
          >
            <Plus className="w-5 h-5" />
            <span>{isRtl ? 'فاتورة جديدة' : 'New Invoice'}</span>
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className={cn("flex flex-col md:flex-row gap-4", isRtl ? "md:flex-row-reverse" : "")}>
          <div className="flex bg-slate-50 dark:bg-slate-800/50 p-1 rounded-xl overflow-x-auto">
            {statuses.map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={cn(
                  "px-4 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap",
                  filterStatus === status 
                    ? "bg-white dark:bg-slate-700 text-blue-600 shadow-sm" 
                    : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                )}
              >
                {status === 'all' ? (isRtl ? 'الكل' : 'All') :
                 settings?.orderStatuses?.find(s => s.id === status) ? (isRtl ? settings.orderStatuses.find(s => s.id === status)?.labelAr : settings.orderStatuses.find(s => s.id === status)?.label) :
                 status}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className={cn("bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800", isRtl ? "text-right" : "")}>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">{isRtl ? 'رقم الفاتورة' : 'Invoice #'}</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">{isRtl ? 'العميل' : 'Customer'}</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">{isRtl ? 'التاريخ' : 'Date'}</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">{isRtl ? 'المبلغ' : 'Amount'}</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">{isRtl ? 'الحالة' : 'Status'}</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">{isRtl ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredOrders.map((order) => (
                <tr key={order.id} className={cn("hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors", isRtl ? "text-right" : "")}>
                  <td className="px-6 py-4 text-sm font-mono text-slate-500">{order.orderNumber}</td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{order.customerName}</div>
                    <div className="text-xs text-slate-500">{order.phone}</div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-sm font-black text-blue-600">{order.totalPrice} MAD</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-xs font-bold",
                      order.status === 'Livrée' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                      order.status === 'Expedée' ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
                      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400"
                    )}>
                      {settings?.orderStatuses?.find(s => s.id === order.status) ? (isRtl ? settings.orderStatuses.find(s => s.id === order.status)?.labelAr : settings.orderStatuses.find(s => s.id === order.status)?.label) : order.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => generatePDF(order)}
                        className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all"
                        title={isRtl ? 'تحميل PDF' : 'Download PDF'}
                      >
                        <Download className="w-5 h-5" />
                      </button>
                      <button 
                        className="p-2 text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
                        title={isRtl ? 'عرض' : 'View'}
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Invoice Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border dark:border-slate-800"
            >
              <div className={cn("p-6 border-b dark:border-slate-800 flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {isRtl ? 'إنشاء فاتورة جديدة' : 'Create New Invoice'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600">
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleAddInvoice} className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-xs font-bold text-slate-500 uppercase block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'اسم العميل' : 'Customer Name'}
                    </label>
                    <div className="relative">
                      <User className={cn("absolute top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400", isRtl ? "right-3" : "left-3")} />
                      <input 
                        required
                        value={newInvoice.customerName}
                        onChange={(e) => setNewInvoice({...newInvoice, customerName: e.target.value})}
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-10 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-xs font-bold text-slate-500 uppercase block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'رقم الهاتف' : 'Phone Number'}
                    </label>
                    <div className="relative">
                      <Phone className={cn("absolute top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400", isRtl ? "right-3" : "left-3")} />
                      <input 
                        required
                        value={newInvoice.phone}
                        onChange={(e) => setNewInvoice({...newInvoice, phone: e.target.value})}
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-10 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-xs font-bold text-slate-500 uppercase block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'المدينة' : 'City'}
                    </label>
                    <div className="relative">
                      <MapPin className={cn("absolute top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400", isRtl ? "right-3" : "left-3")} />
                      <input 
                        required
                        value={newInvoice.city}
                        onChange={(e) => setNewInvoice({...newInvoice, city: e.target.value})}
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-10 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-xs font-bold text-slate-500 uppercase block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'العنوان' : 'Address'}
                    </label>
                    <input 
                      value={newInvoice.address}
                      onChange={(e) => setNewInvoice({...newInvoice, address: e.target.value})}
                      className={cn("w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 text-sm outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className={cn("flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">{isRtl ? 'المنتجات' : 'Items'}</h4>
                    <button 
                      type="button"
                      onClick={() => setNewInvoice({...newInvoice, items: [...newInvoice.items, { productName: '', quantity: 1, price: 0 }]})}
                      className="text-xs font-bold text-blue-600 hover:underline"
                    >
                      {isRtl ? '+ إضافة منتج' : '+ Add Item'}
                    </button>
                  </div>
                  
                  {newInvoice.items.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-3 items-end bg-slate-50 dark:bg-slate-800/50 p-3 rounded-xl">
                      <div className="col-span-6 space-y-1">
                        <label className={cn("text-[10px] font-bold text-slate-400 uppercase", isRtl ? "text-right block" : "")}>{isRtl ? 'المنتج' : 'Product'}</label>
                        <input 
                          required
                          value={item.productName}
                          onChange={(e) => {
                            const newItems = [...newInvoice.items];
                            newItems[index].productName = e.target.value;
                            setNewInvoice({...newInvoice, items: newItems});
                          }}
                          className={cn("w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg py-1.5 px-3 text-xs outline-none", isRtl ? "text-right" : "")}
                        />
                      </div>
                      <div className="col-span-2 space-y-1">
                        <label className={cn("text-[10px] font-bold text-slate-400 uppercase", isRtl ? "text-right block" : "")}>{isRtl ? 'الكمية' : 'Qty'}</label>
                        <input 
                          type="number"
                          required
                          value={item.quantity}
                          onChange={(e) => {
                            const newItems = [...newInvoice.items];
                            newItems[index].quantity = parseInt(e.target.value) || 0;
                            const total = newItems.reduce((acc, i) => acc + (i.quantity * i.price), 0);
                            setNewInvoice({...newInvoice, items: newItems, totalPrice: total});
                          }}
                          className={cn("w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg py-1.5 px-3 text-xs outline-none", isRtl ? "text-right" : "")}
                        />
                      </div>
                      <div className="col-span-3 space-y-1">
                        <label className={cn("text-[10px] font-bold text-slate-400 uppercase", isRtl ? "text-right block" : "")}>{isRtl ? 'السعر' : 'Price'}</label>
                        <input 
                          type="number"
                          required
                          value={item.price}
                          onChange={(e) => {
                            const newItems = [...newInvoice.items];
                            newItems[index].price = parseFloat(e.target.value) || 0;
                            const total = newItems.reduce((acc, i) => acc + (i.quantity * i.price), 0);
                            setNewInvoice({...newInvoice, items: newItems, totalPrice: total});
                          }}
                          className={cn("w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg py-1.5 px-3 text-xs outline-none", isRtl ? "text-right" : "")}
                        />
                      </div>
                      <div className="col-span-1 flex justify-center">
                        <button 
                          type="button"
                          onClick={() => {
                            const newItems = newInvoice.items.filter((_, i) => i !== index);
                            const total = newItems.reduce((acc, i) => acc + (i.quantity * i.price), 0);
                            setNewInvoice({...newInvoice, items: newItems, totalPrice: total});
                          }}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className={cn("flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl", isRtl ? "flex-row-reverse" : "")}>
                  <span className="text-sm font-bold text-slate-600 dark:text-slate-400">{isRtl ? 'المجموع الإجمالي' : 'Total Amount'}</span>
                  <span className="text-2xl font-black text-blue-600">{newInvoice.totalPrice} MAD</span>
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                    {isRtl ? 'إضافة الفاتورة' : 'Add Invoice'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
