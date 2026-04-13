import { useLiveQuery } from 'dexie-react-hooks';
import { 
  db, 
  syncManager,
  ordersService,
  productsService,
  customersService,
  shippingService,
  profitService,
  settingsService,
  whatsappService,
  invoiceService,
  staffService,
  expenseService,
  debtService,
  automationService
} from '../services';
import { toast } from 'sonner';
import { useCallback } from 'react';

export function useOffline() {
  const orders = useLiveQuery(() => db.orders.toArray()) || [];
  const products = useLiveQuery(() => db.products.toArray()) || [];
  const customers = useLiveQuery(() => db.customers.toArray()) || [];
  const dailyProfits = useLiveQuery(() => db.dailyProfits.toArray()) || [];
  const debts = useLiveQuery(() => db.debts.toArray()) || [];
  const settings = useLiveQuery(() => db.settings.toArray()) || [];
  const automations = useLiveQuery(() => db.automations.toArray()) || [];
  const expenses = useLiveQuery(() => db.expenses.toArray()) || [];
  const shippingCompanies = useLiveQuery(() => db.shippingCompanies.toArray()) || [];
  const invoices = useLiveQuery(() => db.invoices.toArray()) || [];
  const staff = useLiveQuery(() => db.staff.toArray()) || [];

  const updateDailyProfit = useCallback(async (date: string) => {
    try {
      await profitService.updateDailyProfit(date);
    } catch (error) {
      console.error('Failed to update daily profit:', error);
    }
  }, []);

  const addOrder = useCallback(async (order: any) => {
    try {
      await ordersService.add(order);
      const storeSettings = settings[0];
      if (storeSettings?.notifications?.newOrderSound) {
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3');
        audio.play().catch(e => console.error('Failed to play sound:', e));
      }
      toast.success('Order added successfully');
    } catch (error) {
      console.error('Failed to add order:', error);
      toast.error('Failed to add order');
    }
  }, [settings]);

  const updateOrder = useCallback(async (id: string, updates: any) => {
    try {
      await ordersService.update(id, updates);
      toast.success('Order updated successfully');
    } catch (error) {
      console.error('Failed to update order:', error);
      toast.error('Failed to update order');
    }
  }, []);

  const deleteOrder = useCallback(async (id: string) => {
    try {
      await ordersService.delete(id);
      toast.success('Order deleted successfully');
    } catch (error) {
      console.error('Failed to delete order:', error);
      toast.error('Failed to delete order');
    }
  }, []);

  const addProduct = useCallback(async (product: any) => {
    try {
      await productsService.add(product);
      toast.success('Product added successfully');
    } catch (error) {
      console.error('Failed to add product:', error);
      toast.error('Failed to add product');
    }
  }, []);

  const updateProduct = useCallback(async (id: string, updates: any) => {
    try {
      const updatedProduct = await productsService.update(id, updates);
      const storeSettings = settings[0];
      if (storeSettings?.notifications?.lowStock && updatedProduct.stock <= (updatedProduct.lowStockThreshold || 5)) {
        toast.warning(`Low stock alert: ${updatedProduct.name} (${updatedProduct.stock} left)`, {
          duration: 5000,
          icon: '⚠️'
        });
      }
      toast.success('Product updated successfully');
    } catch (error) {
      console.error('Failed to update product:', error);
      toast.error('Failed to update product');
    }
  }, [settings]);

  const deleteProduct = useCallback(async (id: string) => {
    try {
      await productsService.delete(id);
      toast.success('Product deleted successfully');
    } catch (error) {
      console.error('Failed to delete product:', error);
      toast.error('Failed to delete product');
    }
  }, []);

  const addCustomer = useCallback(async (customer: any) => {
    try {
      await customersService.add(customer);
      toast.success('Customer added successfully');
    } catch (error) {
      console.error('Failed to add customer:', error);
      toast.error('Failed to add customer');
    }
  }, []);

  const updateCustomer = useCallback(async (id: string, updates: any) => {
    try {
      await customersService.update(id, updates);
      toast.success('Customer updated successfully');
    } catch (error) {
      console.error('Failed to update customer:', error);
      toast.error('Failed to update customer');
    }
  }, []);

  const deleteCustomer = useCallback(async (id: string) => {
    try {
      await customersService.delete(id);
      toast.success('Customer deleted successfully');
    } catch (error) {
      console.error('Failed to delete customer:', error);
      toast.error('Failed to delete customer');
    }
  }, []);

  const addDebt = useCallback(async (debt: any) => {
    try {
      await debtService.add(debt);
      toast.success('Debt added successfully');
    } catch (error) {
      console.error('Failed to add debt:', error);
      toast.error('Failed to add debt');
    }
  }, []);

  const updateDebt = useCallback(async (id: string, updates: any) => {
    try {
      await debtService.update(id, updates);
      toast.success('Debt updated successfully');
    } catch (error) {
      console.error('Failed to update debt:', error);
      toast.error('Failed to update debt');
    }
  }, []);

  const deleteDebt = useCallback(async (id: string) => {
    try {
      await debtService.delete(id);
      toast.success('Debt deleted successfully');
    } catch (error) {
      console.error('Failed to delete debt:', error);
      toast.error('Failed to delete debt');
    }
  }, []);

  const updateSettings = useCallback(async (id: string, updates: any) => {
    try {
      await settingsService.update(id, updates);
      toast.success('Settings updated successfully');
    } catch (error) {
      console.error('Failed to update settings:', error);
      toast.error('Failed to update settings');
    }
  }, []);

  const addDailyProfit = useCallback(async (profit: any) => {
    try {
      await profitService.addManualRecord(profit);
      toast.success('Record saved successfully');
    } catch (error) {
      console.error('Failed to save record:', error);
      toast.error('Failed to save record');
    }
  }, []);

  const addExpense = useCallback(async (expense: any) => {
    try {
      await expenseService.add(expense);
      toast.success('Record added successfully');
    } catch (error) {
      console.error('Failed to add record:', error);
      toast.error('Failed to add record');
    }
  }, []);

  const updateExpense = useCallback(async (id: string, updates: any) => {
    try {
      await expenseService.update(id, updates);
      toast.success('Record updated successfully');
    } catch (error) {
      console.error('Failed to update record:', error);
      toast.error('Failed to update record');
    }
  }, []);

  const deleteExpense = useCallback(async (id: string) => {
    try {
      await expenseService.delete(id);
      toast.success('Record deleted successfully');
    } catch (error) {
      console.error('Failed to delete record:', error);
      toast.error('Failed to delete record');
    }
  }, []);

  const addShippingCompany = useCallback(async (company: any) => {
    try {
      await shippingService.add(company);
      toast.success('Company added successfully');
    } catch (error) {
      console.error('Failed to add company:', error);
      toast.error('Failed to add company');
    }
  }, []);

  const updateShippingCompany = useCallback(async (id: string, updates: any) => {
    try {
      await shippingService.update(id, updates);
      toast.success('Company updated successfully');
    } catch (error) {
      console.error('Failed to update company:', error);
      toast.error('Failed to update company');
    }
  }, []);

  const deleteShippingCompany = useCallback(async (id: string) => {
    try {
      await shippingService.delete(id);
      toast.success('Company deleted successfully');
    } catch (error) {
      console.error('Failed to delete company:', error);
      toast.error('Failed to delete company');
    }
  }, []);

  const addInvoice = useCallback(async (invoice: any) => {
    try {
      await invoiceService.add(invoice);
      toast.success('Invoice created successfully');
    } catch (error) {
      console.error('Failed to create invoice:', error);
      toast.error('Failed to create invoice');
    }
  }, []);

  const updateInvoice = useCallback(async (id: string, updates: any) => {
    try {
      await invoiceService.update(id, updates);
      toast.success('Invoice updated successfully');
    } catch (error) {
      console.error('Failed to update invoice:', error);
      toast.error('Failed to update invoice');
    }
  }, []);

  const deleteInvoice = useCallback(async (id: string) => {
    try {
      await invoiceService.delete(id);
      toast.success('Invoice deleted successfully');
    } catch (error) {
      console.error('Failed to delete invoice:', error);
      toast.error('Failed to delete invoice');
    }
  }, []);

  const addStaff = useCallback(async (member: any) => {
    try {
      await staffService.add(member);
      toast.success('Staff member added successfully');
    } catch (error) {
      console.error('Failed to add staff member:', error);
      toast.error('Failed to add staff member');
    }
  }, []);

  const updateStaff = useCallback(async (id: string, updates: any) => {
    try {
      await staffService.update(id, updates);
      toast.success('Staff member updated successfully');
    } catch (error) {
      console.error('Failed to update staff member:', error);
      toast.error('Failed to update staff member');
    }
  }, []);

  const deleteStaff = useCallback(async (id: string) => {
    try {
      await staffService.delete(id);
      toast.success('Staff member deleted successfully');
    } catch (error) {
      console.error('Failed to delete staff member:', error);
      toast.error('Failed to delete staff member');
    }
  }, []);

  const addAutomation = useCallback(async (automation: any) => {
    try {
      await automationService.add(automation);
      toast.success('Automation added successfully');
    } catch (error) {
      console.error('Failed to add automation:', error);
      toast.error('Failed to add automation');
    }
  }, []);

  const updateAutomation = useCallback(async (id: string, updates: any) => {
    try {
      await automationService.update(id, updates);
      toast.success('Automation updated successfully');
    } catch (error) {
      console.error('Failed to update automation:', error);
      toast.error('Failed to update automation');
    }
  }, []);

  const deleteAutomation = useCallback(async (id: string) => {
    try {
      await automationService.delete(id);
      toast.success('Automation deleted successfully');
    } catch (error) {
      console.error('Failed to delete automation:', error);
      toast.error('Failed to delete automation');
    }
  }, []);

  const fullRefresh = useCallback(async (userId: string) => {
    try {
      await syncManager.fullRefresh(userId);
    } catch (error) {
      console.error('Failed to refresh data:', error);
    }
  }, []);

  return {
    orders,
    products,
    customers,
    dailyProfits,
    debts,
    settings,
    automations,
    expenses,
    shippingCompanies,
    invoices,
    staff,
    addOrder,
    updateOrder,
    deleteOrder,
    addProduct,
    updateProduct,
    deleteProduct,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addDebt,
    updateDebt,
    deleteDebt,
    updateSettings,
    addDailyProfit,
    addExpense,
    updateExpense,
    deleteExpense,
    addShippingCompany,
    updateShippingCompany,
    deleteShippingCompany,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    addStaff,
    updateStaff,
    deleteStaff,
    addAutomation,
    updateAutomation,
    deleteAutomation,
    fullRefresh
  };
}
