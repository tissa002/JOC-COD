import React from 'react';
import { 
  Settings as SettingsIcon, 
  Store, 
  Palette, 
  Globe, 
  Bell, 
  Shield, 
  Database, 
  DollarSign, 
  Layout,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useSettings } from '../hooks/useSettings';

// Modular Components
import StoreSettings from '../components/settings/StoreSettings';
import FinancialSettings from '../components/settings/FinancialSettings';
import AppearanceSettings from '../components/settings/AppearanceSettings';
import StatusSettings from '../components/settings/StatusSettings';
import NotificationSettings from '../components/settings/NotificationSettings';
import SecuritySettings from '../components/settings/SecuritySettings';
import BackupSettings from '../components/settings/BackupSettings';

const Settings: React.FC = () => {
  const {
    settings,
    setSettings,
    activeTab,
    setActiveTab,
    isRtl,
    handleSave,
    handleFullRefresh
  } = useSettings();

  const tabs = [
    { id: 'store', label: isRtl ? 'المتجر' : 'Store', icon: Store },
    { id: 'financials', label: isRtl ? 'المالية' : 'Financials', icon: DollarSign },
    { id: 'appearance', label: isRtl ? 'المظهر' : 'Appearance', icon: Palette },
    { id: 'statuses', label: isRtl ? 'حالات الطلبات' : 'Order Statuses', icon: Layout },
    { id: 'notifications', label: isRtl ? 'التنبيهات' : 'Notifications', icon: Bell },
    { id: 'security', label: isRtl ? 'الأمان' : 'Security', icon: Shield },
    { id: 'backup', label: isRtl ? 'النسخ الاحتياطي' : 'Backup', icon: Database },
  ];

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-primary to-secondary p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <SettingsIcon className="w-8 h-8 text-primary" />
            </div>
          </div>
          <div>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'الإعدادات' : 'Settings'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Zap className="w-4 h-4 text-primary" />
              {isRtl ? 'تخصيص التطبيق حسب احتياجات عملك' : 'Customize the app to fit your business needs'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Tabs */}
        <div className="lg:w-80 flex flex-col gap-3">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-4 px-5 py-4 rounded-[1.75rem] transition-all font-black group relative overflow-hidden border-2",
                activeTab === tab.id 
                  ? "bg-primary border-primary text-white shadow-vibrant" 
                  : "bg-white dark:bg-slate-900 border-transparent text-slate-500 dark:text-slate-400 hover:border-primary/20 hover:text-primary shadow-soft"
              )}
            >
              <div className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center transition-all shadow-sm",
                activeTab === tab.id 
                  ? "bg-white/20 text-white" 
                  : "bg-slate-50 dark:bg-slate-800 text-slate-500 group-hover:bg-primary/5 group-hover:text-primary"
              )}>
                <tab.icon className="w-6 h-6" />
              </div>
              <span className="text-base tracking-tight">{tab.label}</span>
              {activeTab === tab.id && (
                <motion.div 
                  layoutId="activeTabIndicator"
                  className="absolute left-0 top-0 bottom-0 w-1.5 bg-white/40 rounded-r-full"
                />
              )}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 app-card border-none shadow-soft p-0 overflow-hidden min-h-[600px]">
          <div className="p-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {activeTab === 'store' && (
                  <StoreSettings 
                    formData={settings} 
                    setFormData={setSettings} 
                    onSave={handleSave} 
                    isRtl={isRtl} 
                  />
                )}

                {activeTab === 'financials' && (
                  <FinancialSettings 
                    formData={settings} 
                    setFormData={setSettings} 
                    onSave={handleSave} 
                    isRtl={isRtl} 
                  />
                )}

                {activeTab === 'appearance' && (
                  <AppearanceSettings 
                    formData={settings} 
                    setFormData={setSettings} 
                    onSave={handleSave} 
                    isRtl={isRtl} 
                  />
                )}

                {activeTab === 'statuses' && (
                  <StatusSettings 
                    formData={settings} 
                    setFormData={setSettings} 
                    onSave={handleSave} 
                    isRtl={isRtl} 
                  />
                )}

                {activeTab === 'notifications' && (
                  <NotificationSettings 
                    formData={settings} 
                    setFormData={setSettings} 
                    onSave={handleSave} 
                    isRtl={isRtl} 
                  />
                )}

                {activeTab === 'security' && (
                  <SecuritySettings isRtl={isRtl} />
                )}

                {activeTab === 'backup' && (
                  <BackupSettings onFullRefresh={handleFullRefresh} isRtl={isRtl} />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
