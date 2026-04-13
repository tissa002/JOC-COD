import { useState, useEffect } from 'react';
import { useOffline } from './useOffline';
import { toast } from 'sonner';
import { auth } from '../firebase';

export const useSettings = () => {
  const { settings, updateSettings, fullRefresh } = useOffline();
  const [activeTab, setActiveTab] = useState('store');
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<any>(null);

  const defaultSettings = {
    id: 'default',
    name: 'COD Manager',
    email: '',
    phone: '',
    website: '',
    address: '',
    language: 'en',
    theme: 'light',
    orderStatuses: [
      { id: 'New order', label: 'New order', labelAr: 'طلب جديد', color: '#3b82f6', icon: 'Package' },
      { id: 'Confirmer', label: 'Confirmer', labelAr: 'تأكيد', color: '#10b981', icon: 'CheckCircle2' },
      { id: 'Expédié', label: 'Expédié', labelAr: 'تم الشحن', color: '#8b5cf6', icon: 'Truck' },
      { id: 'Livre', label: 'Livre', labelAr: 'تم التوصيل', color: '#059669', icon: 'Zap' },
      { id: 'Annuler', label: 'Annuler', labelAr: 'ملغي', color: '#f43f5e', icon: 'XCircle' },
      { id: 'Refus', label: 'Refus', labelAr: 'مرفوض', color: '#e11d48', icon: 'Ban' },
      { id: 'Retourner', label: 'Retourner', labelAr: 'مرتجع', color: '#64748b', icon: 'RotateCcw' },
      { id: 'Report', label: 'Report', labelAr: 'مؤجل', color: '#f59e0b', icon: 'Clock' },
      { id: 'Pa de stock', label: 'Pa de stock', labelAr: 'لا يوجد مخزون', color: '#94a3b8', icon: 'Archive' }
    ],
    sellingPriceDefault: 200,
    productCostDefault: 85,
    shippingCostDefault: 31,
    confirmationCostDefault: 10,
    packagingCostDefault: 1,
    returnCostDefault: 5,
    refusedCostDefault: 15,
    fixedMonthlyCosts: [],
    logo: '',
    notifications: {
      lowStock: true,
      newMessage: true,
      newOrder: true,
      newOrderSound: true
    }
  };

  const [formData, setFormData] = useState(settings[0] || defaultSettings);

  useEffect(() => {
    if (settings[0]) {
      setFormData(settings[0]);
    }
  }, [settings]);

  const isRtl = formData.language === 'ar';

  const handleSave = async () => {
    try {
      await updateSettings(formData.id, formData);
      toast.success(isRtl ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved successfully');
    } catch (error) {
      toast.error(isRtl ? 'فشل حفظ الإعدادات' : 'Failed to save settings');
    }
  };

  const handleFullRefresh = () => {
    fullRefresh(auth.currentUser?.uid || 'current-user');
  };

  return {
    settings: formData,
    setSettings: setFormData,
    activeTab,
    setActiveTab,
    isStatusModalOpen,
    setIsStatusModalOpen,
    editingStatus,
    setEditingStatus,
    isRtl,
    handleSave,
    handleFullRefresh
  };
};
