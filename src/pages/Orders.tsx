import React, { useState, useMemo, useCallback } from 'react';
import { 
  Plus, 
  ShoppingCart, 
  Truck,
  XCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';
import { useOrders } from '../hooks/useOrders';
import { Order, Product } from '../types';

// Modular Components
import OrderRow from '../components/orders/OrderRow';
import OrderStats from '../components/orders/OrderStats';
import OrderFilters from '../components/orders/OrderFilters';
import OrderModal from '../components/orders/OrderModal';
import OrderViewModal from '../components/orders/OrderViewModal';
import BulkActionsBar from '../components/orders/BulkActionsBar';
import BulkStatusModal from '../components/orders/BulkStatusModal';
import CustomerModal from '../components/orders/CustomerModal';

const Orders: React.FC = () => {
  const {
    orders,
    products,
    settings,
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
  } = useOrders();

  const [formData, setFormData] = useState<Partial<Order>>({
    customerName: '',
    phone: '',
    address: '',
    city: '',
    status: 'New order',
    priority: 'medium',
    items: [],
    totalPrice: 0,
    shippingCost: 0,
    adSpend: 0,
    packagingCost: 0,
    extraExpenses: 0,
    buyingPrice: 0
  });

  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    city: '',
    address: ''
  });

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach(p => map.set(p.id, p));
    return map;
  }, [products]);

  const selectedOrdersSet = useMemo(() => new Set(selectedOrders), [selectedOrders]);

  const handleAddCustomer = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const customer = {
      ...newCustomer,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    };
    await addCustomer(customer);
    setFormData(prev => ({
      ...prev,
      customerName: customer.name,
      phone: customer.phone,
      city: customer.city,
      address: customer.address
    }));
    setIsCustomerModalOpen(false);
    setNewCustomer({ name: '', phone: '', city: '', address: '' });
    toast.success(isRtl ? 'تم إضافة العميل بنجاح' : 'Customer added successfully');
  }, [newCustomer, addCustomer, isRtl, setIsCustomerModalOpen]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const orderData = {
      ...formData,
      id: editingOrder?.id || crypto.randomUUID(),
      priority: formData.priority || 'medium',
      orderNumber: editingOrder?.orderNumber || `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
      date: editingOrder?.date || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (editingOrder) {
      await updateOrder(editingOrder.id, orderData);
      toast.success(isRtl ? 'تم تحديث الطلب بنجاح' : 'Order updated successfully');
    } else {
      await addOrder(orderData);
      toast.success(isRtl ? 'تم إضافة الطلب بنجاح' : 'Order added successfully');
    }
    setIsModalOpen(false);
    setEditingOrder(null);
    setFormData({
      customerName: '',
      phone: '',
      address: '',
      city: '',
      status: 'New order',
      items: [],
      totalPrice: 0,
      shippingCost: 0,
      adSpend: 0,
      packagingCost: 0,
      extraExpenses: 0,
      buyingPrice: 0
    });
  }, [formData, editingOrder, updateOrder, addOrder, isRtl, setIsModalOpen, setEditingOrder]);

  const isAllFilteredSelected = useMemo(() => 
    filteredOrders.length > 0 && filteredOrders.every(o => selectedOrdersSet.has(o.id)),
  [filteredOrders, selectedOrdersSet]);

  const toggleAllSelection = useCallback(() => {
    if (isAllFilteredSelected) {
      setSelectedOrders(prev => prev.filter(id => !filteredOrders.some(o => o.id === id)));
    } else {
      setSelectedOrders(prev => {
        const newSelection = [...prev];
        filteredOrders.forEach(o => {
          if (!newSelection.includes(o.id)) newSelection.push(o.id);
        });
        return newSelection;
      });
    }
  }, [isAllFilteredSelected, filteredOrders, setSelectedOrders]);

  const handleSelectOrder = useCallback((id: string) => {
    setSelectedOrders(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  }, [setSelectedOrders]);

  const handleEditOrder = useCallback((order: Order) => {
    setEditingOrder(order); 
    setFormData(order);
    setIsModalOpen(true);
  }, [setEditingOrder, setIsModalOpen]);

  const handleUpdateTracking = useCallback((id: string, tracking: string) => {
    updateOrder(id, { trackingNumber: tracking });
  }, [updateOrder]);

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-primary to-secondary p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <ShoppingCart className="w-8 h-8 text-primary" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'إدارة الطلبيات' : 'Orders Management'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Truck className="w-4 h-4 text-primary" />
              {isRtl ? 'تتبع وإدارة جميع طلبيات عملائك' : 'Track and manage all your customer orders'}
            </p>
          </div>
        </div>
        <button 
          onClick={() => { 
            setEditingOrder(null); 
            setFormData({
              customerName: '',
              phone: '',
              address: '',
              city: '',
              status: 'New order',
              items: [],
              totalPrice: 0,
              shippingCost: settings?.shippingCostDefault || 0,
              adSpend: 0,
              packagingCost: settings?.packagingCostDefault || 0,
              extraExpenses: 0,
              buyingPrice: 0
            });
            setIsModalOpen(true); 
          }}
          className="btn-primary py-4 px-8 text-sm shadow-vibrant"
        >
          <Plus className="w-5 h-5" />
          <span>{isRtl ? 'طلب جديد' : 'New Order'}</span>
        </button>
      </div>

      {/* Stats Overview */}
      <OrderStats orders={orders} isRtl={isRtl} />

      {/* Filters & Search */}
      <OrderFilters 
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        statuses={statuses}
        isRtl={isRtl}
      />

      {/* Orders List (Compact CRM Row Layout) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <th className="p-4 w-10">
                  <input 
                    type="checkbox" 
                    checked={isAllFilteredSelected}
                    onChange={toggleAllSelection}
                    className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary"
                  />
                </th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'المنتج' : 'Product'}</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الطلب والتتبع' : 'Order & Tracking'}</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'العميل' : 'Customer'}</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الحالة' : 'Status'}</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'السعر' : 'Price'}</th>
                <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">{isRtl ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredOrders.map((order) => (
                <OrderRow 
                  key={order.id}
                  order={order}
                  product={productMap.get(order.items[0]?.productId)}
                  statuses={statuses}
                  selected={selectedOrdersSet.has(order.id)}
                  onSelect={handleSelectOrder}
                  onStatusChange={handleStatusChange}
                  onEdit={handleEditOrder}
                  onView={setViewingOrder}
                  onDelete={deleteOrder}
                  onUpdateTracking={handleUpdateTracking}
                  isRtl={isRtl}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Empty State */}
      {filteredOrders.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center">
          <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-6">
            <ShoppingCart className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">
            {isRtl ? 'لا توجد طلبيات' : 'No Orders Found'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-medium max-w-xs mx-auto">
            {isRtl ? 'لم يتم العثور على أي طلبيات تطابق بحثك. ابدأ بإنشاء أول طلب الآن.' : 'No orders found matching your search. Start by creating your first order now.'}
          </p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="mt-8 px-8 py-3 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20"
          >
            {isRtl ? 'إضافة طلب جديد' : 'Add New Order'}
          </button>
        </div>
      )}

      {/* Bulk Actions Bar */}
      <BulkActionsBar 
        selectedCount={selectedOrders.length}
        onStatusUpdate={() => setIsBulkModalOpen(true)}
        onDelete={handleBulkDelete}
        onDeselect={() => setSelectedOrders([])}
        isRtl={isRtl}
      />

      {/* Bulk Status Modal */}
      <BulkStatusModal 
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        statuses={statuses}
        bulkStatus={bulkStatus}
        onBulkStatusChange={setBulkStatus}
        onUpdate={handleBulkStatusUpdate}
        isRtl={isRtl}
      />

      {/* Order Modals */}
      <OrderModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingOrder={editingOrder}
        formData={formData}
        setFormData={setFormData}
        products={products}
        statuses={statuses}
        onSubmit={handleSubmit}
        onAddCustomer={() => setIsCustomerModalOpen(true)}
        isRtl={isRtl}
      />

      <OrderViewModal 
        order={viewingOrder}
        onClose={() => setViewingOrder(null)}
        products={products}
        statuses={statuses}
        isRtl={isRtl}
      />

      <CustomerModal 
        isOpen={isCustomerModalOpen}
        onClose={() => setIsCustomerModalOpen(false)}
        newCustomer={newCustomer}
        setNewCustomer={setNewCustomer}
        onSubmit={handleAddCustomer}
        isRtl={isRtl}
      />
    </div>
  );
};

export default Orders;
