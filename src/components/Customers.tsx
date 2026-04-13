import React, { useState, useMemo } from 'react';
import { 
  Users, 
  Search, 
  Phone, 
  MessageCircle, 
  ShoppingBag, 
  MapPin, 
  Calendar,
  ChevronRight,
  Filter,
  ArrowUpDown,
  MoreVertical,
  ExternalLink,
  Edit2,
  Trash2,
  TrendingUp as TrendingUpIcon,
  ShoppingBag as ShoppingBagIcon,
  DollarSign,
  UserCheck,
  X,
  Loader2,
  Save
} from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../firebase';
import { doc, deleteDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';
import { OrderStatus } from '../types';

interface Customer {
  id: string;
  name: string;
  phone: string;
  city: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  lastOrderDate: any;
  orders: any[];
  reliability: number;
  totalItems: number;
}

interface CustomersProps {
  orders: any[];
  isRtl: boolean;
}

export default function Customers({ orders, isRtl }: CustomersProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [sortBy, setSortBy] = useState<'spent' | 'orders' | 'name'>('spent');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [editingOrder, setEditingOrder] = useState<any | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const customers = useMemo(() => {
    const customerMap = new Map<string, Customer>();

    orders.forEach(order => {
      const phone = order.phone;
      if (!customerMap.has(phone)) {
        customerMap.set(phone, {
          id: phone,
          name: order.customerName,
          phone: order.phone,
          city: order.city,
          address: order.address,
          totalOrders: 0,
          totalSpent: 0,
          totalItems: 0,
          lastOrderDate: order.createdAt || order.date,
          orders: [],
          reliability: 0
        });
      }

      const customer = customerMap.get(phone)!;
      customer.totalOrders += 1;
      customer.totalSpent += Number(order.totalPrice) || 0;
      
      // Calculate items in this order
      const orderItemsCount = order.items?.reduce((sum: number, item: any) => sum + (Number(item.quantity) || 0), 0) || Number(order.quantity) || 0;
      customer.totalItems += orderItemsCount;
      
      customer.orders.push(order);
      
      const deliveredOrders = customer.orders.filter(o => o.status === 'Livrée').length;
      customer.reliability = Math.round((deliveredOrders / customer.totalOrders) * 100);

      const currentDate = new Date(order.createdAt || order.date);
      const lastDate = new Date(customer.lastOrderDate);
      if (currentDate > lastDate) {
        customer.lastOrderDate = order.createdAt || order.date;
        customer.name = order.customerName; // Update to latest name used
        customer.city = order.city;
        customer.address = order.address;
      }
    });

    let result = Array.from(customerMap.values());

    // Search
    if (searchTerm) {
      const lowerSearch = searchTerm.toLowerCase();
      result = result.filter(c => 
        c.name.toLowerCase().includes(lowerSearch) || 
        c.phone.includes(searchTerm) ||
        c.city.toLowerCase().includes(lowerSearch)
      );
    }

    // Sort
    result.sort((a, b) => {
      let valA: any = a[sortBy === 'spent' ? 'totalSpent' : sortBy === 'orders' ? 'totalOrders' : 'name'];
      let valB: any = b[sortBy === 'spent' ? 'totalSpent' : sortBy === 'orders' ? 'totalOrders' : 'name'];
      
      if (typeof valA === 'string') {
        return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortOrder === 'asc' ? valA - valB : valB - valA;
    });

    return result;
  }, [orders, searchTerm, sortBy, sortOrder]);

  const stats = useMemo(() => {
    const totalSpent = customers.reduce((sum, c) => sum + c.totalSpent, 0);
    const totalOrders = customers.reduce((sum, c) => sum + c.totalOrders, 0);
    const avgSpent = customers.length > 0 ? totalSpent / customers.length : 0;
    const topCustomer = customers.length > 0 ? customers[0] : null;

    return {
      totalCustomers: customers.length,
      totalSpent,
      totalOrders,
      avgSpent,
      topCustomer
    };
  }, [customers]);

  const handleDeleteOrder = async (orderId: string) => {
    if (!window.confirm(isRtl ? 'هل أنت متأكد من حذف هذا الطلب؟' : 'Are you sure you want to delete this order?')) return;
    try {
      await deleteDoc(doc(db, 'orders', orderId));
      toast.success(isRtl ? 'تم حذف الطلب بنجاح' : 'Order deleted successfully');
    } catch (error) {
      toast.error(isRtl ? 'حدث خطأ أثناء الحذف' : 'Error deleting order');
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { 
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      toast.success(isRtl ? 'تم تحديث الحالة بنجاح' : 'Status updated successfully');
    } catch (error) {
      toast.error(isRtl ? 'حدث خطأ أثناء التحديث' : 'Error updating status');
    }
  };

  const handleUpdateOrder = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingOrder) return;
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    
    const updatedData = {
      customerName: formData.get('customerName') as string,
      phone: formData.get('phone') as string,
      city: formData.get('city') as string,
      address: formData.get('address') as string,
      status: formData.get('status') as OrderStatus,
      totalPrice: parseFloat(formData.get('totalPrice') as string) || 0,
      updatedAt: serverTimestamp()
    };

    try {
      await updateDoc(doc(db, 'orders', editingOrder.id), updatedData);
      toast.success(isRtl ? 'تم تحديث الطلب بنجاح' : 'Order updated successfully');
      setEditingOrder(null);
    } catch (error) {
      toast.error(isRtl ? 'حدث خطأ أثناء التحديث' : 'Error updating order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateCustomer = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingCustomer) return;
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    
    const newName = formData.get('name') as string;
    const newCity = formData.get('city') as string;
    const newAddress = formData.get('address') as string;

    try {
      // Update all orders for this customer (since customer data is derived from orders)
      const customerOrders = orders.filter(o => o.phone === editingCustomer.phone);
      const updatePromises = customerOrders.map(order => 
        updateDoc(doc(db, 'orders', order.id), {
          customerName: newName,
          city: newCity,
          address: newAddress,
          updatedAt: serverTimestamp()
        })
      );

      await Promise.all(updatePromises);
      toast.success(isRtl ? 'تم تحديث بيانات العميل بنجاح' : 'Customer updated successfully');
      setEditingCustomer(null);
      if (selectedCustomer?.phone === editingCustomer.phone) {
        setSelectedCustomer({ ...selectedCustomer, name: newName, city: newCity, address: newAddress });
      }
    } catch (error) {
      console.error("Error updating customer:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء التحديث' : 'Error updating customer');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWhatsApp = (customer: Customer) => {
    const message = isRtl 
      ? `مرحباً ${customer.name}، شكراً لتعاملك معنا. نود إخبارك بجديد عروضنا...`
      : `Hello ${customer.name}, thank you for shopping with us. We wanted to share our latest offers...`;
    window.open(`https://wa.me/${customer.phone.replace(/\s/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleCall = (phone: string) => {
    window.location.href = `tel:${phone}`;
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-4", isRtl ? "flex-row-reverse" : "")}>
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3">
            <Users className="w-8 h-8 text-blue-600" />
            {isRtl ? 'إدارة العملاء' : 'Customer Management'}
          </h1>
          <p className="text-slate-500 font-medium mt-1">
            {isRtl ? `لديك ${customers.length} عميل في قاعدة بياناتك` : `You have ${customers.length} customers in your database`}
          </p>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className="p-3 bg-blue-500/10 rounded-2xl">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div className={isRtl ? "text-right" : "text-left"}>
              <p className="text-xs font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'إجمالي العملاء' : 'Total Customers'}</p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">{stats.totalCustomers}</h3>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className="p-3 bg-emerald-500/10 rounded-2xl">
              <DollarSign className="w-6 h-6 text-emerald-600" />
            </div>
            <div className={isRtl ? "text-right" : "text-left"}>
              <p className="text-xs font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'متوسط الإنفاق' : 'Avg. Spent'}</p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">{Math.round(stats.avgSpent).toLocaleString()} MAD</h3>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className="p-3 bg-amber-500/10 rounded-2xl">
              <ShoppingBagIcon className="w-6 h-6 text-amber-600" />
            </div>
            <div className={isRtl ? "text-right" : "text-left"}>
              <p className="text-xs font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'إجمالي الطلبات' : 'Total Orders'}</p>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white">{stats.totalOrders}</h3>
            </div>
          </div>
        </div>
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className="p-3 bg-purple-500/10 rounded-2xl">
              <UserCheck className="w-6 h-6 text-purple-600" />
            </div>
            <div className={isRtl ? "text-right" : "text-left"}>
              <p className="text-xs font-black text-slate-500 uppercase tracking-widest">{isRtl ? 'أفضل عميل' : 'Top Customer'}</p>
              <h3 className="text-lg font-black text-slate-900 dark:text-white truncate max-w-[150px]">{stats.topCustomer?.name || '---'}</h3>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className={cn("flex flex-col md:flex-row gap-4", isRtl ? "flex-row-reverse" : "")}>
          <div className="relative flex-1">
            <Search className={cn("absolute top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400", isRtl ? "right-4" : "left-4")} />
            <input 
              type="text"
              placeholder={isRtl ? 'البحث بالاسم، الهاتف، أو المدينة...' : 'Search by name, phone, or city...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={cn(
                "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 focus:ring-2 focus:ring-blue-500 transition-all font-medium",
                isRtl ? "pr-12 pl-4 text-right" : "pl-12 pr-4"
              )}
            />
          </div>
          <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className={cn(
                "bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 focus:ring-2 focus:ring-blue-500 font-bold text-sm",
                isRtl ? "text-right" : ""
              )}
            >
              <option value="spent">{isRtl ? 'الأكثر إنفاقاً' : 'Top Spenders'}</option>
              <option value="orders">{isRtl ? 'الأكثر طلباً' : 'Most Orders'}</option>
              <option value="name">{isRtl ? 'الاسم' : 'Name'}</option>
            </select>
            <button 
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
            >
              <ArrowUpDown className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Customers List */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence mode="popLayout">
          {customers.map((customer) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={customer.phone}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden group hover:border-blue-500/50 transition-all"
            >
              <div className="p-6">
                <div className={cn("flex items-start justify-between mb-6", isRtl ? "flex-row-reverse" : "")}>
                  <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                    <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-600 text-xl font-black">
                      {customer.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className={isRtl ? "text-right" : "text-left"}>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white line-clamp-1">{customer.name}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <p className="text-sm text-slate-500 font-bold flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {customer.phone}
                        </p>
                        <div className={cn(
                          "px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tighter",
                          customer.reliability >= 80 ? "bg-emerald-100 text-emerald-600" :
                          customer.reliability >= 50 ? "bg-amber-100 text-amber-600" : "bg-rose-100 text-rose-600"
                        )}>
                          {customer.reliability}% {isRtl ? 'موثوقية' : 'Reliability'}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                    <button 
                      onClick={() => setEditingCustomer(customer)}
                      className="p-2 text-slate-400 hover:text-blue-600 transition-all"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-slate-600 transition-all">
                      <MoreVertical className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 mb-6">
                  <div className={cn("p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl", isRtl ? "text-right" : "")}>
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">
                      {isRtl ? 'الطلبات' : 'Orders'}
                    </p>
                    <p className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5 justify-end">
                      {customer.totalOrders}
                      <ShoppingBag className="w-3.5 h-3.5 text-blue-500" />
                    </p>
                  </div>
                  <div className={cn("p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl", isRtl ? "text-right" : "")}>
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">
                      {isRtl ? 'المنتجات' : 'Items'}
                    </p>
                    <p className="text-base font-black text-slate-900 dark:text-white flex items-center gap-1.5 justify-end">
                      {customer.totalItems}
                      <ShoppingBagIcon className="w-3.5 h-3.5 text-amber-500" />
                    </p>
                  </div>
                  <div className={cn("p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl", isRtl ? "text-right" : "")}>
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-wider mb-1">
                      {isRtl ? 'الإنفاق' : 'Spent'}
                    </p>
                    <p className="text-base font-black text-emerald-600 flex items-center gap-1 justify-end">
                      {customer.totalSpent}
                      <span className="text-[9px]">MAD</span>
                    </p>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <div className={cn("flex items-center gap-2 text-xs text-slate-500 font-bold", isRtl ? "flex-row-reverse" : "")}>
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>{customer.city} - {customer.address}</span>
                  </div>
                  <div className={cn("flex items-center gap-2 text-xs text-slate-500 font-bold", isRtl ? "flex-row-reverse" : "")}>
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>{isRtl ? 'آخر طلب:' : 'Last order:'} {new Date(customer.lastOrderDate).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button 
                    onClick={() => handleWhatsApp(customer)}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {isRtl ? 'واتساب' : 'WhatsApp'}
                  </button>
                  <button 
                    onClick={() => handleCall(customer.phone)}
                    className="flex-1 bg-blue-500 hover:bg-blue-600 text-white py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-500/20"
                  >
                    <Phone className="w-4 h-4" />
                    {isRtl ? 'اتصال' : 'Call'}
                  </button>
                  <button 
                    onClick={() => setSelectedCustomer(customer)}
                    className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-600 rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    <ChevronRight className={cn("w-5 h-5", isRtl ? "rotate-180" : "")} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Customer Details Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden"
          >
            <div className="p-6 border-b dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                {isRtl ? 'تفاصيل العميل' : 'Customer Details'}
              </h2>
              <button 
                onClick={() => setSelectedCustomer(null)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
              >
                <ChevronRight className="w-6 h-6 rotate-90" />
              </button>
            </div>
            
            <div className="p-6 max-h-[70vh] overflow-y-auto">
              <div className={cn("flex flex-col md:flex-row gap-8 mb-8", isRtl ? "md:flex-row-reverse" : "")}>
                <div className="w-24 h-24 rounded-3xl bg-blue-500/10 flex items-center justify-center text-blue-600 text-3xl font-black shrink-0 mx-auto md:mx-0">
                  {selectedCustomer.name.substring(0, 2).toUpperCase()}
                </div>
                <div className={cn("flex-1 text-center md:text-left", isRtl ? "md:text-right" : "")}>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white">{selectedCustomer.name}</h3>
                  <p className="text-slate-500 font-bold mt-1">{selectedCustomer.phone}</p>
                  <div className={cn("flex flex-wrap gap-2 mt-4 justify-center md:justify-start", isRtl ? "md:justify-end" : "")}>
                    <span className="px-3 py-1 bg-blue-100 text-blue-600 rounded-full text-[10px] font-black uppercase">
                      {selectedCustomer.totalOrders} {isRtl ? 'طلبات' : 'Orders'}
                    </span>
                    <span className="px-3 py-1 bg-amber-100 text-amber-600 rounded-full text-[10px] font-black uppercase">
                      {selectedCustomer.totalItems} {isRtl ? 'منتجات' : 'Items'}
                    </span>
                    <span className="px-3 py-1 bg-emerald-100 text-emerald-600 rounded-full text-[10px] font-black uppercase">
                      {selectedCustomer.totalSpent} MAD
                    </span>
                  </div>
                </div>
              </div>

              <h4 className={cn("text-sm font-black text-slate-900 dark:text-white mb-4 uppercase tracking-widest", isRtl ? "text-right" : "")}>
                {isRtl ? 'سجل الطلبات' : 'Order History'}
              </h4>
              <div className="space-y-4">
                {selectedCustomer.orders.sort((a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime()).map((order) => (
                  <div key={order.id} className={cn("p-5 bg-slate-50 dark:bg-slate-800 rounded-3xl flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:bg-slate-100 dark:hover:bg-slate-700 transition-all border border-transparent hover:border-blue-500/20", isRtl ? "md:flex-row-reverse" : "")}>
                    <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                      <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 flex items-center justify-center font-black text-xs shadow-sm border border-slate-100 dark:border-slate-800">
                        #{order.orderNumber?.slice(-4)}
                      </div>
                      <div className={isRtl ? "text-right" : "text-left"}>
                        <p className="text-sm font-black text-slate-900 dark:text-white">{order.items[0]?.productName || order.productName}</p>
                        <p className="text-[10px] text-slate-500 font-black uppercase tracking-tighter">{new Date(order.createdAt || order.date).toLocaleDateString()} • {order.city}</p>
                      </div>
                    </div>
                    <div className={cn("flex items-center justify-between md:justify-end gap-4", isRtl ? "flex-row-reverse" : "")}>
                      <div className="flex flex-col items-end">
                        <select 
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                          className={cn(
                            "px-3 py-1 rounded-xl text-[9px] font-black uppercase border-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition-all",
                            order.status === 'Livrée' ? "bg-emerald-500 text-white" : 
                            order.status === 'Annulé' ? "bg-slate-500 text-white" :
                            order.status === 'Confirmé' ? "bg-blue-500 text-white" : "bg-amber-500 text-white"
                          )}
                        >
                          <option value="Attendre">{isRtl ? 'قيد الانتظار' : 'Pending'}</option>
                          <option value="Confirmé">{isRtl ? 'تم التأكيد' : 'Confirmed'}</option>
                          <option value="Expedée">{isRtl ? 'تم الشحن' : 'Shipped'}</option>
                          <option value="Livrée">{isRtl ? 'تم التوصيل' : 'Delivered'}</option>
                          <option value="Annulé">{isRtl ? 'ملغي' : 'Cancelled'}</option>
                          <option value="Retournée">{isRtl ? 'مرتجع' : 'Returned'}</option>
                          <option value="Refuse">{isRtl ? 'مرفوض' : 'Refused'}</option>
                        </select>
                        <p className="text-sm font-black text-slate-900 dark:text-white mt-1">{order.totalPrice} MAD</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setEditingOrder(order)}
                          className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl transition-all"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleDeleteOrder(order.id)}
                          className="p-2.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-xl transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
          >
            <form onSubmit={handleUpdateOrder}>
              <div className="p-6 border-b dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  {isRtl ? 'تعديل الطلب' : 'Edit Order'}
                </h2>
                <button 
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'اسم العميل' : 'Customer Name'}
                    </label>
                    <input 
                      name="customerName"
                      defaultValue={editingOrder.customerName}
                      required
                      className={cn("w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'رقم الهاتف' : 'Phone'}
                    </label>
                    <input 
                      name="phone"
                      defaultValue={editingOrder.phone}
                      required
                      className={cn("w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'المدينة' : 'City'}
                    </label>
                    <input 
                      name="city"
                      defaultValue={editingOrder.city}
                      required
                      className={cn("w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'المبلغ الإجمالي' : 'Total Price'}
                    </label>
                    <input 
                      name="totalPrice"
                      type="number"
                      defaultValue={editingOrder.totalPrice}
                      required
                      className={cn("w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'العنوان' : 'Address'}
                  </label>
                  <textarea 
                    name="address"
                    defaultValue={editingOrder.address}
                    rows={2}
                    className={cn("w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500 resize-none", isRtl ? "text-right" : "")}
                  />
                </div>

                <div className="space-y-2">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'الحالة' : 'Status'}
                  </label>
                  <select 
                    name="status"
                    defaultValue={editingOrder.status}
                    className={cn("w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                  >
                    <option value="Attendre">{isRtl ? 'قيد الانتظار' : 'Pending'}</option>
                    <option value="Confirmé">{isRtl ? 'تم التأكيد' : 'Confirmed'}</option>
                    <option value="Expedée">{isRtl ? 'تم الشحن' : 'Shipped'}</option>
                    <option value="Livrée">{isRtl ? 'تم التوصيل' : 'Delivered'}</option>
                    <option value="Annulé">{isRtl ? 'ملغي' : 'Cancelled'}</option>
                    <option value="Retournée">{isRtl ? 'مرتجع' : 'Returned'}</option>
                    <option value="Refuse">{isRtl ? 'مرفوض' : 'Refused'}</option>
                  </select>
                </div>
              </div>

              <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="flex-1 py-3 px-4 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-bold rounded-2xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 transition-all"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  {isRtl ? 'حفظ التغييرات' : 'Save Changes'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
          >
            <form onSubmit={handleUpdateCustomer}>
              <div className="p-6 border-b dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  {isRtl ? 'تعديل بيانات العميل' : 'Edit Customer'}
                </h2>
                <button 
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-6 space-y-4">
                <div className="space-y-2">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'اسم العميل' : 'Customer Name'}
                  </label>
                  <input 
                    name="name"
                    defaultValue={editingCustomer.name}
                    required
                    className={cn("w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'المدينة' : 'City'}
                    </label>
                    <input 
                      name="city"
                      defaultValue={editingCustomer.city}
                      required
                      className={cn("w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'رقم الهاتف (للقراءة فقط)' : 'Phone (Read Only)'}
                    </label>
                    <input 
                      value={editingCustomer.phone}
                      readOnly
                      className={cn("w-full bg-slate-100 dark:bg-slate-800/50 border-none rounded-2xl py-3 px-4 text-sm font-bold text-slate-500 cursor-not-allowed", isRtl ? "text-right" : "")}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'العنوان' : 'Address'}
                  </label>
                  <textarea 
                    name="address"
                    defaultValue={editingCustomer.address}
                    rows={3}
                    className={cn("w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-blue-500 resize-none", isRtl ? "text-right" : "")}
                  />
                </div>
              </div>

              <div className="p-6 bg-slate-50 dark:bg-slate-800/50 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setEditingCustomer(null)}
                  className="flex-1 py-3 px-4 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 font-bold rounded-2xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 transition-all"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  {isRtl ? 'حفظ التغييرات' : 'Save Changes'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
