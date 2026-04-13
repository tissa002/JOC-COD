import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Truck, 
  Search, 
  MapPin, 
  Phone, 
  Clock, 
  ChevronRight, 
  ExternalLink,
  Package,
  User,
  Calendar,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useOffline } from '../hooks/useOffline';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';

const Tracking: React.FC = () => {
  const { orders, settings } = useOffline();
  const [searchTerm, setSearchTerm] = useState('');
  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  // Filter orders that are in transit
  const trackingOrders = useMemo(() => {
    const inTransitStatuses = ['Expédié', 'En cours de livraison', 'Shipped', 'Out for Delivery'];
    return orders.filter(order => 
      inTransitStatuses.includes(order.status) &&
      (order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
       order.phone.includes(searchTerm) ||
       order.trackingNumber?.toLowerCase().includes(searchTerm.toLowerCase()))
    ).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [orders, searchTerm]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Expédié':
      case 'Shipped':
        return 'bg-blue-500';
      case 'En cours de livraison':
      case 'Out for Delivery':
        return 'bg-amber-500';
      default:
        return 'bg-slate-500';
    }
  };

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-indigo-500 to-purple-600 p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <Truck className="w-8 h-8 text-indigo-500" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'تتبع الشحنات' : 'Shipment Tracking'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-500" />
              {isRtl ? 'متابعة الطلبيات في الطريق للعملاء' : 'Monitor orders on their way to customers'}
            </p>
          </div>
        </div>
        
        <div className="app-card border-none shadow-soft py-3 px-6 flex items-center gap-4 bg-white dark:bg-slate-900">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-500 shadow-sm">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{isRtl ? 'قيد التوصيل' : 'In Transit'}</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white leading-none tracking-tighter">{trackingOrders.length}</p>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="app-card border-none shadow-soft p-4 lg:p-6">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <Search className="w-5 h-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
          </div>
          <input 
            type="text" 
            placeholder={isRtl ? 'بحث برقم التتبع، اسم العميل، أو الهاتف...' : 'Search by tracking #, customer, or phone...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-14 py-4 rounded-[1.5rem] bg-slate-50 dark:bg-slate-800/50 border-transparent focus:bg-white dark:focus:bg-slate-800"
          />
        </div>
      </div>

      {/* Tracking List */}
      <div className="grid grid-cols-1 gap-6">
        {trackingOrders.map((order) => (
          <motion.div 
            key={order.id}
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="app-card border-none shadow-soft group hover:shadow-vibrant transition-all duration-500 p-0 overflow-hidden"
          >
            <div className="flex flex-col lg:flex-row">
              {/* Status Sidebar */}
              <div className={cn(
                "w-full lg:w-2 bg-slate-100 dark:bg-slate-800 transition-colors group-hover:bg-opacity-100",
                getStatusColor(order.status)
              )}></div>
              
              <div className="flex-1 p-6 lg:p-8">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <span className="px-4 py-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-black uppercase tracking-widest rounded-full border border-slate-200 dark:border-slate-700">
                        #{order.orderNumber}
                      </span>
                      <span className={cn(
                        "px-4 py-1.5 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-sm",
                        getStatusColor(order.status)
                      )}>
                        {order.status}
                      </span>
                    </div>
                    
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                      <User className="w-6 h-6 text-indigo-500" />
                      {order.customerName}
                    </h3>
                    
                    <div className="flex flex-wrap items-center gap-6 text-sm font-bold text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-indigo-500" />
                        {order.city}
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-4 h-4 text-indigo-500" />
                        {order.phone}
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-indigo-500" />
                        {format(new Date(order.date), 'PPP', { locale: isRtl ? ar : undefined })}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch lg:items-center gap-4">
                    <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-800 min-w-[240px]">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{isRtl ? 'رقم التتبع' : 'Tracking Number'}</p>
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-xl font-black text-slate-900 dark:text-white tracking-tighter font-mono">
                          {order.trackingNumber || (isRtl ? 'غير متوفر' : 'Not Available')}
                        </p>
                        {order.trackingNumber && (
                          <button className="p-2 bg-white dark:bg-slate-900 rounded-xl text-indigo-500 shadow-sm hover:scale-110 transition-transform">
                            <ExternalLink className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      <button className="btn-primary py-3 px-6 text-xs bg-indigo-500 hover:bg-indigo-600 shadow-indigo-500/20">
                        {isRtl ? 'تحديث الحالة' : 'Update Status'}
                      </button>
                      <button className="px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-2xl font-black text-xs hover:bg-slate-200 transition-all">
                        {isRtl ? 'تفاصيل الطلب' : 'Order Details'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-8 pt-8 border-t border-slate-100 dark:border-slate-800">
                  <div className="relative">
                    <div className="absolute top-1/2 left-0 w-full h-1 bg-slate-100 dark:bg-slate-800 -translate-y-1/2 rounded-full"></div>
                    <div className={cn(
                      "absolute top-1/2 left-0 h-1 -translate-y-1/2 rounded-full transition-all duration-1000",
                      getStatusColor(order.status),
                      order.status.includes('cours') || order.status.includes('Delivery') ? "w-2/3" : "w-1/3"
                    )}></div>
                    
                    <div className="relative flex justify-between">
                      <div className="flex flex-col items-center gap-2">
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center shadow-sm z-10",
                          "bg-indigo-500 text-white"
                        )}>
                          <Package className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'تم الشحن' : 'Shipped'}</span>
                      </div>
                      
                      <div className="flex flex-col items-center gap-2">
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center shadow-sm z-10",
                          order.status.includes('cours') || order.status.includes('Delivery') ? "bg-amber-500 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-400"
                        )}>
                          <Truck className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'قيد التوصيل' : 'Out for Delivery'}</span>
                      </div>
                      
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-400 flex items-center justify-center shadow-sm z-10">
                          <CheckCircle2 className="w-4 h-4" />
                        </div>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'تم التوصيل' : 'Delivered'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Empty State */}
      {trackingOrders.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-20 text-center shadow-soft">
          <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center text-slate-300 mx-auto mb-8">
            <Truck className="w-12 h-12" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">
            {isRtl ? 'لا توجد شحنات قيد التتبع' : 'No Shipments in Transit'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-bold max-w-md mx-auto text-lg leading-relaxed">
            {isRtl ? 'سيظهر هنا جميع الطلبيات التي تم شحنها ولم يتم توصيلها بعد.' : 'All orders that have been shipped but not yet delivered will appear here.'}
          </p>
        </div>
      )}
    </div>
  );
};

export default Tracking;
