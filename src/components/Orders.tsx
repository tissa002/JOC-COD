import { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  Search, 
  Filter, 
  Download, 
  MoreVertical, 
  Phone, 
  MapPin, 
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Truck,
  RotateCcw,
  AlertCircle,
  User,
  Edit2,
  Trash2,
  Loader2,
  Layers,
  TrendingUp,
  Package,
  Settings,
  X,
  FileText,
  MessageSquare,
  ChevronDown
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy, getDoc, limit, where, Timestamp } from 'firebase/firestore';
import { toast } from 'sonner';
import { db, auth } from '../firebase';
import { Order, OrderStatus, Product, StoreSettings } from '../types';
import { cn, toDate, calculateOrderProfit } from '../lib/utils';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

import { generateInvoicePDF } from '../lib/invoice';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      providerInfo: auth.currentUser?.providerData.map(p => ({
        providerId: p.providerId,
        displayName: p.displayName,
        email: p.email,
        photoUrl: p.photoURL
      })) || []
    }
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const MOROCCAN_CITIES = [
  'Casablanca', 'Rabat', 'Marrakech', 'Fes', 'Tangier', 'Agadir', 'Meknes', 'Oujda', 'Kenitra', 'Tetouan', 'Safi', 'Mohammedia', 'Khouribga', 'El Jadida', 'Beni Mellal', 'Nador', 'Taza', 'Settat', 'Ksar El Kebir', 'Larache', 'Guelmim', 'Khemisset', 'Berrechid', 'Errachidia', 'Ouarzazate', 'Tiznit', 'Taroudant', 'Essaouira', 'Laayoune', 'Dakhla'
];

