import { useState, useMemo, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useOffline } from './useOffline';
import { Customer, Order } from '../types';

export const useCustomers = () => {
  const { customers, orders, settings, addCustomer, updateCustomer, deleteCustomer } = useOffline();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<Customer | null>(null);

  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  useEffect(() => {
    if (location.state?.openModal) {
      setIsModalOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const filteredCustomers = useMemo(() => {
    return customers.filter(customer => {
      const name = customer.name || '';
      const phone = customer.phone || '';
      const city = customer.city || '';
      return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             phone.includes(searchTerm) ||
             city.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [customers, searchTerm]);

  const getCustomerOrders = (phone: string) => {
    return orders.filter(o => o.phone === phone).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const getReliabilityScore = (phone: string) => {
    const customerOrders = getCustomerOrders(phone);
    if (customerOrders.length === 0) return 0;
    const delivered = customerOrders.filter(o => o.status === 'Livre').length;
    return Math.round((delivered / customerOrders.length) * 100);
  };

  return {
    customers,
    filteredCustomers,
    settings: storeSettings,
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
  };
};
