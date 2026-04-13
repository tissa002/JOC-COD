import React, { useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  User, 
  ShoppingCart, 
  History,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';
import { useCustomers } from '../hooks/useCustomers';
import { Customer } from '../types';

// Modular Components
import CustomerCard from '../components/customers/CustomerCard';
import CustomerModal from '../components/customers/CustomerModal';
import CustomerHistoryModal from '../components/customers/CustomerHistoryModal';

const Customers: React.FC = () => {
  const {
    customers,
    filteredCustomers,
    isRtl,
    searchTerm,
    setSearchTerm,
    isModalOpen,
    setIsModalOpen,
    editingCustomer,
    setEditingCustomer,
    viewingCustomer,
    setViewingCustomer,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    getCustomerOrders,
    getReliabilityScore
  } = useCustomers();

  const [formData, setFormData] = useState<Partial<Customer>>({
    name: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    notes: ''
  });

  useEffect(() => {
    if (editingCustomer) {
      setFormData(editingCustomer);
    } else {
      setFormData({
        name: '',
        phone: '',
        email: '',
        address: '',
        city: '',
        notes: ''
      });
    }
  }, [editingCustomer]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const customerData = {
      ...formData,
      id: editingCustomer?.id || crypto.randomUUID(),
      totalOrders: editingCustomer?.totalOrders || 0,
      totalSpent: editingCustomer?.totalSpent || 0,
      createdAt: editingCustomer?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as Customer;

    if (editingCustomer) {
      await updateCustomer(editingCustomer.id, customerData);
      toast.success(isRtl ? 'تم تحديث العميل بنجاح' : 'Customer updated successfully');
    } else {
      await addCustomer(customerData);
      toast.success(isRtl ? 'تم إضافة العميل بنجاح' : 'Customer added successfully');
    }
    setIsModalOpen(false);
    setEditingCustomer(null);
  }, [formData, editingCustomer, updateCustomer, addCustomer, isRtl, setIsModalOpen, setEditingCustomer]);

  const handleEdit = useCallback((c: Customer) => {
    setEditingCustomer(c);
    setIsModalOpen(true);
  }, [setEditingCustomer, setIsModalOpen]);

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-primary to-secondary p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <User className="w-8 h-8 text-primary" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'إدارة العملاء' : 'Customers Management'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <History className="w-4 h-4 text-primary" />
              {isRtl ? 'تتبع سجل عملائك وموثوقيتهم' : 'Track your customer history and reliability'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="app-card border-none shadow-soft py-2 px-4 flex items-center gap-3 bg-white dark:bg-slate-900">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shadow-sm">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{isRtl ? 'إجمالي العملاء' : 'Total Customers'}</p>
              <p className="text-xl font-black text-slate-900 dark:text-white leading-none tracking-tighter">{customers.length}</p>
            </div>
          </div>
          <button 
            onClick={() => { setEditingCustomer(null); setIsModalOpen(true); }}
            className="btn-primary py-3 px-6 text-xs shadow-vibrant"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'عميل جديد' : 'New Customer'}</span>
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="app-card border-none shadow-soft p-4 lg:p-6">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
            <Search className="w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors" />
          </div>
          <input 
            type="text" 
            placeholder={isRtl ? 'بحث باسم العميل، الهاتف، أو المدينة...' : 'Search by name, phone, or city...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-14 py-4 rounded-[1.5rem] bg-slate-50 dark:bg-slate-800/50 border-transparent focus:bg-white dark:focus:bg-slate-800"
          />
        </div>
      </div>

      {/* Customers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
        {filteredCustomers.map((customer) => (
          <CustomerCard 
            key={customer.id}
            customer={customer}
            score={getReliabilityScore(customer.phone)}
            customerOrders={getCustomerOrders(customer.phone)}
            onEdit={handleEdit}
            onDelete={deleteCustomer}
            onViewHistory={setViewingCustomer}
            isRtl={isRtl}
          />
        ))}
      </div>

      {/* Empty State */}
      {filteredCustomers.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center">
          <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-slate-300 mx-auto mb-6">
            <User className="w-10 h-10" />
          </div>
          <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">
            {isRtl ? 'لا يوجد عملاء' : 'No Customers Found'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-medium max-w-xs mx-auto">
            {isRtl ? 'سيظهر العملاء هنا تلقائياً عند إنشاء طلبيات جديدة.' : 'Customers will appear here automatically when new orders are created.'}
          </p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="mt-8 px-8 py-3 bg-blue-600 text-white rounded-2xl font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20"
          >
            {isRtl ? 'إضافة عميل جديد' : 'Add New Customer'}
          </button>
        </div>
      )}

      {/* Modals */}
      <CustomerModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingCustomer={editingCustomer}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        isRtl={isRtl}
      />

      <CustomerHistoryModal 
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
        orders={viewingCustomer ? getCustomerOrders(viewingCustomer.phone) : []}
        isRtl={isRtl}
      />
    </div>
  );
};

export default Customers;
