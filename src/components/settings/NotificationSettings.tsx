import React from 'react';
import { 
  Bell, 
  Package, 
  Mail, 
  ShoppingCart, 
  Volume2, 
  Save 
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface NotificationSettingsProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onSave: () => void;
  isRtl: boolean;
}

const NotificationSettings: React.FC<NotificationSettingsProps> = ({
  formData,
  setFormData,
  onSave,
  isRtl
}) => {
  const items = [
    { id: 'lowStock', label: isRtl ? 'تنبيه نفاد المخزون' : 'Low Stock Alert', icon: Package },
    { id: 'newMessage', label: isRtl ? 'تنبيه الرسائل الجديدة' : 'New Message Alert', icon: Mail },
    { id: 'newOrder', label: isRtl ? 'تنبيه الطلبات الجديدة' : 'New Order Alert', icon: ShoppingCart },
    { id: 'newOrderSound', label: isRtl ? 'صوت المال عند الطلب الجديد' : 'Money Sound for New Orders', icon: Volume2 }
  ];

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'إعدادات التنبيهات' : 'Notification Settings'}</h3>
          <p className="text-slate-500 text-sm font-bold mt-1">{isRtl ? 'تحكم في كيفية تلقي الإشعارات' : 'Control how you receive notifications'}</p>
        </div>
        <button 
          onClick={onSave}
          className="btn-primary py-3 px-8 text-sm shadow-vibrant"
        >
          <Save className="w-4 h-4" />
          <span>{isRtl ? 'حفظ التغييرات' : 'Save Changes'}</span>
        </button>
      </div>

      <div className="space-y-4">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between p-6 bg-slate-50 dark:bg-slate-800/50 rounded-[1.75rem] border border-transparent hover:border-primary/10 transition-all group">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 flex items-center justify-center text-primary shadow-sm border border-slate-100 dark:border-slate-800">
                <item.icon className="w-6 h-6" />
              </div>
              <span className="text-base font-black text-slate-900 dark:text-white tracking-tight">{item.label}</span>
            </div>
            <button
              onClick={() => setFormData((prev: any) => ({
                ...prev,
                notifications: {
                  ...prev.notifications,
                  [item.id]: !((prev.notifications as any)?.[item.id])
                }
              }))}
              className={cn(
                "w-14 h-8 rounded-full transition-all relative p-1",
                (formData.notifications as any)?.[item.id] ? "bg-primary shadow-vibrant" : "bg-slate-200 dark:bg-slate-700"
              )}
            >
              <div className={cn(
                "w-6 h-6 bg-white rounded-full shadow-sm transition-all",
                (formData.notifications as any)?.[item.id] ? (isRtl ? "-translate-x-6" : "translate-x-6") : "translate-x-0"
              )} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default NotificationSettings;
