import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useOffline } from './useOffline';
import { Invoice, OrderItem } from '../types';
import { toast } from 'sonner';

export const useInvoices = () => {
  const { invoices, products, settings, addInvoice, updateInvoice, deleteInvoice } = useOffline();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'unpaid' | 'cancelled' | 'draft'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  
  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  const [formData, setFormData] = useState<Partial<Invoice>>({
    invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
    customerName: '',
    customerPhone: '',
    customerAddress: '',
    customerCity: '',
    date: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    items: [],
    totalAmount: 0,
    status: 'unpaid',
    priority: 'medium',
    type: 'invoice',
    notes: '',
    logo: storeSettings?.logo || ''
  });

  const [selectedProduct, setSelectedProduct] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (location.state?.openModal) {
      setIsModalOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  useEffect(() => {
    if (editingInvoice) {
      setFormData(editingInvoice);
    } else {
      resetForm();
    }
  }, [editingInvoice, storeSettings]);

  const resetForm = () => {
    setFormData({
      invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
      customerName: '',
      customerPhone: '',
      customerAddress: '',
      customerCity: '',
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      items: [],
      totalAmount: 0,
      status: 'unpaid',
      type: 'invoice',
      notes: '',
      logo: storeSettings?.logo || ''
    });
  };

  const handleAddProduct = () => {
    const product = products.find(p => p.id === selectedProduct);
    if (!product) return;

    const newItem: OrderItem = {
      productId: product.id,
      productName: product.name,
      quantity: quantity,
      price: product.sellingPrice
    };

    setFormData(prev => ({
      ...prev,
      items: [...(prev.items || []), newItem],
      totalAmount: (prev.totalAmount || 0) + (newItem.price * newItem.quantity)
    }));
    setSelectedProduct('');
    setQuantity(1);
  };

  const handleRemoveProduct = (index: number) => {
    const item = formData.items![index];
    setFormData(prev => ({
      ...prev,
      items: prev.items!.filter((_, i) => i !== index),
      totalAmount: prev.totalAmount! - (item.price * item.quantity)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const invoiceData = {
      ...formData,
      id: editingInvoice?.id || crypto.randomUUID(),
      createdAt: editingInvoice?.createdAt || new Date().toISOString()
    } as Invoice;

    try {
      if (editingInvoice) {
        await updateInvoice(editingInvoice.id, invoiceData);
        toast.success(isRtl ? 'تم تحديث الفاتورة' : 'Invoice updated');
      } else {
        await addInvoice(invoiceData);
        toast.success(isRtl ? 'تمت إضافة الفاتورة' : 'Invoice added');
      }
      setIsModalOpen(false);
      setEditingInvoice(null);
      resetForm();
    } catch (error) {
      toast.error(isRtl ? 'فشل حفظ الفاتورة' : 'Failed to save invoice');
    }
  };

  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         inv.customerName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return {
    invoices: filteredInvoices,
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
  };
};
