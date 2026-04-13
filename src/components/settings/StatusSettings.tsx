import React, { useState } from 'react';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Package, 
  Truck, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Clock, 
  Zap, 
  CreditCard, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  RotateCcw, 
  Ban, 
  Archive,
  Save,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../../lib/utils';

interface StatusSettingsProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onSave: () => void;
  isRtl: boolean;
}

const StatusSettings: React.FC<StatusSettingsProps> = ({
  formData,
  setFormData,
  onSave,
  isRtl
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<any>(null);
  const [statusFormData, setStatusFormData] = useState({
    label: '',
    labelAr: '',
    color: '#3b82f6',
    icon: 'Package'
  });

  const statusIcons = [
    { name: 'Package', icon: Package },
    { name: 'Truck', icon: Truck },
    { name: 'CheckCircle2', icon: CheckCircle2 },
    { name: 'XCircle', icon: XCircle },
    { name: 'AlertCircle', icon: AlertCircle },
    { name: 'Clock', icon: Clock },
    { name: 'Zap', icon: Zap },
    { name: 'CreditCard', icon: CreditCard },
    { name: 'User', icon: User },
    { name: 'Mail', icon: Mail },
    { name: 'Phone', icon: Phone },
    { name: 'MapPin', icon: MapPin },
    { name: 'RotateCcw', icon: RotateCcw },
    { name: 'Ban', icon: Ban },
    { name: 'Archive', icon: Archive }
  ];

  const getStatusIcon = (iconName: string) => {
    const found = statusIcons.find(i => i.name === iconName);
    return found ? found.icon : Package;
  };

  const handleAddStatus = () => {
    setEditingStatus(null);
    setStatusFormData({
      label: '',
      labelAr: '',
      color: '#3b82f6',
      icon: 'Package'
    });
    setIsModalOpen(true);
  };

  const handleEditStatus = (status: any) => {
    setEditingStatus(status);
    setStatusFormData({
      label: status.label,
      labelAr: status.labelAr,
      color: status.color,
      icon: status.icon || 'Package'
    });
    setIsModalOpen(true);
  };

  const handleDeleteStatus = (id: string) => {
    if (window.confirm(isRtl ? 'هل أنت متأكد من حذف هذه الحالة؟' : 'Are you sure you want to delete this status?')) {
      const newStatuses = (formData.orderStatuses || []).filter((s: any) => s.id !== id);
      setFormData((prev: any) => ({ ...prev, orderStatuses: newStatuses }));
    }
  };

  const handleStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newStatuses = [...(formData.orderStatuses || [])];
    
    if (editingStatus) {
      const index = newStatuses.findIndex(s => s.id === editingStatus.id);
      newStatuses[index] = { ...editingStatus, ...statusFormData };
    } else {
      newStatuses.push({
        id: Math.random().toString(36).substr(2, 9),
        ...statusFormData
      });
    }
    
    setFormData((prev: any) => ({ ...prev, orderStatuses: newStatuses }));
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
        <div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'حالات الطلبات' : 'Order Statuses'}</h3>
          <p className="text-slate-500 text-sm font-bold mt-1">{isRtl ? 'تخصيص سير عمل الطلبات الخاص بك' : 'Customize your order workflow'}</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleAddStatus}
            className="px-6 py-3 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl font-black text-xs hover:bg-primary hover:text-white transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'إضافة حالة' : 'Add Status'}</span>
          </button>
          <button 
            onClick={onSave}
            className="btn-primary py-3 px-8 text-sm shadow-vibrant"
          >
            <Save className="w-4 h-4" />
            <span>{isRtl ? 'حفظ التغييرات' : 'Save Changes'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(formData.orderStatuses || []).map((status: any) => {
          const Icon = getStatusIcon(status.icon);
          return (
            <div key={status.id} className="p-6 bg-white dark:bg-slate-900 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 group hover:border-primary/20 hover:shadow-xl hover:shadow-primary/5 transition-all relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-2xl group-hover:bg-primary/10 transition-all"></div>
              
              <div className="flex items-center justify-between mb-6 relative z-10">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg" style={{ backgroundColor: `${status.color}15`, color: status.color }}>
                  <Icon className="w-7 h-7" />
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => handleEditStatus(status)}
                    className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-primary hover:bg-primary/10 rounded-xl transition-all"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => handleDeleteStatus(status.id)}
                    className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="relative z-10">
                <h4 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-1">{isRtl ? status.labelAr : status.label}</h4>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full shadow-sm" style={{ backgroundColor: status.color }} />
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{status.color}</span>
                </div>
              </div>
            </div>
          );
        })}
        
        <button 
          onClick={handleAddStatus}
          className="p-6 bg-slate-50/50 dark:bg-slate-800/30 rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center gap-4 hover:border-primary/50 hover:bg-primary/5 transition-all group min-h-[180px]"
        >
          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-900 flex items-center justify-center text-slate-400 group-hover:text-primary shadow-sm transition-all">
            <Plus className="w-7 h-7" />
          </div>
          <span className="text-sm font-black text-slate-500 group-hover:text-primary">{isRtl ? 'إضافة حالة جديدة' : 'Add New Status'}</span>
        </button>
      </div>

      {/* Status Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setIsModalOpen(false)}
                    className="p-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded-xl hover:bg-primary hover:text-white transition-all"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                    {editingStatus ? (isRtl ? 'تعديل الحالة' : 'Edit Status') : (isRtl ? 'حالة جديدة' : 'New Status')}
                  </h2>
                </div>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 text-slate-400 hover:text-rose-500 transition-all"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleStatusSubmit} className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'الاسم (EN)' : 'Name (EN)'}</label>
                    <input 
                      type="text" 
                      required
                      value={statusFormData.label}
                      onChange={(e) => setStatusFormData(prev => ({ ...prev, label: e.target.value }))}
                      className="input-field py-3.5 rounded-2xl font-bold"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'الاسم (AR)' : 'Name (AR)'}</label>
                    <input 
                      type="text" 
                      required
                      value={statusFormData.labelAr}
                      onChange={(e) => setStatusFormData(prev => ({ ...prev, labelAr: e.target.value }))}
                      className="input-field py-3.5 rounded-2xl font-bold text-right"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'اللون' : 'Color'}</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="color" 
                      value={statusFormData.color}
                      onChange={(e) => setStatusFormData(prev => ({ ...prev, color: e.target.value }))}
                      className="w-16 h-16 rounded-2xl border-none cursor-pointer p-0 overflow-hidden"
                    />
                    <input 
                      type="text" 
                      value={statusFormData.color}
                      onChange={(e) => setStatusFormData(prev => ({ ...prev, color: e.target.value }))}
                      className="flex-1 input-field py-3.5 rounded-2xl font-mono"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 block">{isRtl ? 'الأيقونة' : 'Icon'}</label>
                  <div className="grid grid-cols-5 gap-3">
                    {statusIcons.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onClick={() => setStatusFormData(prev => ({ ...prev, icon: item.name }))}
                        className={cn(
                          "w-full aspect-square rounded-xl flex items-center justify-center transition-all",
                          statusFormData.icon === item.name 
                            ? "bg-primary text-white shadow-lg shadow-primary/30" 
                            : "bg-slate-50 dark:bg-slate-800 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                        )}
                      >
                        <item.icon className="w-6 h-6" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-6 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 py-4 text-sm font-black text-slate-500 hover:text-rose-500 transition-all"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] btn-primary py-4 text-sm shadow-vibrant"
                  >
                    {editingStatus ? (isRtl ? 'حفظ التغييرات' : 'Save Changes') : (isRtl ? 'إضافة الحالة' : 'Add Status')}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default StatusSettings;