const DEFAULT_STATUSES = [
  { id: 'Nouveau', label: 'New', labelAr: 'طلب جديد', color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 border-blue-100 dark:border-blue-800' },
  { id: 'Confirmé', label: 'Confirmed', labelAr: 'تم التأكيد', color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400 border-indigo-100 dark:border-indigo-800' },
  { id: 'Expedée', label: 'Shipped', labelAr: 'تم الشحن', color: 'bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 border-amber-100 dark:border-amber-800' },
  { id: 'Livrée', label: 'Delivered', labelAr: 'تم التوصيل', color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800' },
  { id: 'Annulé', label: 'Cancelled', labelAr: 'ملغي', color: 'bg-slate-50 text-slate-600 dark:bg-slate-900/20 dark:text-slate-400 border-slate-100 dark:border-slate-800' },
  { id: 'Retournée', label: 'Returned', labelAr: 'مرتجع', color: 'bg-rose-50 text-rose-600 dark:bg-rose-900/20 dark:text-rose-400 border-rose-100 dark:border-rose-800' },
  { id: 'Refuse', label: 'Refused', labelAr: 'مرفوض', color: 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 border-red-100 dark:border-red-800' },
];

export default function Orders({ language }: { language: 'ar' | 'en' }) {
  const isRtl = language === 'ar';
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [timeFilter, setTimeFilter] = useState<'Today' | 'This Week' | 'This Month' | 'Custom' | 'All'>('All');
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [isBulkStatusModalOpen, setIsBulkStatusModalOpen] = useState(false);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<OrderStatus | ''>('');
  const [isSyncing, setIsSyncing] = useState(false);
  const PAGE_SIZE = 20;
  const [limitCount, setLimitCount] = useState(PAGE_SIZE);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const handleSyncWithGoogleSheets = async () => {
    if (!settings?.googleSheetsConfig?.active || !settings?.googleSheetsConfig?.spreadsheetId) {
      toast.error(isRtl ? 'يرجى إعداد Google Sheets أولاً في الإعدادات' : 'Please configure Google Sheets in settings first');
      return;
    }

    if (selectedOrderIds.length === 0) {
      toast.error(isRtl ? 'يرجى تحديد الطلبات للمزامنة' : 'Please select orders to sync');
      return;
    }

    setIsSyncing(true);
    try {
      const ordersToSync = orders.filter(o => selectedOrderIds.includes(o.id));
      const response = await fetch('/api/google-sheets/sync-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spreadsheetId: settings.googleSheetsConfig.spreadsheetId,
          range: settings.googleSheetsConfig.range || 'Sheet1!A1',
          orders: ordersToSync
        })
      });

      if (!response.ok) throw new Error('Sync failed');

      toast.success(isRtl ? 'تمت المزامنة بنجاح' : 'Sync successful');
      setSelectedOrderIds([]);
    } catch (error) {
      console.error('Sync error:', error);
      toast.error(isRtl ? 'فشل المزامنة' : 'Sync failed');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    const fetchSettings = async () => {
      if (!auth.currentUser) return;
      const docRef = doc(db, 'settings', 'global');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setSettings(docSnap.data() as StoreSettings);
      }
    };
    fetchSettings();
  }, [auth.currentUser]);

  useEffect(() => {
    setLimitCount(PAGE_SIZE);
  }, [statusFilter, timeFilter, dateRange, searchQuery]);

  useEffect(() => {
    if (!auth.currentUser) return;
    setIsLoadingMore(true);
    
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let startDate: Date | null = null;

    if (timeFilter === 'Today') startDate = today;
    else if (timeFilter === 'This Week') {
      startDate = new Date(today);
      startDate.setDate(today.getDate() - today.getDay());
    } else if (timeFilter === 'This Month') {
      startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (timeFilter === 'Custom' && dateRange.start) {
      startDate = new Date(dateRange.start);
    }

    const constraints: any[] = [orderBy('createdAt', 'desc'), limit(limitCount)];
    if (statusFilter !== 'All') constraints.push(where('status', '==', statusFilter));
    if (startDate) constraints.push(where('createdAt', '>=', Timestamp.fromDate(startDate)));
    
    const q = query(collection(db, 'orders'), ...constraints);

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      setOrders(ordersData);
      setHasMore(snapshot.docs.length === limitCount);
      setIsLoadingMore(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'orders');
      setIsLoadingMore(false);
    });

    const unsubscribeProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(productsData);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'products'));

    const settingsUnsubscribe = onSnapshot(doc(db, 'settings', 'global'), (doc) => {
      if (doc.exists()) setSettings(doc.data() as StoreSettings);
    }, (error) => handleFirestoreError(error, OperationType.GET, 'settings/global'));

    return () => {
      unsubscribe();
      unsubscribeProducts();
    };
  }, [auth.currentUser, limitCount, statusFilter, timeFilter, dateRange]);

  const handleLoadMore = () => {
    if (hasMore && !isLoadingMore) {
      setLimitCount(prev => prev + PAGE_SIZE);
    }
  };

  const observerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          handleLoadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (observerRef.current) {
      observer.observe(observerRef.current);
    }

    return () => observer.disconnect();
  }, [hasMore, isLoadingMore]);

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         o.phone.includes(searchQuery) ||
                         o.orderNumber?.includes(searchQuery);
    const matchesStatus = statusFilter === 'All' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const statusStats = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const timeFilteredOrders = orders.filter(order => {
      const orderDate = toDate(order.date || order.createdAt);
      if (timeFilter === 'Today') return orderDate >= today;
      if (timeFilter === 'This Week') return orderDate >= startOfWeek;
      if (timeFilter === 'This Month') return orderDate >= startOfMonth;
      if (timeFilter === 'Custom' && dateRange.start && dateRange.end) {
        const start = new Date(dateRange.start);
        const end = new Date(dateRange.end);
        end.setHours(23, 59, 59, 999);
        return orderDate >= start && orderDate <= end;
      }
      return true;
    });

    const counts = timeFilteredOrders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const currentStatuses = settings?.orderStatuses || DEFAULT_STATUSES;

    const displayStatuses = currentStatuses.map(s => {
      let Icon = Layers;
      if (s.id === 'Nouveau') Icon = Clock;
      else if (s.id === 'Confirmé') Icon = CheckCircle2;
      else if (s.id === 'Expedée') Icon = Truck;
      else if (s.id === 'Livrée') Icon = Package;
      else if (s.id === 'Annulé') Icon = XCircle;
      else if (s.id === 'Retournée') Icon = RotateCcw;
      else if (s.id === 'Refuse') Icon = AlertCircle;

      return {
        id: s.id,
        label: isRtl ? s.labelAr : s.label,
        color: s.color.includes('text-') ? s.color.split(' ').find(c => c.startsWith('text-')) : 'text-slate-600',
        bg: s.color.includes('bg-') ? s.color.split(' ').find(c => c.startsWith('bg-')) : 'bg-slate-100',
        border: s.color.includes('border-') ? s.color.split(' ').find(c => c.startsWith('border-')) : 'border-slate-200',
        icon: Icon
      };
    });

    return { counts, displayStatuses, total: timeFilteredOrders.length };
  }, [orders, timeFilter, dateRange, settings, isRtl]);

  const getStatusColor = (statusId: string) => {
    const status = (settings?.orderStatuses || DEFAULT_STATUSES).find(s => s.id === statusId);
    return status?.color || 'bg-slate-100 text-slate-700';
  };

  const getStatusLabel = (statusId: string) => {
    const status = (settings?.orderStatuses || DEFAULT_STATUSES).find(s => s.id === statusId);
    if (!status) return statusId;
    return isRtl ? status.labelAr : status.label;
  };

  const downloadOrdersCSV = () => {
    const headers = isRtl 
      ? ['رقم الطلب', 'العميل', 'الهاتف', 'المدينة', 'العنوان', 'المنتج', 'الكمية', 'المبلغ الإجمالي', 'تكلفة الشحن', 'الربح', 'الحالة', 'التاريخ', 'رقم التتبع', 'المصدر', 'نوع التوصيل', 'المزود']
      : ['Order #', 'Customer', 'Phone', 'City', 'Address', 'Product', 'Qty', 'Total Amount', 'Shipping Cost', 'Profit', 'Status', 'Date', 'Tracking #', 'Source', 'Delivery Type', 'Provider'];
    
    const rows = filteredOrders.map(o => [
      o.orderNumber,
      o.customerName,
      o.phone,
      o.city,
      o.address,
      o.items.map(i => i.productName).join(' | '),
      o.items.reduce((sum, i) => sum + i.quantity, 0),
      o.totalPrice,
      o.shippingCost || 0,
      calculateOrderProfit(o, settings),
      o.status,
      toDate(o.date || o.createdAt).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US'),
      o.trackingNumber || '',
      o.source || '',
      o.deliveryType || '',
      o.provider || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Orders_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    toast.success(isRtl ? 'تم تحميل الطلبات بنجاح' : 'Orders downloaded successfully');
  };

  const handleAddStatus = async () => {
    if (!settings) return;
    const newStatus = {
      id: `status-${Date.now()}`,
      label: 'New Status',
      labelAr: 'حالة جديدة',
      color: 'bg-blue-100 text-blue-700'
    };
    const updatedStatuses = [...(settings.orderStatuses || DEFAULT_STATUSES), newStatus];
    try {
      await updateDoc(doc(db, 'settings', 'global'), { orderStatuses: updatedStatuses });
      setSettings({ ...settings, orderStatuses: updatedStatuses });
      toast.success(isRtl ? 'تم إضافة الحالة' : 'Status added');
    } catch (error) {
      toast.error(isRtl ? 'خطأ في الإضافة' : 'Error adding status');
    }
  };

  const handleUpdateStatus = async (id: string, field: string, value: string) => {
    if (!settings || !settings.orderStatuses) return;
    const updatedStatuses = settings.orderStatuses.map(s => 
      s.id === id ? { ...s, [field]: value } : s
    );
    try {
      await updateDoc(doc(db, 'settings', 'global'), { orderStatuses: updatedStatuses });
      setSettings({ ...settings, orderStatuses: updatedStatuses });
    } catch (error) {
      toast.error(isRtl ? 'خطأ في التحديث' : 'Error updating status');
    }
  };

  const handleDeleteStatus = async (id: string) => {
    if (!settings || !settings.orderStatuses) return;
    const updatedStatuses = settings.orderStatuses.filter(s => s.id !== id);
    try {
      await updateDoc(doc(db, 'settings', 'global'), { orderStatuses: updatedStatuses });
      setSettings({ ...settings, orderStatuses: updatedStatuses });
      toast.success(isRtl ? 'تم حذف الحالة' : 'Status deleted');
    } catch (error) {
      toast.error(isRtl ? 'خطأ في الحذف' : 'Error deleting status');
    }
  };

  const toggleSelectAll = () => {
    if (selectedOrderIds.length === filteredOrders.length) {
      setSelectedOrderIds([]);
    } else {
      setSelectedOrderIds(filteredOrders.map(o => o.id));
    }
  };

  const toggleSelectOrder = (id: string) => {
    setSelectedOrderIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleBulkDelete = async () => {
    setIsSubmitting(true);
    try {
      await Promise.all(selectedOrderIds.map(id => deleteDoc(doc(db, 'orders', id))));
      toast.success(isRtl ? `تم حذف ${selectedOrderIds.length} طلبات بنجاح` : `Deleted ${selectedOrderIds.length} orders successfully`);
      setSelectedOrderIds([]);
      setIsBulkDeleteModalOpen(false);
    } catch (error) {
      toast.error(isRtl ? 'حدث خطأ أثناء الحذف الجماعي' : 'Error during bulk delete');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkStatusUpdate = async () => {
    if (!bulkStatus) return;
    setIsSubmitting(true);
    try {
      await Promise.all(selectedOrderIds.map(id => handleStatusChange(id, bulkStatus as OrderStatus)));
      toast.success(isRtl ? 'تم تحديث الحالات بنجاح' : 'Statuses updated successfully');
      setSelectedOrderIds([]);
      setIsBulkStatusModalOpen(false);
      setBulkStatus('');
    } catch (error) {
      toast.error(isRtl ? 'حدث خطأ أثناء التحديث الجماعي' : 'Error during bulk status update');
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadSelectedOrdersCSV = () => {
    const selectedOrders = orders.filter(o => selectedOrderIds.includes(o.id));
    const headers = isRtl 
      ? ['رقم الطلب', 'العميل', 'الهاتف', 'المدينة', 'العنوان', 'المنتج', 'الكمية', 'المبلغ الإجمالي', 'تكلفة الشحن', 'الربح', 'الحالة', 'التاريخ', 'رقم التتبع', 'المصدر', 'نوع التوصيل', 'المزود']
      : ['Order #', 'Customer', 'Phone', 'City', 'Address', 'Product', 'Qty', 'Total Amount', 'Shipping Cost', 'Profit', 'Status', 'Date', 'Tracking #', 'Source', 'Delivery Type', 'Provider'];
    
    const rows = selectedOrders.map(o => [
      o.orderNumber,
      o.customerName,
      o.phone,
      o.city,
      o.address,
      o.items.map(i => i.productName).join(' | '),
      o.items.reduce((sum, i) => sum + i.quantity, 0),
      o.totalPrice,
      o.shippingCost || 0,
      calculateOrderProfit(o, settings),
      o.status,
      toDate(o.date || o.createdAt).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US'),
      o.trackingNumber || '',
      o.source || '',
      o.deliveryType || '',
      o.provider || ''
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `Selected_Orders_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    toast.success(isRtl ? 'تم تحميل الطلبات المختارة بنجاح' : 'Selected orders downloaded successfully');
  };

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    setUpdatingOrderId(orderId);
    const orderRef = doc(db, 'orders', orderId);
    const orderSnap = await getDoc(orderRef);
    if (!orderSnap.exists()) {
      setUpdatingOrderId(null);
      return;
    }
    
    const orderData = orderSnap.data() as Order;
    const oldStatus = orderData.status;

    if (newStatus === oldStatus) {
      setUpdatingOrderId(null);
      return;
    }

    try {
      await updateDoc(orderRef, { status: newStatus, updatedAt: serverTimestamp() });

      const isNowShipped = (newStatus === 'Expedée' || newStatus === 'Livrée');
      const wasShipped = (oldStatus === 'Expedée' || oldStatus === 'Livrée');
      const isReturnedOrCancelled = (newStatus === 'Retournée' || newStatus === 'Annulé' || newStatus === 'Refuse');

      // Logic: If it becomes Shipped/Delivered and wasn't before => deduct stock
      if (isNowShipped && !wasShipped) {
        for (const item of orderData.items) {
          const productRef = doc(db, 'products', item.productId);
          const productSnap = await getDoc(productRef);
          if (productSnap.exists()) {
            const productData = productSnap.data() as Product;
            const currentStock = productData.stock;
            const updates: any = { stock: Math.max(0, currentStock - item.quantity) };
            
            if (item.variantId && productData.variants) {
              const updatedVariants = productData.variants.map(v => 
                v.id === item.variantId ? { ...v, stock: Math.max(0, v.stock - item.quantity) } : v
              );
              updates.variants = updatedVariants;
            }
            
            await updateDoc(productRef, updates);
          }
        }
        toast.info(isRtl ? 'تم خصم الكمية من المخزون' : 'Stock deducted from inventory', {
          description: isRtl ? `تم تحديث مخزون ${orderData.items.length} منتجات` : `Updated stock for ${orderData.items.length} products`
        });
      }
      
      // Logic: If it was Shipped/Delivered and now is Returned/Cancelled => restore stock
      if (isReturnedOrCancelled && wasShipped) {
        for (const item of orderData.items) {
          const productRef = doc(db, 'products', item.productId);
          const productSnap = await getDoc(productRef);
          if (productSnap.exists()) {
            const productData = productSnap.data() as Product;
            const currentStock = productData.stock;
            const updates: any = { stock: currentStock + item.quantity };
            
            if (item.variantId && productData.variants) {
              const updatedVariants = productData.variants.map(v => 
                v.id === item.variantId ? { ...v, stock: v.stock + item.quantity } : v
              );
              updates.variants = updatedVariants;
            }
            
            await updateDoc(productRef, updates);
          }
        }
        toast.info(isRtl ? 'تم إرجاع الكمية إلى المخزون' : 'Stock restored to inventory', {
          description: isRtl ? `تم استعادة مخزون ${orderData.items.length} منتجات` : `Restored stock for ${orderData.items.length} products`
        });
      }
      
      toast.success(isRtl ? 'تم تحديث حالة الطلب بنجاح' : 'Order status updated successfully');
    } catch (error) {
      console.error("Error updating order status:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء تحديث الحالة' : 'Error updating status');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const generatePDF = (order: Order) => {
    generateInvoicePDF(order, settings);
    toast.success(isRtl ? 'تم تحميل الفاتورة' : 'Invoice downloaded');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    const productId = formData.get('productId') as string;
    const variantId = formData.get('variantId') as string;
    const product = products.find(p => p.id === productId);
    const variant = product?.variants?.find(v => v.id === variantId);
    const quantity = parseInt(formData.get('quantity') as string) || 1;
    const newStatus = formData.get('status') as OrderStatus;

    const phone = formData.get('phone') as string;
    const isDuplicate = orders.some(o => o.phone === phone && (!editingOrder || o.id !== editingOrder.id));

    if (isDuplicate && !editingOrder) {
      if (!window.confirm(isRtl ? 'هذا الرقم لديه طلب مسبق. هل تريد الاستمرار؟' : 'This phone number already has an order. Do you want to continue?')) {
        setIsSubmitting(false);
        return;
      }
    }

    const orderData = {
      customerName: formData.get('customerName') as string,
      phone: phone,
      city: formData.get('city') as string,
      address: formData.get('address') as string,
      status: newStatus,
      isDuplicate: isDuplicate,
      items: [{
        productId,
        productName: product?.name || '',
        variantId: variantId || null,
        variantName: variant?.name || null,
        quantity,
        price: product?.sellingPrice || 0
      }],
      totalQuantity: quantity,
      totalPrice: (product?.sellingPrice || 0) * quantity,
      buyingPrice: (product?.wholesalePrice || 0) * quantity,
      deliveryType: formData.get('deliveryType') as 'company' | 'courier',
      provider: formData.get('provider') as string,
      shippingCost: parseFloat(formData.get('shippingCost') as string) || 0,
      packagingCost: editingOrder?.packagingCost ?? (product?.packagingCost || settings?.packagingCostDefault || 0),
      confirmationCost: editingOrder?.confirmationCost ?? (settings?.confirmationCostDefault || 0),
      trackingNumber: formData.get('trackingNumber') as string || '',
      updatedAt: serverTimestamp()
    };

    try {
      if (editingOrder) {
        const oldStatus = editingOrder.status;
        const isNowShipped = (newStatus === 'Expedée' || newStatus === 'Livrée');
        const wasShipped = (oldStatus === 'Expedée' || oldStatus === 'Livrée');

        if (isNowShipped && !wasShipped) {
          // Deduct stock
          for (const item of orderData.items) {
            const productRef = doc(db, 'products', item.productId);
            const productSnap = await getDoc(productRef);
            if (productSnap.exists()) {
              const productData = productSnap.data() as Product;
              const currentStock = productData.stock;
              const updates: any = { stock: Math.max(0, currentStock - item.quantity) };
              
              if (item.variantId && productData.variants) {
                const updatedVariants = productData.variants.map(v => 
                  v.id === item.variantId ? { ...v, stock: Math.max(0, v.stock - item.quantity) } : v
                );
                updates.variants = updatedVariants;
              }
              
              await updateDoc(productRef, updates);
            }
          }
        } else if (!isNowShipped && wasShipped) {
          // Restore stock
          for (const item of orderData.items) {
            const productRef = doc(db, 'products', item.productId);
            const productSnap = await getDoc(productRef);
            if (productSnap.exists()) {
              const productData = productSnap.data() as Product;
              const currentStock = productData.stock;
              const updates: any = { stock: currentStock + item.quantity };
              
              if (item.variantId && productData.variants) {
                const updatedVariants = productData.variants.map(v => 
                  v.id === item.variantId ? { ...v, stock: v.stock + item.quantity } : v
                );
                updates.variants = updatedVariants;
              }
              
              await updateDoc(productRef, updates);
            }
          }
        }
        await updateDoc(doc(db, 'orders', editingOrder.id), orderData);
        toast.success(isRtl ? 'تم تحديث الطلب بنجاح' : 'Order updated successfully');
      } else {
        const newOrder = {
          ...orderData,
          orderNumber: `ORD-${Date.now().toString().slice(-6)}`,
          date: new Date().toISOString(),
          createdAt: serverTimestamp()
        };

        if (newOrder.status === 'Expedée' || newOrder.status === 'Livrée') {
          for (const item of newOrder.items) {
            const productRef = doc(db, 'products', item.productId);
            const productSnap = await getDoc(productRef);
            if (productSnap.exists()) {
              const productData = productSnap.data() as Product;
              const currentStock = productData.stock;
              const updates: any = { stock: Math.max(0, currentStock - item.quantity) };
              
              if (item.variantId && productData.variants) {
                const updatedVariants = productData.variants.map(v => 
                  v.id === item.variantId ? { ...v, stock: Math.max(0, v.stock - item.quantity) } : v
                );
                updates.variants = updatedVariants;
              }
              
              await updateDoc(productRef, updates);
            }
          }
        }

        await addDoc(collection(db, 'orders'), newOrder);
        toast.success(isRtl ? 'تم إضافة الطلب بنجاح' : 'Order added successfully');
      }
      setIsModalOpen(false);
      setEditingOrder(null);
    } catch (error) {
      console.error("Error saving order:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء حفظ الطلب' : 'Error saving order');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (order: Order) => {
    setEditingOrder(order);
    setSelectedProductId(order.items[0]?.productId || '');
    setSelectedVariantId(order.items[0]?.variantId || '');
    setIsModalOpen(true);
  };

  const openAddModal = () => {
    setEditingOrder(null);
    setSelectedProductId(products[0]?.id || '');
    setSelectedVariantId('');
    setIsModalOpen(true);
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (window.confirm(isRtl ? 'هل أنت متأكد من حذف هذا الطلب؟' : 'Are you sure you want to delete this order?')) {
      try {
        await deleteDoc(doc(db, 'orders', orderId));
        toast.success(isRtl ? 'تم حذف الطلب بنجاح' : 'Order deleted successfully');
      } catch (error) {
        console.error("Error deleting order:", error);
        toast.error(isRtl ? 'حدث خطأ أثناء حذف الطلب' : 'Error deleting order');
      }
    }
  };

  return (
    <div className="p-6 lg:p-8 space-y-8">
      <div className={cn("flex flex-col md:flex-row md:items-start justify-between gap-6", isRtl ? "md:flex-row-reverse" : "")}>
        <div className={isRtl ? "text-right" : "text-left"}>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
            {isRtl ? 'إدارة الطلبات' : 'Order Management'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-medium text-lg">
            {isRtl ? 'تتبع طلباتك وحالات التوصيل في مكان واحد.' : 'Track your orders and delivery statuses in one place.'}
          </p>
        </div>
        <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
          <motion.button 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={downloadOrdersCSV}
            className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl font-bold hover:bg-slate-50 transition-all shadow-sm flex items-center justify-center"
            title={isRtl ? 'تصدير CSV' : 'Export CSV'}
          >
            <Download className="w-6 h-6" />
          </motion.button>
          <motion.button 
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            onClick={openAddModal}
            className="flex items-center gap-3 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black text-lg hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/30 group"
          >
            <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform" />
            {isRtl ? 'طلب جديد' : 'New Order'}
          </motion.button>
        </div>
      </div>

      {/* Status Dashboard */}
      <div className="space-y-6">
        <div className={cn("flex flex-col lg:flex-row lg:items-center justify-between gap-6", isRtl ? "lg:flex-row-reverse" : "")}>
          <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
            <div className="w-12 h-12 bg-blue-600/10 text-blue-600 rounded-2xl flex items-center justify-center shadow-inner">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div className={isRtl ? "text-right" : ""}>
              <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                <h3 className="font-black text-slate-900 dark:text-white text-xl tracking-tight">{isRtl ? 'إحصائيات الحالات' : 'Status Statistics'}</h3>
                <button 
                  onClick={() => setIsStatusModalOpen(true)}
                  className="p-2 text-slate-400 hover:text-blue-600 transition-all rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20"
                >
                  <Settings className="w-5 h-5" />
                </button>
              </div>
              <p className="text-sm font-bold text-slate-400">{isRtl ? 'نظرة عامة على أداء الطلبات' : 'Overview of order performance'}</p>
            </div>
          </div>

          <div className={cn("flex flex-wrap gap-3 items-center", isRtl ? "flex-row-reverse" : "")}>
            <div className={cn("flex bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden", isRtl ? "flex-row-reverse" : "")}>
              {(['Today', 'This Week', 'This Month', 'Custom', 'All'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setTimeFilter(f)}
                  className={cn(
                    "px-5 py-2.5 rounded-xl text-[10px] font-black transition-all uppercase tracking-widest relative",
                    timeFilter === f 
                      ? "text-white" 
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                  )}
                >
                  {timeFilter === f && (
                    <motion.div 
                      layoutId="timeFilter"
                      className="absolute inset-0 bg-blue-600 rounded-xl shadow-lg shadow-blue-500/30"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <span className="relative z-10">
                    {f === 'Today' ? (isRtl ? 'اليوم' : 'Today') :
                     f === 'This Week' ? (isRtl ? 'هذا الأسبوع' : 'This Week') :
                     f === 'This Month' ? (isRtl ? 'هذا الشهر' : 'This Month') :
                     f === 'Custom' ? (isRtl ? 'مخصص' : 'Custom') :
                     (isRtl ? 'الكل' : 'All')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-4">
          <motion.div
            whileHover={{ y: -5, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setStatusFilter('All')}
            className={cn(
              "bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center text-center group transition-all cursor-pointer relative overflow-hidden",
              statusFilter === 'All' 
                ? "border-blue-500 ring-4 ring-blue-500/5 shadow-lg shadow-blue-500/10" 
                : "hover:border-slate-300 dark:hover:border-slate-700"
            )}
          >
            <div className="p-3 rounded-xl mb-3 bg-blue-50 dark:bg-blue-900/20 transition-all group-hover:rotate-12">
              <Layers className="w-6 h-6 text-blue-600" />
            </div>
            <h4 className="text-2xl font-black text-slate-900 dark:text-white mb-0.5 tracking-tight">
              {statusStats.total}
            </h4>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              {isRtl ? 'الكل' : 'All'}
            </p>
            {statusFilter === 'All' && (
              <div className="absolute bottom-0 left-0 w-full h-1 bg-blue-600" />
            )}
          </motion.div>

          {statusStats.displayStatuses.map((status, idx) => (
            <motion.div
              key={status.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              whileHover={{ y: -5, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setStatusFilter(status.id as OrderStatus)}
              className={cn(
                "bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center justify-center text-center group transition-all cursor-pointer relative overflow-hidden",
                statusFilter === status.id 
                  ? "border-blue-500 ring-4 ring-blue-500/5 shadow-lg shadow-blue-500/10" 
                  : "hover:border-slate-300 dark:hover:border-slate-700"
              )}
            >
              <div className={cn("p-3 rounded-xl mb-3 transition-all group-hover:-rotate-12", status.bg)}>
                <status.icon className={cn("w-6 h-6", status.color)} />
              </div>
              <h4 className="text-2xl font-black text-slate-900 dark:text-white mb-0.5 tracking-tight">
                {statusStats.counts[status.id] || 0}
              </h4>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                {status.label}
              </p>
              {statusFilter === status.id && (
                <div className="absolute bottom-0 left-0 w-full h-1 bg-blue-600" />
              )}
            </motion.div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-[3rem] border-2 border-slate-100 dark:border-slate-800 shadow-2xl shadow-slate-200/50 dark:shadow-none overflow-hidden">
        {/* Filter Bar */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-800/20">
          <div className={cn("flex flex-col lg:flex-row gap-6 items-center justify-between", isRtl ? "lg:flex-row-reverse" : "")}>
            <div className={cn("flex flex-1 items-center gap-4 w-full", isRtl ? "flex-row-reverse" : "")}>
              <div className="relative flex-1 group">
                <Search className={cn("absolute inset-y-0 flex items-center px-5 pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors", isRtl ? "right-0" : "left-0")} />
                <input 
                  type="text" 
                  placeholder={isRtl ? 'البحث بالاسم، الهاتف، أو رقم الطلب...' : 'Search by name, phone, or order #...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={cn(
                    "w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-blue-500 rounded-2xl py-3.5 text-sm font-bold transition-all outline-none shadow-sm",
                    isRtl ? "pr-14 pl-6 text-right" : "pl-14 pr-6"
                  )}
                />
              </div>
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="p-3.5 bg-white dark:bg-slate-900 text-slate-500 rounded-2xl hover:text-blue-600 transition-all border border-slate-200 dark:border-slate-800 shadow-sm"
              >
                <Filter className="w-5 h-5" />
              </motion.button>
            </div>

            <div className={cn("flex items-center gap-3 w-full lg:w-auto overflow-x-auto pb-2 lg:pb-0 no-scrollbar", isRtl ? "flex-row-reverse" : "")}>
              <div className="relative min-w-[180px]">
                <select 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'All')}
                  className="w-full appearance-none bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:border-blue-500 rounded-2xl px-6 py-3 text-[10px] font-black uppercase tracking-widest outline-none shadow-sm cursor-pointer transition-all"
                >
                  <option value="All">{isRtl ? 'كل الحالات' : 'All Statuses'}</option>
                  {statusStats.displayStatuses.map(status => (
                    <option key={status.id} value={status.id}>{status.label}</option>
                  ))}
                </select>
                <ChevronDown className={cn("absolute top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none", isRtl ? "left-4" : "right-4")} />
              </div>

              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={downloadOrdersCSV}
                className="flex items-center gap-2 px-6 py-3 bg-emerald-500/10 text-emerald-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-500/20 transition-all border border-emerald-500/10 shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">{isRtl ? 'تصدير' : 'Export'}</span>
              </motion.button>

              <motion.button 
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsModalOpen(true)}
                className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{isRtl ? 'طلب جديد' : 'New Order'}</span>
              </motion.button>
            </div>
          </div>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className={cn("bg-slate-50/30 dark:bg-slate-800/10 text-slate-400 font-black uppercase tracking-[0.2em] text-[11px]", isRtl ? "text-right" : "text-left")}>
                <th className="px-10 py-8 w-10">
                  <input 
                    type="checkbox" 
                    checked={selectedOrderIds.length === filteredOrders.length && filteredOrders.length > 0}
                    onChange={toggleSelectAll}
                    className="w-6 h-6 rounded-lg border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer transition-all"
                  />
                </th>
                <th className="px-10 py-8">{isRtl ? 'رقم الطلب' : 'Order #'}</th>
                <th className="px-10 py-8">{isRtl ? 'المنتج' : 'Product'}</th>
                <th className="px-10 py-8">{isRtl ? 'معلومات الزبون' : 'Customer Info'}</th>
                <th className="px-10 py-8">{isRtl ? 'المبلغ' : 'Amount'}</th>
                <th className="px-10 py-8">{isRtl ? 'الحالة' : 'Status'}</th>
                <th className="px-10 py-8">{isRtl ? 'التاريخ' : 'Date'}</th>
                <th className="px-10 py-8"></th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-slate-50 dark:divide-slate-800/50">
              <AnimatePresence mode="popLayout">
                {filteredOrders.map((order, idx) => (
                  <motion.tr 
                    key={order.id}
                    layout
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className={cn(
                      "group hover:bg-blue-50/30 dark:hover:bg-blue-900/5 transition-all",
                      selectedOrderIds.includes(order.id) ? "bg-blue-50/50 dark:bg-blue-900/10" : "",
                      order.isDuplicate && "bg-amber-50/30 dark:bg-amber-900/10"
                    )}
                  >
                  <td className="px-10 py-8">
                    <div className="relative flex items-center justify-center">
                      <input 
                        type="checkbox" 
                        checked={selectedOrderIds.includes(order.id)}
                        onChange={() => toggleSelectOrder(order.id)}
                        className="w-6 h-6 rounded-lg border-2 border-slate-200 dark:border-slate-700 text-blue-600 focus:ring-blue-500 cursor-pointer transition-all hover:border-blue-400"
                      />
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <div className={cn("flex flex-col", isRtl ? "items-end" : "items-start")}>
                      <div className="px-3 py-1 bg-blue-50 dark:bg-blue-900/20 rounded-lg mb-1.5">
                        <span className="font-black text-blue-600 text-sm tracking-tighter uppercase">{order.orderNumber}</span>
                      </div>
                      {order.source && (
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">{order.source}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                      <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex-shrink-0 overflow-hidden border-2 border-slate-50 dark:border-slate-800 shadow-sm group-hover:scale-110 transition-transform duration-500">
                        {products.find(p => p.id === order.items[0]?.productId)?.imageUrl ? (
                          <img 
                            src={products.find(p => p.id === order.items[0]?.productId)?.imageUrl} 
                            alt="Product" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <Package className="w-7 h-7 m-3.5 text-slate-400" />
                        )}
                      </div>
                      <div className={cn("flex flex-col min-w-0", isRtl ? "text-right" : "")}>
                        <span className="text-base font-black text-slate-900 dark:text-white truncate max-w-[220px] tracking-tight">
                          {order.items[0]?.productName || (isRtl ? 'منتج غير معروف' : 'Unknown Product')}
                        </span>
                        <div className={cn("flex items-center gap-2 mt-1.5", isRtl ? "flex-row-reverse" : "")}>
                          <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md text-[10px] font-bold text-slate-500 uppercase tracking-widest">QTY: {order.items[0]?.quantity || 1}</span>
                          {order.items[0]?.variantName && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="text-[10px] font-black text-blue-500 uppercase tracking-widest">{order.items[0]?.variantName}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white text-lg font-black shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-all flex-shrink-0">
                        {order.customerName.charAt(0)}
                      </div>
                      <div className={cn("flex flex-col min-w-0", isRtl ? "text-right" : "")}>
                        <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                          <span className="text-sm font-black text-slate-900 dark:text-white tracking-tight truncate max-w-[180px]">{order.customerName}</span>
                          <div className="flex items-center gap-1.5">
                            <motion.a 
                              whileHover={{ scale: 1.2, color: '#2563eb' }}
                              href={`tel:${order.phone}`} 
                              className="text-slate-400 transition-colors"
                            >
                              <Phone className="w-3 h-3" />
                            </motion.a>
                            <motion.a 
                              whileHover={{ scale: 1.2, color: '#10b981' }}
                              href={`https://wa.me/${order.phone.replace(/\D/g, '')}`} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="text-slate-400 transition-colors"
                            >
                              <MessageSquare className="w-3 h-3" />
                            </motion.a>
                          </div>
                        </div>
                        <div className={cn("flex items-center gap-2 mt-0.5", isRtl ? "flex-row-reverse" : "")}>
                          <span className="text-[10px] font-bold text-slate-500 tracking-wider">{order.phone}</span>
                          <span className="text-slate-300">•</span>
                          <div className="flex items-center gap-1">
                            <MapPin className="w-2.5 h-2.5 text-blue-500" />
                            <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{order.city}</span>
                          </div>
                        </div>
                        <p className="text-[10px] font-medium text-slate-400 truncate max-w-[200px] mt-0.5">{order.address}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <div className={cn("flex flex-col", isRtl ? "text-right" : "")}>
                      <span className="text-lg font-black text-slate-900 dark:text-white tracking-tighter">
                        {order.totalPrice.toLocaleString()} 
                        <span className="text-[10px] ml-1 opacity-40">MAD</span>
                      </span>
                      <div className={cn("flex items-center gap-2 mt-1.5", isRtl ? "flex-row-reverse" : "")}>
                        <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{order.items.reduce((sum, i) => sum + i.quantity, 0)} {isRtl ? 'قطع' : 'Items'}</span>
                        {order.buyingPrice > 0 && (
                          <>
                            <span className="text-slate-300">•</span>
                            <div className={cn(
                              "px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-widest flex items-center gap-1",
                              (order.totalPrice - (order.buyingPrice || 0) - (order.shippingCost || 0) - (order.packagingCost || 0) - (order.confirmationCost || 0)) > 0 
                                ? "bg-emerald-500/10 text-emerald-600" 
                                : "bg-rose-500/10 text-rose-600"
                            )}>
                              <TrendingUp className="w-3 h-3" />
                              {(order.totalPrice - (order.buyingPrice || 0) - (order.shippingCost || 0) - (order.packagingCost || 0) - (order.confirmationCost || 0)).toLocaleString()}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    {updatingOrderId === order.id ? (
                      <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-2xl w-fit">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      </div>
                    ) : (
                      <div className="relative group/status w-fit">
                        <select 
                          value={order.status || ''}
                          onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                          className={cn(
                            "appearance-none pl-10 pr-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest border-2 transition-all cursor-pointer outline-none shadow-sm min-w-[140px]",
                            statusStats.displayStatuses.find(s => s.id === order.status)?.bg || "bg-slate-100",
                            statusStats.displayStatuses.find(s => s.id === order.status)?.color || "text-slate-600",
                            statusStats.displayStatuses.find(s => s.id === order.status)?.border || "border-slate-200",
                            isRtl ? "text-right pr-10 pl-6" : "text-left"
                          )}
                        >
                          {statusStats.displayStatuses.map(status => (
                            <option key={status.id} value={status.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-sans">
                              {status.label}
                            </option>
                          ))}
                        </select>
                        <div className={cn("absolute inset-y-0 flex items-center pointer-events-none", isRtl ? "right-4" : "left-4")}>
                          {(() => {
                            const StatusIcon = statusStats.displayStatuses.find(s => s.id === order.status)?.icon || Layers;
                            return <StatusIcon className={cn("w-4 h-4", statusStats.displayStatuses.find(s => s.id === order.status)?.color)} />;
                          })()}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="px-10 py-8">
                    <div className={cn("flex flex-col", isRtl ? "text-right" : "")}>
                      <div className="flex items-center gap-2 mb-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span className="text-[11px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest">
                          {toDate(order.date || order.createdAt).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US', { day: '2-digit', month: 'short' })}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter ml-5">
                        {toDate(order.date || order.createdAt).toLocaleTimeString(isRtl ? 'ar-MA' : 'en-US', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </td>
                  <td className="px-10 py-8">
                    <div className={cn("flex items-center gap-2 justify-end opacity-0 group-hover:opacity-100 transition-opacity", isRtl ? "flex-row-reverse" : "")}>
                      <motion.button 
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => generatePDF(order)}
                        className="p-3 bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 text-slate-400 hover:text-blue-600 hover:border-blue-100 transition-all rounded-xl shadow-sm"
                        title={isRtl ? 'تحميل الفاتورة' : 'Download Invoice'}
                      >
                        <Download className="w-4 h-4" />
                      </motion.button>
                      <motion.button 
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => setViewingOrder(order)}
                        className="p-3 bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 text-slate-400 hover:text-blue-600 hover:border-blue-100 transition-all rounded-xl shadow-sm"
                        title={isRtl ? 'عرض التفاصيل' : 'View Details'}
                      >
                        <Search className="w-4 h-4" />
                      </motion.button>
                      <motion.button 
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => openEditModal(order)}
                        className="p-3 bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 text-slate-400 hover:text-blue-600 hover:border-blue-100 transition-all rounded-xl shadow-sm"
                      >
                        <Edit2 className="w-4 h-4" />
                      </motion.button>
                      <motion.button 
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleDeleteOrder(order.id)}
                        className="p-3 bg-white dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 text-slate-400 hover:text-rose-600 hover:border-rose-100 transition-all rounded-xl shadow-sm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden p-4 space-y-4">
          <AnimatePresence mode="popLayout">
            {filteredOrders.map((order, idx) => {
              const profit = order.totalPrice - (order.buyingPrice || 0) - (order.shippingCost || 0) - (order.packagingCost || 0) - (order.confirmationCost || 0);
              const isProfitable = profit > 0;
              
              return (
                <motion.div
                  key={order.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: idx * 0.05 }}
                  className={cn(
                    "bg-white dark:bg-slate-900 p-6 rounded-[2.5rem] border-2 border-slate-100 dark:border-slate-800 shadow-xl relative overflow-hidden group",
                    order.isDuplicate && "border-amber-200 bg-amber-50/30"
                  )}
                >
                  {/* Header: Order #, Date, Source, and Status */}
                  <div className={cn("flex items-start justify-between mb-6", isRtl ? "flex-row-reverse" : "")}>
                    <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                      <div className="relative">
                        <input 
                          type="checkbox" 
                          checked={selectedOrderIds.includes(order.id)}
                          onChange={() => toggleSelectOrder(order.id)}
                          className="w-7 h-7 rounded-xl border-2 border-slate-200 dark:border-slate-700 text-blue-600 focus:ring-blue-500 transition-all cursor-pointer"
                        />
                      </div>
                      <div className={isRtl ? "text-right" : ""}>
                        <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                          <div className="px-2.5 py-1 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest leading-none">#{order.orderNumber}</p>
                          </div>
                          {order.source && (
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-[9px] font-black uppercase text-slate-400 tracking-widest rounded-lg">
                              {order.source}
                            </span>
                          )}
                        </div>
                        <div className={cn("flex items-center gap-2 mt-1.5", isRtl ? "flex-row-reverse" : "")}>
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                            {toDate(order.date || order.createdAt).toLocaleDateString(isRtl ? 'ar-MA' : 'en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </p>
                        </div>
                      </div>
                    </div>
                    {updatingOrderId === order.id ? (
                      <div className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 rounded-2xl">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                      </div>
                    ) : (
                      <div className="relative group/status">
                        <select 
                          value={order.status || ''}
                          onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                          className={cn(
                            "appearance-none pl-9 pr-5 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all cursor-pointer outline-none shadow-sm min-w-[120px]",
                            statusStats.displayStatuses.find(s => s.id === order.status)?.bg || "bg-slate-100",
                            statusStats.displayStatuses.find(s => s.id === order.status)?.color || "text-slate-600",
                            statusStats.displayStatuses.find(s => s.id === order.status)?.border || "border-slate-200",
                            isRtl ? "text-right pr-9 pl-5" : "text-left"
                          )}
                        >
                          {statusStats.displayStatuses.map(status => (
                            <option key={status.id} value={status.id} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-sans">
                              {status.label}
                            </option>
                          ))}
                        </select>
                        <div className={cn("absolute inset-y-0 flex items-center pointer-events-none", isRtl ? "right-3.5" : "left-3.5")}>
                          {(() => {
                            const StatusIcon = statusStats.displayStatuses.find(s => s.id === order.status)?.icon || Layers;
                            return <StatusIcon className={cn("w-4 h-4", statusStats.displayStatuses.find(s => s.id === order.status)?.color)} />;
                          })()}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Main Info Grid: Reorganized for better mobile flow */}
                  <div className="flex flex-col gap-2.5 mb-5">
                    {/* Customer Info - Compact & Professional */}
                    <div className={cn("p-4 bg-slate-50/40 dark:bg-slate-800/40 rounded-[2rem] border border-slate-100 dark:border-slate-800 flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white text-base font-black shadow-lg shadow-blue-500/20 flex-shrink-0">
                        {order.customerName.charAt(0)}
                      </div>
                      <div className={cn("flex-1 min-w-0", isRtl ? "text-right" : "")}>
                        <div className={cn("flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                          <h4 className="font-black text-slate-900 dark:text-white text-sm tracking-tight truncate">{order.customerName}</h4>
                          <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                            <motion.a 
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              href={`tel:${order.phone}`} 
                              className="w-7 h-7 bg-white dark:bg-slate-900 rounded-lg flex items-center justify-center text-blue-600 shadow-sm border border-slate-100 dark:border-slate-800"
                            >
                              <Phone className="w-3 h-3" />
                            </motion.a>
                            <motion.a 
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              href={`https://wa.me/${order.phone.replace(/\D/g, '')}`} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="w-7 h-7 bg-white dark:bg-slate-900 rounded-lg flex items-center justify-center text-emerald-600 shadow-sm border border-slate-100 dark:border-slate-800"
                            >
                              <MessageSquare className="w-3 h-3" />
                            </motion.a>
                          </div>
                        </div>
                        <div className={cn("flex items-center gap-2 mt-0.5", isRtl ? "flex-row-reverse" : "")}>
                          <p className="text-[10px] font-bold text-slate-500 tracking-wider">{order.phone}</p>
                          <span className="text-slate-300 text-[10px]">•</span>
                          <div className={cn("flex items-center gap-1", isRtl ? "flex-row-reverse" : "")}>
                            <MapPin className="w-2.5 h-2.5 text-blue-500" />
                            <span className="text-[10px] font-black text-slate-700 dark:text-slate-300 uppercase tracking-widest">{order.city}</span>
                          </div>
                        </div>
                        <p className="text-[10px] font-medium text-slate-400 mt-1 leading-tight line-clamp-2">{order.address}</p>
                      </div>
                    </div>

                    {/* Second Row: Product & Tracking - 2 Columns */}
                    <div className="grid grid-cols-2 gap-2.5">
                      {/* Product Info */}
                      <div className={cn("p-3.5 bg-slate-50/50 dark:bg-slate-800/50 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                        <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 flex-shrink-0 overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm">
                          {products.find(p => p.id === order.items[0]?.productId)?.imageUrl ? (
                            <img 
                              src={products.find(p => p.id === order.items[0]?.productId)?.imageUrl} 
                              alt="Product" 
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <Package className="w-4.5 h-4.5 m-2.25 text-slate-400" />
                          )}
                        </div>
                        <div className={cn("flex-1 min-w-0", isRtl ? "text-right" : "")}>
                          <p className="text-[10px] font-black text-slate-900 dark:text-white truncate tracking-tight leading-tight">
                            {order.items[0]?.productName || (isRtl ? 'منتج غير معروف' : 'Unknown Product')}
                          </p>
                          <div className={cn("flex items-center gap-1 mt-0.5", isRtl ? "flex-row-reverse" : "")}>
                            <span className="text-[8px] font-black text-blue-600 uppercase tracking-widest truncate">
                              QTY: {order.items[0]?.quantity || 1}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Tracking/Notes Info */}
                      <div className={cn("p-3.5 bg-slate-50/50 dark:bg-slate-800/50 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                        <div className="w-7 h-7 bg-white dark:bg-slate-900 rounded-lg flex items-center justify-center flex-shrink-0 border border-slate-100 dark:border-slate-800 shadow-sm">
                          {order.trackingNumber ? <Truck className="w-3.5 h-3.5 text-slate-400" /> : <FileText className="w-3.5 h-3.5 text-slate-400" />}
                        </div>
                        <div className={cn("flex-1 min-w-0", isRtl ? "text-right" : "")}>
                          {order.trackingNumber ? (
                            <>
                              <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{isRtl ? 'التتبع' : 'Tracking'}</p>
                              <p className="text-[8px] font-black text-slate-600 dark:text-slate-300 truncate">{order.trackingNumber}</p>
                            </>
                          ) : (
                            <p className="text-[8px] font-bold text-slate-400 italic truncate">
                              {order.notes || (isRtl ? 'لا توجد ملاحظات' : 'No notes')}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Pricing & Profit */}
                  <div className={cn("flex items-center justify-between p-5 bg-slate-900 dark:bg-black rounded-[2rem] shadow-lg mb-6", isRtl ? "flex-row-reverse" : "")}>
                    <div className={isRtl ? "text-right" : ""}>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1.5">{isRtl ? 'إجمالي المبلغ' : 'TOTAL AMOUNT'}</p>
                      <h3 className="text-xl font-black text-white tracking-tighter">
                        {order.totalPrice.toLocaleString()} <span className="text-[10px] opacity-40 ml-1">MAD</span>
                      </h3>
                    </div>
                    <div className={cn("flex flex-col items-end", isRtl ? "items-start" : "items-end")}>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1.5">{isRtl ? 'الربح المتوقع' : 'EST. PROFIT'}</p>
                      <div className={cn(
                        "px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-1.5 shadow-sm",
                        isProfitable ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"
                      )}>
                        <TrendingUp className="w-3.5 h-3.5" />
                        {profit.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                    <motion.button 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setViewingOrder(order)}
                      className="flex-1 py-3.5 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white rounded-[1.2rem] font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-200 transition-all"
                      title={isRtl ? 'عرض التفاصيل' : 'View Details'}
                    >
                      <Search className="w-3.5 h-3.5" />
                      {isRtl ? 'عرض' : 'View'}
                    </motion.button>
                    <motion.button 
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => openEditModal(order)}
                      className="flex-1 py-3.5 bg-blue-600 text-white rounded-[1.2rem] font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 hover:bg-blue-700 transition-all"
                      title={isRtl ? 'تعديل' : 'Edit'}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      {isRtl ? 'تعديل' : 'Edit'}
                    </motion.button>
                    <motion.button 
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => handleDeleteOrder(order.id)}
                      className="p-3.5 bg-rose-50 dark:bg-rose-900/20 text-rose-600 rounded-[1.2rem] border border-rose-100 dark:border-rose-900/30 hover:bg-rose-100 transition-all"
                      title={isRtl ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </motion.button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Load More Sentinel & Button */}
        <div ref={observerRef} className="p-6 flex justify-center border-t dark:border-slate-800">
          {hasMore && (
            <button
              onClick={handleLoadMore}
              disabled={isLoadingMore}
              className="flex items-center gap-2 px-6 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm disabled:opacity-50"
            >
              {isLoadingMore ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
              {isRtl ? 'تحميل المزيد' : 'Load More'}
            </button>
          )}
          {!hasMore && orders.length > 0 && (
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              {isRtl ? 'نهاية القائمة' : 'End of list'}
            </p>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      <AnimatePresence>
        {selectedOrderIds.length > 0 && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 w-full max-w-2xl px-4"
          >
            <div className="bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-3xl p-4 shadow-2xl flex items-center justify-between gap-4 border border-slate-800 dark:border-slate-200 backdrop-blur-xl bg-opacity-90 dark:bg-opacity-90">
              <div className="flex items-center gap-4 px-2">
                <div className="bg-blue-600 text-white w-10 h-10 rounded-2xl flex items-center justify-center font-black text-lg shadow-lg shadow-blue-500/20">
                  {selectedOrderIds.length}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-black uppercase tracking-widest opacity-60">{isRtl ? 'مختار' : 'Selected'}</span>
                  <span className="text-sm font-black">{isRtl ? 'طلبات' : 'Orders'}</span>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsBulkStatusModalOpen(true)}
                  className="p-3 hover:bg-slate-800 dark:hover:bg-slate-100 rounded-2xl transition-all flex flex-col items-center gap-1"
                  title={isRtl ? 'تغيير الحالة' : 'Change Status'}
                >
                  <Layers className="w-5 h-5" />
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={downloadSelectedOrdersCSV}
                  className="p-3 hover:bg-slate-800 dark:hover:bg-slate-100 rounded-2xl transition-all flex flex-col items-center gap-1"
                  title={isRtl ? 'تصدير CSV' : 'Export CSV'}
                >
                  <Download className="w-5 h-5" />
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleSyncWithGoogleSheets}
                  disabled={isSyncing}
                  className="p-3 hover:bg-emerald-500/20 text-emerald-500 rounded-2xl transition-all flex flex-col items-center gap-1"
                  title={isRtl ? 'مزامنة Google Sheets' : 'Sync Google Sheets'}
                >
                  {isSyncing ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileText className="w-5 h-5" />}
                </motion.button>
                <motion.button 
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsBulkDeleteModalOpen(true)}
                  className="p-3 hover:bg-rose-500/20 text-rose-500 rounded-2xl transition-all flex flex-col items-center gap-1"
                  title={isRtl ? 'حذف' : 'Delete'}
                >
                  <Trash2 className="w-5 h-5" />
                </motion.button>
                <div className="w-px h-10 bg-slate-800 dark:bg-slate-200 mx-2 opacity-20" />
                <motion.button 
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setSelectedOrderIds([])}
                  className="p-3 hover:bg-slate-800 dark:hover:bg-slate-100 rounded-2xl transition-all"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Status Modal */}
      <AnimatePresence>
        {isBulkStatusModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-8 shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-6 text-center">
                {isRtl ? 'تغيير حالة الطلبات المختارة' : 'Change Status for Selected Orders'}
              </h3>
              <div className="space-y-4">
                <select 
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as OrderStatus)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl py-4 px-6 font-bold outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{isRtl ? 'اختر الحالة الجديدة...' : 'Select New Status...'}</option>
                  {statusStats.displayStatuses.map(status => (
                    <option key={status.id} value={status.id}>{status.label}</option>
                  ))}
                </select>
                
                <div className="flex gap-3 pt-4">
                  <button 
                    onClick={() => setIsBulkStatusModalOpen(false)}
                    className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black rounded-2xl hover:bg-slate-200 transition-all"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button 
                    onClick={handleBulkStatusUpdate}
                    disabled={!bulkStatus || isSubmitting}
                    className="flex-1 py-4 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : (isRtl ? 'تحديث الكل' : 'Update All')}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Bulk Delete Modal */}
      <AnimatePresence>
        {isBulkDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl p-8 shadow-2xl border border-slate-200 dark:border-slate-800 text-center"
            >
              <div className="w-20 h-20 bg-rose-500/10 text-rose-500 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-10 h-10" />
              </div>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">
                {isRtl ? 'حذف الطلبات المختارة؟' : 'Delete Selected Orders?'}
              </h3>
              <p className="text-slate-500 font-medium mb-8">
                {isRtl 
                  ? `أنت على وشك حذف ${selectedOrderIds.length} طلبات. لا يمكن التراجع عن هذا الإجراء.` 
                  : `You are about to delete ${selectedOrderIds.length} orders. This action cannot be undone.`}
              </p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setIsBulkDeleteModalOpen(false)}
                  className="flex-1 py-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black rounded-2xl hover:bg-slate-200 transition-all"
                >
                  {isRtl ? 'تراجع' : 'Back'}
                </button>
                <button 
                  onClick={handleBulkDelete}
                  disabled={isSubmitting}
                  className="flex-1 py-4 bg-rose-600 text-white font-black rounded-2xl hover:bg-rose-700 transition-all shadow-xl shadow-rose-500/20 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : (isRtl ? 'نعم، احذف الكل' : 'Yes, Delete All')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800"
            >
              <div className={cn("p-8 border-b dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50", isRtl ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                  <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                    {editingOrder ? <Edit2 className="w-6 h-6" /> : <Plus className="w-6 h-6" />}
                  </div>
                  <div className={isRtl ? "text-right" : ""}>
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-tight">
                      {editingOrder ? (isRtl ? 'تعديل الطلب' : 'Edit Order') : (isRtl ? 'إضافة طلب جديد' : 'Create New Order')}
                    </h3>
                    <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mt-1">
                      {editingOrder ? `#${editingOrder.orderNumber}` : (isRtl ? 'أدخل تفاصيل الطلب أدناه' : 'Enter order details below')}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)} 
                  className="p-3 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all"
                  disabled={isSubmitting}
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form 
                key={editingOrder ? `edit-${editingOrder.id}` : 'new-order'}
                onSubmit={handleSubmit} 
                className="p-8 space-y-8 max-h-[70vh] overflow-y-auto no-scrollbar"
              >
                {/* Section: Customer Information */}
                <div className="space-y-6">
                  <div className={cn("flex items-center gap-3 pb-2 border-b border-slate-100 dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                    <User className="w-5 h-5 text-blue-500" />
                    <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">
                      {isRtl ? 'معلومات العميل' : 'Customer Information'}
                    </h4>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'اسم العميل الكامل' : 'Full Customer Name'}
                      </label>
                      <input 
                        name="customerName" 
                        defaultValue={editingOrder?.customerName}
                        required 
                        placeholder={isRtl ? 'أدخل الاسم...' : 'Enter name...'}
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all", isRtl ? "text-right" : "")} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'رقم الهاتف' : 'Phone Number'}
                      </label>
                      <input 
                        name="phone" 
                        defaultValue={editingOrder?.phone}
                        required 
                        placeholder="06XXXXXXXX"
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all", isRtl ? "text-right" : "")} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'المدينة' : 'City'}
                      </label>
                      <input 
                        name="city" 
                        list="moroccan-cities"
                        defaultValue={editingOrder?.city}
                        required 
                        placeholder={isRtl ? 'اختر المدينة...' : 'Select city...'}
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all", isRtl ? "text-right" : "")} 
                      />
                      <datalist id="moroccan-cities">
                        {MOROCCAN_CITIES.map(city => (
                          <option key={city} value={city} />
                        ))}
                      </datalist>
                    </div>
                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'العنوان الكامل' : 'Full Address'}
                      </label>
                      <input 
                        name="address" 
                        defaultValue={editingOrder?.address}
                        required 
                        placeholder={isRtl ? 'أدخل العنوان...' : 'Enter address...'}
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all", isRtl ? "text-right" : "")} 
                      />
                    </div>
                  </div>
                </div>

                {/* Section: Product Details */}
                <div className="space-y-6">
                  <div className={cn("flex items-center gap-3 pb-2 border-b border-slate-100 dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                    <Package className="w-5 h-5 text-purple-500" />
                    <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">
                      {isRtl ? 'تفاصيل المنتج' : 'Product Details'}
                    </h4>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'المنتج' : 'Product'}
                      </label>
                      <select 
                        name="productId" 
                        value={selectedProductId}
                        onChange={(e) => setSelectedProductId(e.target.value)}
                        required 
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all appearance-none cursor-pointer", isRtl ? "text-right" : "")}
                      >
                        <option value="">{isRtl ? 'اختر المنتج...' : 'Select Product...'}</option>
                        {products.map(p => (
                          <option key={p.id} value={p.id}>{p.name} - {p.sellingPrice} MAD</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'الكمية' : 'Quantity'}
                      </label>
                      <input 
                        name="quantity" 
                        type="number" 
                        defaultValue={editingOrder?.items[0]?.quantity || "1"} 
                        min="1" 
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all", isRtl ? "text-right" : "")} 
                      />
                    </div>

                    {selectedProductId && products.find(p => p.id === selectedProductId)?.variants && (products.find(p => p.id === selectedProductId)?.variants?.length || 0) > 0 && (
                      <div className="space-y-2">
                        <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                          {isRtl ? 'المتغير (المقاس/اللون)' : 'Variant (Size/Color)'}
                        </label>
                        <select 
                          name="variantId" 
                          value={selectedVariantId}
                          onChange={(e) => setSelectedVariantId(e.target.value)}
                          className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all appearance-none cursor-pointer", isRtl ? "text-right" : "")}
                        >
                          <option value="">{isRtl ? 'اختر المتغير...' : 'Select Variant...'}</option>
                          {products.find(p => p.id === selectedProductId)?.variants?.map(v => (
                            <option key={v.id} value={v.id}>{v.name} ({isRtl ? 'المخزون' : 'Stock'}: {v.stock})</option>
                          ))}
                        </select>
                      </div>
                    )}

                    {selectedProductId && products.find(p => p.id === selectedProductId)?.imageUrl && (
                      <div className={cn("md:col-span-2 flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700", isRtl ? "flex-row-reverse" : "")}>
                        <img 
                          src={products.find(p => p.id === selectedProductId)?.imageUrl || undefined} 
                          alt="Product" 
                          className="w-16 h-16 object-cover rounded-xl border-2 border-white dark:border-slate-600 shadow-sm"
                          referrerPolicy="no-referrer"
                        />
                        <div className={isRtl ? "text-right" : ""}>
                          <p className="text-sm font-black text-slate-900 dark:text-white">
                            {products.find(p => p.id === selectedProductId)?.name}
                          </p>
                          <p className="text-xs font-bold text-blue-600">
                            {products.find(p => p.id === selectedProductId)?.sellingPrice} MAD
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section: Shipping & Status */}
                <div className="space-y-6 pb-4">
                  <div className={cn("flex items-center gap-3 pb-2 border-b border-slate-100 dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                    <Truck className="w-5 h-5 text-emerald-500" />
                    <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest">
                      {isRtl ? 'الشحن والحالة' : 'Shipping & Status'}
                    </h4>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'حالة الطلب' : 'Order Status'}
                      </label>
                      <select 
                        name="status" 
                        defaultValue={editingOrder?.status || 'Nouveau'}
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all appearance-none cursor-pointer", isRtl ? "text-right" : "")}
                      >
                        {(settings?.orderStatuses || DEFAULT_STATUSES).map(s => (
                          <option key={s.id} value={s.id}>{isRtl ? s.labelAr : s.label}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'شركة التوصيل' : 'Shipping Company'}
                      </label>
                      <select 
                        name="provider" 
                        defaultValue={editingOrder?.provider}
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all appearance-none cursor-pointer", isRtl ? "text-right" : "")} 
                      >
                        <option value="">{isRtl ? 'اختر الشركة...' : 'Select Company...'}</option>
                        {settings?.shippingCompanies?.map(company => (
                          <option key={company.id} value={company.name}>{company.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'رقم التتبع' : 'Tracking Number'}
                      </label>
                      <input 
                        name="trackingNumber" 
                        defaultValue={editingOrder?.trackingNumber}
                        placeholder={isRtl ? 'أدخل رقم التتبع...' : 'Enter tracking number...'}
                        className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all", isRtl ? "text-right" : "")} 
                      />
                    </div>

                    <div className="space-y-2">
                      <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                        {isRtl ? 'تكلفة الشحن' : 'Shipping Cost'}
                      </label>
                      <div className="relative">
                        <input 
                          name="shippingCost" 
                          type="number" 
                          defaultValue={editingOrder?.shippingCost || "0"} 
                          className={cn("w-full bg-slate-50 dark:bg-slate-800 border-2 border-transparent focus:border-blue-500 rounded-2xl py-3.5 px-5 text-sm font-bold outline-none transition-all", isRtl ? "text-right" : "")} 
                        />
                        <span className={cn("absolute inset-y-0 flex items-center px-4 text-[10px] font-black text-slate-400 uppercase", isRtl ? "left-0" : "right-0")}>MAD</span>
                      </div>
                    </div>
                  </div>
                </div>
              </form>

              <div className="p-8 bg-slate-50/50 dark:bg-slate-800/50 border-t dark:border-slate-800 flex gap-4">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-black rounded-2xl hover:bg-slate-50 transition-all"
                >
                  {isRtl ? 'إلغاء' : 'Cancel'}
                </button>
                <button 
                  onClick={() => {
                    const form = document.querySelector('form');
                    if (form) form.requestSubmit();
                  }}
                  disabled={isSubmitting}
                  className="flex-[2] py-4 bg-blue-600 text-white font-black rounded-2xl hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      {isRtl ? 'جاري الحفظ...' : 'Saving...'}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      {editingOrder ? (isRtl ? 'تحديث الطلب' : 'Update Order') : (isRtl ? 'إنشاء الطلب' : 'Create Order')}
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isStatusModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsStatusModalOpen(false)}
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
                  {isRtl ? 'إدارة حالات الطلب' : 'Manage Order Statuses'}
                </h3>
                <button onClick={() => setIsStatusModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
                <div className="space-y-4">
                  {settings?.orderStatuses?.map((status) => (
                    <div key={status.id} className={cn("p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row gap-4 items-center", isRtl ? "md:flex-row-reverse" : "")}>
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-2 w-full">
                        <input 
                          type="text" 
                          value={status.label}
                          onChange={(e) => handleUpdateStatus(status.id, 'label', e.target.value)}
                          placeholder="Label (EN)"
                          className={cn("bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm", isRtl ? "text-right" : "")}
                        />
                        <input 
                          type="text" 
                          value={status.labelAr}
                          onChange={(e) => handleUpdateStatus(status.id, 'labelAr', e.target.value)}
                          placeholder="الاسم (AR)"
                          className={cn("bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm", isRtl ? "text-right" : "")}
                        />
                        <select 
                          value={status.color}
                          onChange={(e) => handleUpdateStatus(status.id, 'color', e.target.value)}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-sm"
                        >
                          <option value="bg-blue-100 text-blue-700">Blue</option>
                          <option value="bg-emerald-100 text-emerald-700">Green</option>
                          <option value="bg-amber-100 text-amber-700">Amber</option>
                          <option value="bg-rose-100 text-rose-700">Rose</option>
                          <option value="bg-purple-100 text-purple-700">Purple</option>
                          <option value="bg-slate-100 text-slate-700">Slate</option>
                        </select>
                      </div>
                      <button 
                        onClick={() => handleDeleteStatus(status.id)}
                        className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                  <button 
                    onClick={handleAddStatus}
                    className="w-full py-3 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:border-blue-500 hover:text-blue-500 transition-all flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    {isRtl ? 'إضافة حالة جديدة' : 'Add New Status'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {viewingOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewingOrder(null)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-3xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden border dark:border-slate-800"
            >
              <div className={cn("p-6 border-b dark:border-slate-800 flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                <div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                    {isRtl ? 'تفاصيل الطلب' : 'Order Details'}
                  </h3>
                  <p className="text-sm text-blue-600 font-mono">{viewingOrder.orderNumber}</p>
                </div>
                <div className={cn("flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                  <button 
                    onClick={() => {
                      const orderToEdit = viewingOrder;
                      setViewingOrder(null);
                      openEditModal(orderToEdit);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-xs font-bold hover:bg-blue-100 transition-all"
                  >
                    <Edit2 className="w-4 h-4" />
                    {isRtl ? 'تعديل' : 'Edit'}
                  </button>
                  <button onClick={() => setViewingOrder(null)} className="p-2 text-slate-400 hover:text-slate-600">
                    <X className="w-6 h-6" />
                  </button>
                </div>
              </div>
              <div className="p-6 space-y-8 max-h-[80vh] overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Customer Info */}
                  <div className="space-y-4">
                    <h4 className={cn("font-bold text-slate-900 dark:text-white flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                      <User className="w-4 h-4 text-blue-500" />
                      {isRtl ? 'معلومات العميل' : 'Customer Information'}
                    </h4>
                    <div className={cn("space-y-2 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl", isRtl ? "text-right" : "")}>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{viewingOrder.customerName}</p>
                      <p className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-2 justify-end md:justify-start">
                        <Phone className="w-3 h-3" /> {viewingOrder.phone}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400 flex items-center gap-2 justify-end md:justify-start">
                        <MapPin className="w-3 h-3" /> {viewingOrder.city}, {viewingOrder.address}
                      </p>
                    </div>
                  </div>

                  {/* Shipping Info */}
                  <div className="space-y-4">
                    <h4 className={cn("font-bold text-slate-900 dark:text-white flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                      <Truck className="w-4 h-4 text-blue-500" />
                      {isRtl ? 'الشحن والتوصيل' : 'Shipping & Delivery'}
                    </h4>
                    <div className={cn("space-y-2 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl", isRtl ? "text-right" : "")}>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">{isRtl ? 'الشركة' : 'Provider'}</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{viewingOrder.provider || '---'}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">{isRtl ? 'رقم التتبع' : 'Tracking #'}</span>
                        <span className="text-sm font-mono text-blue-600 font-bold">{viewingOrder.trackingNumber || '---'}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">{isRtl ? 'تكلفة الشحن' : 'Shipping Cost'}</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{viewingOrder.shippingCost} MAD</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="space-y-4">
                  <h4 className={cn("font-bold text-slate-900 dark:text-white flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    {isRtl ? 'الملخص المالي' : 'Financial Summary'}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className={cn("p-4 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-2", isRtl ? "text-right" : "")}>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">{isRtl ? 'سعر البيع' : 'Selling Price'}</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{viewingOrder.totalPrice} MAD</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">{isRtl ? 'سعر الشراء' : 'Buying Price'}</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{viewingOrder.buyingPrice || 0} MAD</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">{isRtl ? 'تكلفة الشحن' : 'Shipping Cost'}</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{viewingOrder.shippingCost} MAD</span>
                      </div>
                    </div>
                    <div className={cn("p-4 bg-slate-50 dark:bg-slate-800 rounded-xl space-y-2", isRtl ? "text-right" : "")}>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">{isRtl ? 'تكلفة التغليف' : 'Packaging Cost'}</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{viewingOrder.packagingCost || 0} MAD</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-500">{isRtl ? 'تكلفة التأكيد' : 'Confirmation Cost'}</span>
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{viewingOrder.confirmationCost || 0} MAD</span>
                      </div>
                      <div className="pt-2 border-t dark:border-slate-700 flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-500">{isRtl ? 'الربح المتوقع' : 'Expected Profit'}</span>
                        <span className={cn(
                          "text-sm font-black",
                          calculateOrderProfit(viewingOrder, settings) >= 0 ? "text-emerald-600" : "text-rose-600"
                        )}>
                          {calculateOrderProfit(viewingOrder, settings).toLocaleString()} MAD
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Product Info */}
                <div className="space-y-4">
                  <h4 className={cn("font-bold text-slate-900 dark:text-white flex items-center gap-2", isRtl ? "flex-row-reverse" : "")}>
                    <Package className="w-4 h-4 text-blue-500" />
                    {isRtl ? 'المنتجات' : 'Products'}
                  </h4>
                  <div className="space-y-3">
                    {viewingOrder.items.map((item, idx) => {
                      const product = products.find(p => p.id === item.productId);
                      return (
                        <div key={idx} className={cn("flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700", isRtl ? "flex-row-reverse" : "")}>
                          <div className="w-16 h-16 rounded-lg bg-white dark:bg-slate-900 overflow-hidden border border-slate-200 dark:border-slate-700 flex-shrink-0">
                            {product?.imageUrl ? (
                              <img src={product.imageUrl} alt={item.productName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <Package className="w-8 h-8 m-4 text-slate-300" />
                            )}
                          </div>
                          <div className="flex-1">
                            <p className={cn("font-bold text-slate-900 dark:text-white", isRtl ? "text-right" : "")}>
                              {item.productName}
                              {item.variantName && (
                                <span className={cn("text-[10px] text-blue-500 font-black uppercase tracking-widest", isRtl ? "mr-2" : "ml-2")}>
                                  ({item.variantName})
                                </span>
                              )}
                            </p>
                            <div className={cn("flex items-center gap-4 mt-1", isRtl ? "flex-row-reverse" : "")}>
                              <span className="text-xs text-slate-500">{isRtl ? 'الكمية:' : 'Qty:'} {item.quantity}</span>
                              <span className="text-xs text-slate-500">{isRtl ? 'السعر:' : 'Price:'} {item.price} MAD</span>
                            </div>
                          </div>
                          <div className={isRtl ? "text-left" : "text-right"}>
                            <p className="text-lg font-black text-blue-600">{item.price * item.quantity} MAD</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Summary */}
                <div className="pt-4 border-t dark:border-slate-800 space-y-4">
                  <div className={cn("flex justify-between items-center", isRtl ? "flex-row-reverse" : "")}>
                    <div className={isRtl ? "text-right" : ""}>
                      <span className="text-slate-500 font-bold">{isRtl ? 'المجموع الكلي' : 'Total Amount'}</span>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
                        {viewingOrder.items.reduce((sum, i) => sum + i.quantity, 0)} {isRtl ? 'قطع' : 'Items'}
                      </p>
                    </div>
                    <span className="text-3xl font-black text-slate-900 dark:text-white">{viewingOrder.totalPrice} MAD</span>
                  </div>
                  
                  <div className={cn("flex justify-between items-center p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700", isRtl ? "flex-row-reverse" : "")}>
                    <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", calculateOrderProfit(viewingOrder, settings) >= 0 ? "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600" : "bg-rose-100 dark:bg-rose-900/30 text-rose-600")}>
                        <TrendingUp className={cn("w-5 h-5", calculateOrderProfit(viewingOrder, settings) < 0 && "rotate-180")} />
                      </div>
                      <div className={isRtl ? "text-right" : ""}>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{isRtl ? 'صافي الربح' : 'Net Profit'}</p>
                        <p className={cn("text-lg font-black leading-none", calculateOrderProfit(viewingOrder, settings) >= 0 ? "text-emerald-600" : "text-rose-600")}>
                          {calculateOrderProfit(viewingOrder, settings).toLocaleString()} <span className="text-xs opacity-60">MAD</span>
                        </p>
                      </div>
                    </div>
                    <div className={isRtl ? "text-right" : "text-right"}>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{isRtl ? 'الحالة' : 'Status'}</p>
                      <span className={cn(
                        "text-xs font-black uppercase tracking-widest px-2 py-1 rounded-lg",
                        statusStats.displayStatuses.find(s => s.id === viewingOrder.status)?.bg || "bg-slate-100 dark:bg-slate-800",
                        statusStats.displayStatuses.find(s => s.id === viewingOrder.status)?.color || "text-slate-600 dark:text-slate-400"
                      )}>
                        {statusStats.displayStatuses.find(s => s.id === viewingOrder.status)?.label || viewingOrder.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
