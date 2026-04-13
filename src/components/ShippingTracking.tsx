import React, { useState, useMemo } from 'react';
import { 
  Truck, 
  Search, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Package,
  MapPin,
  Phone,
  Filter,
  ArrowRight,
  ChevronRight,
  Save,
  Loader2,
  Users,
  TrendingUp,
  TrendingDown,
  Calendar,
  MessageSquare
} from 'lucide-react';
import { cn, toDate } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { Order, StoreSettings } from '../types';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { toast } from 'sonner';

interface ShippingTrackingProps {
  orders: Order[];
  settings: StoreSettings | null;
  isRtl: boolean;
}

export default function ShippingTracking({ orders, settings, isRtl }: ShippingTrackingProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'shipped' | 'delivered' | 'returned'>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'orders' | 'customers'>('orders');
  const [customerSearch, setCustomerSearch] = useState('');

  const customerStats = useMemo(() => {
    const customerMap = new Map<string, {
      name: string;
      phone: string;
      orders: any[];
      delivered: number;
      returned: number;
      cancelled: number;
      total: number;
      reliability: number;
    }>();

    orders.forEach(order => {
      const phone = order.phone;
      if (!customerMap.has(phone)) {
        customerMap.set(phone, {
          name: order.customerName,
          phone: order.phone,
          orders: [],
          delivered: 0,
          returned: 0,
          cancelled: 0,
          total: 0,
          reliability: 0
        });
      }

      const stats = customerMap.get(phone)!;
      stats.orders.push(order);
      stats.total += 1;
      if (order.status === 'Livrée') stats.delivered += 1;
      if (order.status === 'Retournée' || order.status === 'Refuse') stats.returned += 1;
      if (order.status === 'Annulé') stats.cancelled += 1;
      
      stats.reliability = Math.round((stats.delivered / stats.total) * 100);
    });

    let result = Array.from(customerMap.values());
    if (customerSearch) {
      const lowerSearch = customerSearch.toLowerCase();
      result = result.filter(c => 
        c.name.toLowerCase().includes(lowerSearch) || 
        c.phone.includes(customerSearch)
      );
    }

    return result.sort((a, b) => b.total - a.total);
  }, [orders, customerSearch]);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const matchesSearch = 
        order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || 
        order.orderNumber.includes(searchTerm) ||
        order.phone.includes(searchTerm);
      
      const matchesFilter = 
        filter === 'all' || 
        (filter === 'shipped' && order.status === 'Expedée') ||
        (filter === 'delivered' && order.status === 'Livrée') ||
        (filter === 'returned' && order.status === 'Retournée');

      return matchesSearch && matchesFilter;
    });
  }, [orders, searchTerm, filter]);

  const handleUpdateTracking = async (orderId: string, trackingNumber: string, shippingCompanyId: string) => {
    setUpdatingOrderId(orderId);
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, {
        trackingNumber,
        shippingCompanyId,
        updatedAt: new Date().toISOString()
      });
      toast.success(isRtl ? 'تم تحديث معلومات التتبع' : 'Tracking info updated');
    } catch (error) {
      console.error('Update tracking error:', error);
      toast.error(isRtl ? 'فشل التحديث' : 'Update failed');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const getTrackingLink = (order: Order) => {
    if (!order.trackingNumber || !order.shippingCompanyId) return null;
    
    const company = settings?.shippingCompanies?.find(c => c.id === order.shippingCompanyId);
    if (!company) return null;

    // Example deep links for Moroccan companies
    if (company.name.toLowerCase().includes('cathedis')) {
      return `https://cathedis.ma/tracking/${order.trackingNumber}`;
    }
    if (company.name.toLowerCase().includes('ozit')) {
      return `https://ozit.ma/track/${order.trackingNumber}`;
    }
    if (company.name.toLowerCase().includes('lux')) {
      return `https://lux.ma/tracking?num=${order.trackingNumber}`;
    }
    
    return null;
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-4", isRtl ? "flex-row-reverse" : "")}>
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3">
            <Truck className="w-8 h-8 text-blue-600" />
            {isRtl ? 'تتبع الشحنات والعملاء' : 'Shipment & Customer Tracking'}
          </h1>
          <p className="text-slate-500 font-medium mt-1">
            {isRtl ? 'إدارة ومتابعة وضعية الطلبات وموثوقية العملاء' : 'Manage and track order status and customer reliability'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className={cn("flex bg-white dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm w-fit", isRtl ? "flex-row-reverse" : "")}>
        <button
          onClick={() => setActiveTab('orders')}
          className={cn(
            "px-6 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2",
            activeTab === 'orders' 
              ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
              : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          )}
        >
          <Truck className="w-4 h-4" />
          {isRtl ? 'تتبع الطلبيات' : 'Order Tracking'}
        </button>
        <button
          onClick={() => setActiveTab('customers')}
          className={cn(
            "px-6 py-2.5 rounded-xl text-sm font-black transition-all flex items-center gap-2",
            activeTab === 'customers' 
              ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
              : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          )}
        >
          <Users className="w-4 h-4" />
          {isRtl ? 'تتبع العملاء' : 'Customer Tracking'}
        </button>
      </div>

      {activeTab === 'orders' ? (
        <>
          {/* Filters & Search */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className={cn("flex flex-col md:flex-row gap-4", isRtl ? "flex-row-reverse" : "")}>
              <div className="relative flex-1">
                <Search className={cn("absolute top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400", isRtl ? "right-4" : "left-4")} />
                <input 
                  type="text"
                  placeholder={isRtl ? 'البحث برقم الطلب، الاسم، أو الهاتف...' : 'Search by order #, name, or phone...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={cn(
                    "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 focus:ring-2 focus:ring-blue-500 transition-all font-medium",
                    isRtl ? "pr-12 pl-4 text-right" : "pl-12 pr-4"
                  )}
                />
              </div>
              <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                {(['all', 'shipped', 'delivered', 'returned'] as const).map((f) => (
                  <button 
                    key={f}
                    onClick={() => setFilter(f)}
                    className={cn(
                      "px-4 py-2 text-xs font-bold rounded-xl transition-all",
                      filter === f ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" : "bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    )}
                  >
                    {isRtl ? (f === 'all' ? 'الكل' : f === 'shipped' ? 'تم الشحن' : f === 'delivered' ? 'تم التوصيل' : 'مرتجع') : f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Orders List */}
          <div className="grid grid-cols-1 gap-4">
            <AnimatePresence mode="popLayout">
              {filteredOrders.map((order) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  key={order.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden group hover:border-blue-500/50 transition-all"
                >
                  <div className={cn("p-6 flex flex-col md:flex-row items-start md:items-center gap-6", isRtl ? "md:flex-row-reverse" : "")}>
                    {/* Order Info */}
                    <div className={cn("flex-1 min-w-0", isRtl ? "text-right" : "text-left")}>
                      <div className={cn("flex items-center gap-2 mb-2", isRtl ? "flex-row-reverse" : "")}>
                        <span className="text-xs font-black text-blue-600 bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded-lg">
                          #{order.orderNumber}
                        </span>
                        <span className={cn(
                          "px-2 py-1 rounded-lg text-[10px] font-black uppercase",
                          order.status === 'Livrée' ? "bg-emerald-100 text-emerald-600" :
                          order.status === 'Expedée' ? "bg-purple-100 text-purple-600" : "bg-slate-100 text-slate-600"
                        )}>
                          {order.status}
                        </span>
                      </div>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white truncate">{order.customerName}</h3>
                      <div className={cn("flex items-center gap-4 mt-1 text-xs text-slate-500 font-bold", isRtl ? "flex-row-reverse" : "")}>
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {order.city}</span>
                        <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {order.phone}</span>
                      </div>
                    </div>

                    {/* Tracking Input & Timeline */}
                    <div className={cn("flex flex-col lg:flex-row items-start lg:items-center gap-6 w-full md:w-auto", isRtl ? "lg:flex-row-reverse" : "")}>
                      {/* Timeline Visualization */}
                      <div className="flex items-center gap-0.5 min-w-[140px]">
                        {[
                          { id: 'Attendre', icon: Clock, color: 'bg-slate-200 text-slate-400', activeColor: 'bg-blue-500 text-white' },
                          { id: 'Confirmé', icon: CheckCircle2, color: 'bg-slate-200 text-slate-400', activeColor: 'bg-blue-600 text-white' },
                          { id: 'Expedée', icon: Truck, color: 'bg-slate-200 text-slate-400', activeColor: 'bg-purple-600 text-white' },
                          { id: 'Livrée', icon: Package, color: 'bg-slate-200 text-slate-400', activeColor: 'bg-emerald-600 text-white' }
                        ].map((step, idx, arr) => {
                          const isPast = arr.findIndex(s => s.id === order.status) >= idx;
                          const isActive = order.status === step.id;
                          const Icon = step.icon;
                          
                          return (
                            <React.Fragment key={step.id}>
                              <div 
                                className={cn(
                                  "w-8 h-8 rounded-full flex items-center justify-center transition-all duration-500 shadow-sm",
                                  isPast ? step.activeColor : step.color,
                                  isActive && "ring-4 ring-blue-500/20 scale-110"
                                )}
                                title={step.id}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              {idx < arr.length - 1 && (
                                <div className={cn(
                                  "h-1 w-4 transition-all duration-700",
                                  isPast && arr.findIndex(s => s.id === order.status) > idx ? "bg-blue-500" : "bg-slate-100 dark:bg-slate-800"
                                )} />
                              )}
                            </React.Fragment>
                          );
                        })}
                      </div>

                      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-4 w-full lg:w-auto">
                        <div className="space-y-1 w-full sm:w-40">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                            {isRtl ? 'شركة الشحن' : 'Shipping Company'}
                          </label>
                          <select 
                            value={order.shippingCompanyId || ''}
                            onChange={(e) => handleUpdateTracking(order.id, order.trackingNumber || '', e.target.value)}
                            className={cn(
                              "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-2 px-3 text-xs font-bold focus:ring-2 focus:ring-blue-500",
                              isRtl ? "text-right" : ""
                            )}
                          >
                            <option value="">{isRtl ? 'اختر الشركة' : 'Select Company'}</option>
                            {settings?.shippingCompanies?.map(c => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        </div>

                        <div className="space-y-1 w-full sm:w-40">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">
                            {isRtl ? 'رقم التتبع' : 'Tracking Number'}
                          </label>
                          <div className="relative">
                            <input 
                              type="text"
                              defaultValue={order.trackingNumber || ''}
                              onBlur={(e) => handleUpdateTracking(order.id, e.target.value, order.shippingCompanyId || '')}
                              placeholder={isRtl ? 'أدخل الرقم...' : 'Enter number...'}
                              className={cn(
                                "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-xl py-2 px-3 text-xs font-bold focus:ring-2 focus:ring-blue-500",
                                isRtl ? "text-right" : ""
                              )}
                            />
                            {updatingOrderId === order.id && (
                              <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                                <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
                              </div>
                            )}
                          </div>
                        </div>

                        {order.trackingNumber && order.shippingCompanyId && (
                          <div className="flex items-center gap-2">
                            {getTrackingLink(order) ? (
                              <a 
                                href={getTrackingLink(order)!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-all shadow-lg shadow-blue-500/20"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </a>
                            ) : (
                              <button 
                                onClick={() => toast.info(isRtl ? 'رابط التتبع غير متوفر لهذه الشركة' : 'Tracking link not available for this company')}
                                className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-xl"
                              >
                                <ExternalLink className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {filteredOrders.length === 0 && (
              <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 text-center">
                <Truck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-slate-500 font-bold">
                  {isRtl ? 'لا توجد شحنات مطابقة للبحث' : 'No shipments matching your search'}
                </p>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Customer Tracking View */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className={cn("flex flex-col md:flex-row gap-4", isRtl ? "flex-row-reverse" : "")}>
              <div className="relative flex-1">
                <Search className={cn("absolute top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400", isRtl ? "right-4" : "left-4")} />
                <input 
                  type="text"
                  placeholder={isRtl ? 'البحث عن عميل بالاسم أو الهاتف...' : 'Search customer by name or phone...'}
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  className={cn(
                    "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 focus:ring-2 focus:ring-blue-500 transition-all font-medium",
                    isRtl ? "pr-12 pl-4 text-right" : "pl-12 pr-4"
                  )}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {customerStats.map((customer) => (
                <motion.div
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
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
                          <p className="text-sm text-slate-500 font-bold">{customer.phone}</p>
                        </div>
                      </div>
                      <div className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter shadow-sm",
                        customer.reliability >= 80 ? "bg-emerald-500 text-white" :
                        customer.reliability >= 50 ? "bg-amber-500 text-white" : "bg-rose-500 text-white"
                      )}>
                        {customer.reliability}% {isRtl ? 'موثوقية' : 'Reliability'}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 mb-6">
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl text-center border border-emerald-100 dark:border-emerald-900/30">
                        <p className="text-[9px] font-black text-emerald-600 uppercase tracking-tighter mb-1">{isRtl ? 'تم التوصيل' : 'Delivered'}</p>
                        <p className="text-lg font-black text-emerald-700 dark:text-emerald-400">{customer.delivered}</p>
                      </div>
                      <div className="p-3 bg-rose-50 dark:bg-rose-900/20 rounded-2xl text-center border border-rose-100 dark:border-rose-900/30">
                        <p className="text-[9px] font-black text-rose-600 uppercase tracking-tighter mb-1">{isRtl ? 'مرتجع' : 'Returned'}</p>
                        <p className="text-lg font-black text-rose-700 dark:text-rose-400">{customer.returned}</p>
                      </div>
                      <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl text-center border border-slate-100 dark:border-slate-800">
                        <p className="text-[9px] font-black text-slate-500 uppercase tracking-tighter mb-1">{isRtl ? 'ملغي' : 'Cancelled'}</p>
                        <p className="text-lg font-black text-slate-700 dark:text-slate-400">{customer.cancelled}</p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className={cn("flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                        <h4 className={cn("text-[10px] font-black text-slate-500 uppercase tracking-widest", isRtl ? "text-right" : "")}>
                          {isRtl ? 'آخر الشحنات' : 'Recent Shipments'}
                        </h4>
                        <span className="text-[10px] font-bold text-slate-400">{customer.total} {isRtl ? 'طلبات إجمالية' : 'Total Orders'}</span>
                      </div>
                      <div className="space-y-2">
                        {customer.orders.slice(0, 3).map((order: any) => (
                          <div key={order.id} className={cn("flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors", isRtl ? "flex-row-reverse" : "")}>
                            <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                              <div className={cn(
                                "w-2 h-2 rounded-full shadow-sm",
                                order.status === 'Livrée' ? "bg-emerald-500" :
                                order.status === 'Retournée' || order.status === 'Refuse' ? "bg-rose-500" : "bg-amber-500"
                              )}></div>
                              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 truncate max-w-[120px]">
                                {order.items?.[0]?.productName || order.productName || (isRtl ? 'منتج غير معروف' : 'Unknown Product')}
                              </span>
                            </div>
                            <div className={cn("flex flex-col items-end", isRtl ? "items-start" : "items-end")}>
                              <span className="text-[10px] font-black text-slate-500">
                                {toDate(order.createdAt || order.date).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US')}
                              </span>
                              <span className="text-[9px] font-bold text-blue-600">#{order.orderNumber}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  );
}
