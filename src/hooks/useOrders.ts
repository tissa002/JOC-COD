import { useState, useMemo, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useOffline } from './useOffline';
import { ordersService } from '../services';
import { Order, Product, Customer, StoreSettings } from '../types';
import { sendWhatsAppMessage } from '../lib/whatsapp';

export const useOrders = () => {
  const { 
    orders, 
    products, 
    customers, 
    settings, 
    addOrder, 
    updateOrder, 
    deleteOrder, 
    updateProduct, 
    addCustomer 
  } = useOffline();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [customerFilter, setCustomerFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({
    start: '',
    end: ''
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState('');

  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';
  const location = useLocation();

  useEffect(() => {
    if (location.state?.openModal) {
      setIsModalOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const statuses = useMemo(() => {
    const defaultStatuses = [
      { id: 'New order', label: 'New order', labelAr: 'طلب جديد', color: '#3b82f6' },
      { id: 'Confirmer', label: 'Confirmer', labelAr: 'تأكيد', color: '#10b981' },
      { id: 'Expédié', label: 'Expédié', labelAr: 'تم الشحن', color: '#8b5cf6' },
      { id: 'Livre', label: 'Livre', labelAr: 'تم التوصيل', color: '#059669' },
      { id: 'Annuler', label: 'Annuler', labelAr: 'ملغي', color: '#f43f5e' },
      { id: 'Refus', label: 'Refus', labelAr: 'مرفوض', color: '#e11d48' },
      { id: 'Retourner', label: 'Retourner', labelAr: 'مرتجع', color: '#64748b' },
      { id: 'Report', label: 'Report', labelAr: 'مؤجل', color: '#f59e0b' },
      { id: 'Pa de stock', label: 'Pa de stock', labelAr: 'لا يوجد مخزون', color: '#94a3b8' },
    ];
    return storeSettings?.orderStatuses || defaultStatuses;
  }, [storeSettings?.orderStatuses]);

  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      const orderNum = order.orderNumber || '';
      const name = order.customerName || '';
      const phone = order.phone || '';
      
      const matchesSearch = 
        orderNum.toLowerCase().includes(searchTerm.toLowerCase()) ||
        name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        phone.includes(searchTerm);
      
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const matchesPriority = priorityFilter === 'all' || order.priority === priorityFilter;
      const matchesCustomer = customerFilter === 'all' || order.customerName === customerFilter;
      
      let matchesDate = true;
      if (dateRange.start) {
        matchesDate = matchesDate && new Date(order.date) >= new Date(dateRange.start);
      }
      if (dateRange.end) {
        const endDate = new Date(dateRange.end);
        endDate.setHours(23, 59, 59, 999);
        matchesDate = matchesDate && new Date(order.date) <= endDate;
      }
      
      return matchesSearch && matchesStatus && matchesPriority && matchesCustomer && matchesDate;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [orders, searchTerm, statusFilter, priorityFilter, customerFilter, dateRange]);

  const handleStatusChange = useCallback(async (order: Order, newStatus: string) => {
    try {
      await ordersService.updateStatus(order, newStatus, storeSettings);
      toast.success(isRtl ? 'تم تحديث حالة الطلب' : 'Order status updated');
    } catch (error) {
      console.error('Status change error:', error);
      toast.error(isRtl ? 'فشل تحديث الحالة' : 'Failed to update status');
    }
  }, [ordersService, storeSettings, isRtl]);

  const handleBulkStatusUpdate = useCallback(async () => {
    if (!bulkStatus) return;
    
    try {
      await ordersService.bulkUpdateStatus(selectedOrders, bulkStatus, storeSettings);
      
      toast.success(isRtl ? 'تم تحديث حالة الطلبات' : 'Updated orders status');
      setSelectedOrders([]);
      setIsBulkModalOpen(false);
      setBulkStatus('');
    } catch (error) {
      console.error('Bulk update error:', error);
      toast.error(isRtl ? 'حدث خطأ أثناء التحديث الجماعي' : 'Error during bulk update');
    }
  }, [bulkStatus, selectedOrders, ordersService, storeSettings, isRtl]);

  const handleBulkDelete = useCallback(async () => {
    if (!window.confirm(isRtl ? `هل أنت متأكد من حذف ${selectedOrders.length} طلبات؟` : `Are you sure you want to delete ${selectedOrders.length} orders?`)) {
      return;
    }

    try {
      await ordersService.bulkDelete(selectedOrders);
      toast.success(isRtl ? 'تم حذف الطلبات بنجاح' : 'Successfully deleted orders');
      setSelectedOrders([]);
    } catch (error) {
      console.error('Bulk delete error:', error);
      toast.error(isRtl ? 'حدث خطأ أثناء الحذف الجماعي' : 'Error during bulk delete');
    }
  }, [selectedOrders, ordersService, isRtl]);

  return {
    orders,
    products,
    customers,
    settings: storeSettings,
    isRtl,
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    filteredOrders,
    selectedOrders,
    setSelectedOrders,
    isModalOpen,
    setIsModalOpen,
    isCustomerModalOpen,
    setIsCustomerModalOpen,
    isBulkModalOpen,
    setIsBulkModalOpen,
    editingOrder,
    setEditingOrder,
    viewingOrder,
    setViewingOrder,
    bulkStatus,
    setBulkStatus,
    statuses,
    handleStatusChange,
    handleBulkStatusUpdate,
    handleBulkDelete,
    addOrder,
    updateOrder,
    deleteOrder,
    addCustomer
  };
};
