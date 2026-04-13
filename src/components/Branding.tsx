import { useState, useEffect } from 'react';
import { 
  Settings, 
  Save, 
  Globe, 
  Moon, 
  Sun, 
  DollarSign, 
  Store,
  Image as ImageIcon,
  Plus,
  Trash2,
  CheckCircle2,
  Truck,
  FileText,
  Webhook,
  Bot,
  Copy,
  Key,
  Lock,
  Shield,
  CreditCard,
  Link2
} from 'lucide-react';
import { motion } from 'motion/react';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { 
  updatePassword, 
  reauthenticateWithCredential, 
  EmailAuthProvider 
} from 'firebase/auth';
import { toast } from 'sonner';
import { db, auth } from '../firebase';
import { StoreSettings } from '../types';
import { cn } from '../lib/utils';

export default function Branding({ language, setLanguage, theme, setTheme, staffUser }: any) {
  const isRtl = language === 'ar';
  const [activeTab, setActiveTab] = useState<'general' | 'financial' | 'integrations' | 'security' | 'database'>('general');
  const [settings, setSettings] = useState<StoreSettings>({
    id: 'global',
    name: 'JOC COD',
    sellingPriceDefault: 200,
    productCostDefault: 85,
    shippingCostDefault: 31,
    confirmationCostDefault: 10,
    returnCostDefault: 5,
    refusedCostDefault: 15,
    fixedMonthlyCosts: [],
    packagingCostDefault: 0.55,
    language: 'ar',
    theme: 'light'
  });
  const [loading, setLoading] = useState(true);
  const [orderStatuses, setOrderStatuses] = useState<{ id: string; label: string; color: string; labelAr: string }[]>([]);
  const [shippingCompanies, setShippingCompanies] = useState<{ id: string; name: string; contact?: string }[]>([]);
  const [logoBase64, setLogoBase64] = useState<string | null>(null);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      if (!auth.currentUser) return;
      const docRef = doc(db, 'settings', 'global');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as StoreSettings;
        setSettings(data);
        setLogoBase64(data.logo || null);
        setOrderStatuses(data.orderStatuses || [
          { id: 'Confirmé', label: 'Confirmé', color: 'bg-blue-500', labelAr: 'مؤكد' },
          { id: 'Confirmée', label: 'Confirmée', color: 'bg-blue-500', labelAr: 'مؤكدة' },
          { id: 'Reporté', label: 'Reporté', color: 'bg-amber-500', labelAr: 'مشكل' },
          { id: 'Problème', label: 'Problème', color: 'bg-rose-500', labelAr: 'مشكل' },
          { id: 'Annulé', label: 'Annulé', color: 'bg-slate-500', labelAr: 'ملغى' },
          { id: 'BY AMANA', label: 'BY AMANA', color: 'bg-indigo-500', labelAr: 'عبر أمانة' },
          { id: 'Expedée', label: 'Expedée', color: 'bg-purple-500', labelAr: 'تم الإرسال' },
          { id: 'Livrée', label: 'Livrée', color: 'bg-emerald-500', labelAr: 'تم التوصيل' },
          { id: 'Pas de response', label: 'Pas de response', color: 'bg-amber-500', labelAr: 'لا يجيب' },
          { id: 'Payé', label: 'Payé', color: 'bg-emerald-500', labelAr: 'مدفوع' },
          { id: 'Attendre', label: 'Attendre', color: 'bg-slate-500', labelAr: 'في الانتظار' },
          { id: 'Retournée', label: 'Retournée', color: 'bg-rose-500', labelAr: 'مرتجع' },
          { id: 'Refuse', label: 'Refuse', color: 'bg-red-500', labelAr: 'مرفوض' },
          { id: 'Rechange', label: 'Rechange', color: 'bg-cyan-500', labelAr: 'تبديل' },
          { id: 'Transfert', label: 'Transfert', color: 'bg-blue-500', labelAr: 'تحويل' },
          { id: 'Boite vocale', label: 'Boite vocale', color: 'bg-amber-500', labelAr: 'علبة صوتية' },
          { id: 'Injoignable', label: 'Injoignable', color: 'bg-amber-500', labelAr: 'غير متاح' },
          { id: 'faux Numéro', label: 'faux Numéro', color: 'bg-rose-500', labelAr: 'رقم خاطئ' },
          { id: 'Remplace', label: 'Remplace', color: 'bg-cyan-500', labelAr: 'تعويض' },
          { id: 'Contre colies', label: 'Contre colies', color: 'bg-indigo-500', labelAr: 'مقابل طرد' }
        ]);
        setShippingCompanies(data.shippingCompanies || [
          { id: '1', name: 'Aramex' },
          { id: '2', name: 'Cat' }
        ]);
      }
      setLoading(false);
    };
    fetchSettings();
  }, [auth.currentUser]);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const newPassword = (document.getElementById('newPassword') as HTMLInputElement).value;
    const confirmPassword = (document.getElementById('confirmPassword') as HTMLInputElement).value;

    if (!newPassword || newPassword.length < 6) {
      toast.error(isRtl ? 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' : 'Password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error(isRtl ? 'كلمات المرور غير متطابقة' : 'Passwords do not match');
      return;
    }

    try {
      if (staffUser) {
        // Update staff document
        await updateDoc(doc(db, 'staff', staffUser.id), {
          password: newPassword
        });
        // Update local storage session
        const updatedStaff = { ...staffUser, password: newPassword };
        localStorage.setItem('staff_user', JSON.stringify(updatedStaff));
        toast.success(isRtl ? 'تم تغيير كلمة المرور بنجاح' : 'Password changed successfully');
      } else if (auth.currentUser) {
        const { updatePassword } = await import('firebase/auth');
        await updatePassword(auth.currentUser, newPassword);
        toast.success(isRtl ? 'تم تغيير كلمة المرور بنجاح' : 'Password updated successfully');
      }
      
      (document.getElementById('newPassword') as HTMLInputElement).value = '';
      (document.getElementById('confirmPassword') as HTMLInputElement).value = '';
    } catch (error: any) {
      console.error("Password change error:", error);
      if (error.code === 'auth/requires-recent-login') {
        toast.error(isRtl ? 'يرجى تسجيل الخروج والدخول مرة أخرى لتغيير كلمة المرور' : 'Please logout and login again to change password');
      } else {
        toast.error(isRtl ? 'حدث خطأ أثناء تغيير كلمة المرور' : 'Error changing password');
      }
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB limit for Firestore doc
        toast.error(isRtl ? 'حجم الصورة كبير جداً (الحد الأقصى 1 ميجابايت)' : 'Image size too large (Max 1MB)');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoBase64(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const email = formData.get('email') as string;
    const phone = formData.get('phone') as string;

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (email && !emailRegex.test(email)) {
      toast.error(isRtl ? 'البريد الإلكتروني غير صالح' : 'Invalid email address');
      return;
    }

    // Phone validation (at least 10 digits, can start with +)
    const phoneRegex = /^\+?[\d\s-]{10,}$/;
    if (phone && !phoneRegex.test(phone)) {
      toast.error(isRtl ? 'رقم الهاتف غير صالح' : 'Invalid phone number');
      return;
    }

    const newSettings = {
      ...settings,
      name: formData.get('name') as string,
      logo: logoBase64,
      address: formData.get('address') as string,
      phone: phone,
      email: email,
      website: formData.get('website') as string,
      confirmationCostDefault: parseFloat(formData.get('confirmationCostDefault') as string),
      returnCostDefault: parseFloat(formData.get('returnCostDefault') as string),
      refusedCostDefault: parseFloat(formData.get('refusedCostDefault') as string) || 0,
      fixedMonthlyCosts: settings.fixedMonthlyCosts || [],
      packagingCostDefault: parseFloat(formData.get('packagingCostDefault') as string) || 0,
      orderStatuses,
      shippingCompanies,
      googleSheetsConfig: {
        spreadsheetId: formData.get('gs_spreadsheetId') as string,
        range: formData.get('gs_range') as string,
        apiKey: formData.get('gs_apiKey') as string,
        active: formData.get('gs_active') === 'on'
      },
      webhookConfig: {
        url: formData.get('webhook_url') as string,
        secret: formData.get('webhook_secret') as string,
        active: formData.get('webhook_active') === 'on'
      },
      chatbotConfig: {
        accessToken: formData.get('wa_accessToken') as string,
        phoneNumberId: formData.get('wa_phoneNumberId') as string,
        businessAccountId: formData.get('wa_businessAccountId') as string,
        verifyToken: formData.get('wa_verifyToken') as string,
        active: formData.get('wa_active') === 'on',
        welcomeMessage: formData.get('wa_welcomeMessage') as string
      },
      licenseKey: formData.get('licenseKey') as string,
      purchaseCode: formData.get('purchaseCode') as string,
      language,
      theme
    };

    try {
      await setDoc(doc(db, 'settings', 'global'), newSettings);
      toast.success(isRtl ? 'تم حفظ الإعدادات بنجاح' : 'Settings saved successfully');
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error(isRtl ? 'حدث خطأ أثناء حفظ الإعدادات' : 'Error saving settings');
    }
  };

  const handleChangePassword = async (e: React.MouseEvent | React.FormEvent) => {
    if (e) e.preventDefault();
    if (!auth.currentUser) return;

    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error(isRtl ? 'يرجى ملء جميع الحقول' : 'Please fill in all fields');
      return;
    }

    if (newPassword.length < 6) {
      toast.error(isRtl ? 'يجب أن تكون كلمة المرور 6 أحرف على الأقل' : 'Password must be at least 6 characters');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error(isRtl ? 'كلمات المرور غير متطابقة' : 'Passwords do not match');
      return;
    }

    setIsChangingPassword(true);
    try {
      const user = auth.currentUser;
      const credential = EmailAuthProvider.credential(user.email!, currentPassword);
      await reauthenticateWithCredential(user, credential);
      
      await updatePassword(user, newPassword);
      toast.success(isRtl ? 'تم تغيير كلمة المرور بنجاح' : 'Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      console.error("Error changing password:", error);
      toast.error(isRtl ? 'فشل تغيير كلمة المرور. تأكد من كلمة المرور الحالية.' : 'Failed to change password. Check your current password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (loading) return null;

  return (
    <div className="p-6 lg:p-10 max-w-5xl mx-auto space-y-10 bg-slate-50 dark:bg-slate-950 min-h-screen">
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between gap-6", isRtl ? "md:flex-row-reverse" : "")}>
        <div className={isRtl ? "text-right" : "text-left"}>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">
            {isRtl ? 'إعدادات المتجر' : 'Store Settings'}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium">
            {isRtl ? 'تحكم في هوية متجرك وتفضيلات النظام' : 'Manage your store identity and system preferences'}
          </p>
        </div>
      </div>

      <div className="flex p-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-fit mx-auto md:mx-0">
        {[
          { id: 'general', label: isRtl ? 'عام' : 'General', icon: Store },
          { id: 'financial', label: isRtl ? 'مالي' : 'Financial', icon: DollarSign },
          { id: 'integrations', label: isRtl ? 'الربط' : 'Integrations', icon: Webhook },
          { id: 'security', label: isRtl ? 'الأمان' : 'Security', icon: Lock },
          { id: 'database', label: isRtl ? 'قاعدة البيانات' : 'Database', icon: Settings },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={cn(
              "flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all",
              activeTab === tab.id 
                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            )}
          >
            <tab.icon className="w-4 h-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {activeTab === 'general' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            {/* Left Column: Store Identity */}
            <div className="lg:col-span-2 space-y-8">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-blue-500/10 rounded-2xl">
                  <Store className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'هوية المتجر' : 'Store Identity'}</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'اسم المتجر' : 'Store Name'}
                  </label>
                  <input 
                    name="name" 
                    defaultValue={settings.name}
                    required
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'شعار المتجر' : 'Store Logo'}
                  </label>
                  <div className={cn("flex items-center gap-6", isRtl ? "flex-row-reverse" : "")}>
                    <div className="relative w-20 h-20 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-blue-500 transition-all bg-slate-50 dark:bg-slate-800 flex items-center justify-center overflow-hidden group cursor-pointer">
                      {logoBase64 ? (
                        <img src={logoBase64} alt="Logo" className="w-full h-full object-contain p-2" referrerPolicy="no-referrer" />
                      ) : (
                        <ImageIcon className="w-8 h-8 text-slate-300" />
                      )}
                      <input type="file" accept="image/*" onChange={handleLogoUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                        <Plus className="w-6 h-6 text-white" />
                      </div>
                    </div>
                      <div className={cn("flex-1", isRtl ? "text-right" : "")}>
                        <p className="text-xs font-bold text-slate-400 leading-relaxed">
                          {isRtl ? 'يدعم PNG، JPEG، أو WebP. يفضل خلفية شفافة.' : 'Supports PNG, JPEG, or WebP. Transparent background preferred.'}
                        </p>
                      </div>
                  </div>
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'العنوان' : 'Address'}
                  </label>
                  <input 
                    name="address" 
                    defaultValue={settings.address}
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'رقم الهاتف' : 'Phone'}
                  </label>
                  <input 
                    name="phone" 
                    type="tel"
                    defaultValue={settings.phone}
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'البريد الإلكتروني' : 'Email'}
                  </label>
                  <input 
                    name="email" 
                    type="email"
                    defaultValue={settings.email}
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'الموقع الإلكتروني' : 'Website'}
                  </label>
                  <input 
                    name="website" 
                    type="url"
                    defaultValue={settings.website}
                    placeholder="https://example.com"
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center justify-between pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                  <div className="p-3 bg-emerald-500/10 rounded-2xl">
                    <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'حالات الطلب' : 'Order Statuses'}</h3>
                </div>
                <button 
                  type="button"
                  onClick={() => setOrderStatuses([...orderStatuses, { id: Date.now().toString(), label: 'New Status', color: 'bg-slate-500', labelAr: 'حالة جديدة' }])}
                  className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                {orderStatuses.map((status, index) => (
                  <div key={status.id} className={cn("flex flex-col md:flex-row items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 group", isRtl ? "md:flex-row-reverse" : "")}>
                    <div className="flex-1 grid grid-cols-2 gap-4 w-full">
                      <div className="relative">
                        <input 
                          value={status.label}
                          onChange={(e) => {
                            const newStatuses = [...orderStatuses];
                            newStatuses[index].label = e.target.value;
                            setOrderStatuses(newStatuses);
                          }}
                          placeholder="Label (EN)"
                          className={cn("w-full bg-white dark:bg-slate-900 border-none rounded-xl py-2 px-4 pr-8 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                        />
                        <Settings className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-300 pointer-events-none" />
                      </div>
                      <div className="relative">
                        <input 
                          value={status.labelAr}
                          onChange={(e) => {
                            const newStatuses = [...orderStatuses];
                            newStatuses[index].labelAr = e.target.value;
                            setOrderStatuses(newStatuses);
                          }}
                          placeholder="الاسم (AR)"
                          className={cn("w-full bg-white dark:bg-slate-900 border-none rounded-xl py-2 px-4 pl-8 text-xs font-bold text-right outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                        />
                        <Settings className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-300 pointer-events-none" />
                      </div>
                    </div>
                    <div className={cn("flex items-center gap-4 w-full md:w-auto", isRtl ? "flex-row-reverse" : "")}>
                      <input 
                        type="color"
                        value={status.color.startsWith('bg-') ? '#3b82f6' : status.color}
                        onChange={(e) => {
                          const newStatuses = [...orderStatuses];
                          newStatuses[index].color = e.target.value;
                          setOrderStatuses(newStatuses);
                        }}
                        className="w-10 h-10 rounded-xl cursor-pointer border-none bg-transparent"
                      />
                      <button 
                        type="button"
                        onClick={() => setOrderStatuses(orderStatuses.filter((_, i) => i !== index))}
                        className="p-2.5 text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Shipping Companies */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8 mt-8">
              <div className={cn("flex items-center justify-between pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className={cn("flex items-center gap-4", isRtl ? "flex-row-reverse" : "")}>
                  <div className="p-3 bg-blue-500/10 rounded-2xl">
                    <Truck className="w-6 h-6 text-blue-600" />
                  </div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'شركات الشحن' : 'Shipping Companies'}</h3>
                </div>
                <button 
                  type="button"
                  onClick={() => setShippingCompanies([...shippingCompanies, { id: Date.now().toString(), name: 'New Company' }])}
                  className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                {shippingCompanies.map((company, index) => (
                  <div key={company.id} className={cn("flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 group", isRtl ? "flex-row-reverse" : "")}>
                    <input 
                      value={company.name}
                      onChange={(e) => {
                        const newCompanies = [...shippingCompanies];
                        newCompanies[index].name = e.target.value;
                        setShippingCompanies(newCompanies);
                      }}
                      placeholder="Company Name"
                      className={cn("flex-1 bg-white dark:bg-slate-900 border-none rounded-xl py-2 px-4 text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500", isRtl ? "text-right" : "")}
                    />
                    <button 
                      type="button"
                      onClick={() => setShippingCompanies(shippingCompanies.filter((_, i) => i !== index))}
                      className="p-2.5 text-rose-500 hover:bg-rose-500/10 rounded-xl transition-all"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Settings & Preferences */}
          <div className="space-y-8">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-amber-500/10 rounded-2xl">
                  <DollarSign className="w-6 h-6 text-amber-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'الإعدادات المالية' : 'Financials'}</h3>
              </div>
              
              <div className="space-y-6">
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'عمولة التأكيد' : 'Confirmation Cost'}
                  </label>
                  <div className="relative">
                    <input 
                      name="confirmationCostDefault" 
                      type="number"
                      defaultValue={settings.confirmationCostDefault}
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                    <span className={cn("absolute inset-y-0 flex items-center px-4 pointer-events-none text-slate-400 text-[10px] font-black", isRtl ? "left-0" : "right-0")}>MAD</span>
                  </div>
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'تكلفة التغليف الافتراضية' : 'Default Packaging Cost'}
                  </label>
                  <div className="relative">
                    <input 
                      name="packagingCostDefault" 
                      type="number"
                      defaultValue={settings.packagingCostDefault}
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                    <span className={cn("absolute inset-y-0 flex items-center px-4 pointer-events-none text-slate-400 text-[10px] font-black", isRtl ? "left-0" : "right-0")}>MAD</span>
                  </div>
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'تكلفة الإرجاع' : 'Return Cost'}
                  </label>
                  <div className="relative">
                    <input 
                      name="returnCostDefault" 
                      type="number"
                      defaultValue={settings.returnCostDefault}
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                    <span className={cn("absolute inset-y-0 flex items-center px-4 pointer-events-none text-slate-400 text-[10px] font-black", isRtl ? "left-0" : "right-0")}>MAD</span>
                  </div>
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'تكلفة الرفض' : 'Refused Cost'}
                  </label>
                  <div className="relative">
                    <input 
                      name="refusedCostDefault" 
                      type="number"
                      step="0.01"
                      defaultValue={settings.refusedCostDefault || 15}
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                    <span className={cn("absolute inset-y-0 flex items-center px-4 pointer-events-none text-slate-400 text-[10px] font-black", isRtl ? "left-0" : "right-0")}>MAD</span>
                  </div>
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'المصاريف الثابتة الشهرية' : 'Fixed Monthly Cost'}
                  </label>
                  <div className="relative">
                    <input 
                      name="fixedMonthlyCosts" 
                      type="number"
                      step="0.01"
                      defaultValue={(settings.fixedMonthlyCosts || []).reduce((sum, c) => sum + c.amount, 0)}
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                    <span className={cn("absolute inset-y-0 flex items-center px-4 pointer-events-none text-slate-400 text-[10px] font-black", isRtl ? "left-0" : "right-0")}>MAD</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-purple-500/10 rounded-2xl">
                  <Globe className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'التفضيلات' : 'Preferences'}</h3>
              </div>
              
              <div className="space-y-6">
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'اللغة' : 'Language'}
                  </label>
                  <div className="flex p-1 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                    <button 
                      type="button"
                      onClick={() => setLanguage('ar')}
                      className={cn(
                        "flex-1 py-2.5 rounded-xl text-xs font-black transition-all",
                        language === 'ar' ? "bg-white dark:bg-slate-700 text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                      )}
                    >
                      العربية
                    </button>
                    <button 
                      type="button"
                      onClick={() => setLanguage('en')}
                      className={cn(
                        "flex-1 py-2.5 rounded-xl text-xs font-black transition-all",
                        language === 'en' ? "bg-white dark:bg-slate-700 text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
                      )}
                    >
                      English
                    </button>
                  </div>
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'المظهر' : 'Appearance'}
                  </label>
                  <div className="flex p-1 bg-slate-50 dark:bg-slate-800 rounded-2xl">
                    <button 
                      type="button"
                      onClick={() => setTheme('light')}
                      className={cn(
                        "flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2",
                        theme === 'light' ? "bg-white dark:bg-slate-700 text-amber-500 shadow-sm" : "text-slate-500 hover:text-slate-700"
                      )}
                    >
                      <Sun className="w-4 h-4" /> {isRtl ? 'فاتح' : 'Light'}
                    </button>
                    <button 
                      type="button"
                      onClick={() => setTheme('dark')}
                      className={cn(
                        "flex-1 py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2",
                        theme === 'dark' ? "bg-white dark:bg-slate-700 text-blue-400 shadow-sm" : "text-slate-500 hover:text-slate-700"
                      )}
                    >
                      <Moon className="w-4 h-4" /> {isRtl ? 'داكن' : 'Dark'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <button 
              type="submit"
              className="w-full flex items-center justify-center gap-3 py-5 bg-blue-600 text-white rounded-3xl font-black text-lg hover:bg-blue-700 transition-all shadow-2xl shadow-blue-500/40 group"
            >
              <Save className="w-6 h-6 group-hover:scale-110 transition-transform" />
              {isRtl ? 'حفظ جميع التغييرات' : 'Save All Changes'}
            </button>
          </motion.div>
        )}

        {activeTab === 'integrations' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Google Sheets Integration */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-emerald-500/10 rounded-2xl">
                  <FileText className="w-6 h-6 text-emerald-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'ربط Google Sheets' : 'Google Sheets Integration'}</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'معرف ورقة البيانات (Spreadsheet ID)' : 'Spreadsheet ID'}
                  </label>
                  <input 
                    name="gs_spreadsheetId"
                    defaultValue={settings.googleSheetsConfig?.spreadsheetId}
                    placeholder="e.g. 1aBcDeFgHiJkLmNoPqRsTuVwXyZ"
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="space-y-2">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'النطاق (Range)' : 'Range'}
                  </label>
                  <input 
                    name="gs_range"
                    defaultValue={settings.googleSheetsConfig?.range}
                    placeholder="e.g. Sheet1!A1"
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'مفتاح API الخاص بـ Google Sheets' : 'Google Sheets API Key'}
                  </label>
                  <input 
                    name="gs_apiKey"
                    type="password"
                    defaultValue={settings.googleSheetsConfig?.apiKey}
                    placeholder="AIzaSy..."
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3 px-4 text-sm font-bold focus:ring-2 focus:ring-emerald-500",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
              </div>
              
              <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                <input 
                  type="checkbox"
                  name="gs_active"
                  defaultChecked={settings.googleSheetsConfig?.active}
                  className="w-5 h-5 rounded-lg border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {isRtl ? 'تفعيل المزامنة التلقائية' : 'Enable Active Sync'}
                </span>
              </div>
            </div>

            {/* Webhook Integration */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-blue-500/10 rounded-2xl">
                  <Webhook className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'ربط Webhook (شركات الشحن)' : 'Webhook Integration (Shipping)'}</h3>
              </div>
              
              <div className="grid grid-cols-1 gap-6">
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'رابط الـ Webhook الخاص بك' : 'Your Webhook Endpoint'}
                  </label>
                  <div className={cn("flex items-center gap-2 p-4 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700", isRtl ? "flex-row-reverse" : "")}>
                    <code className="text-xs font-mono text-blue-600 dark:text-blue-400 break-all flex-1">
                      {window.location.origin}/api/webhook/shipping
                    </code>
                    <button 
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/api/webhook/shipping`);
                        toast.success(isRtl ? 'تم النسخ' : 'Copied');
                      }}
                      className="p-2 bg-white dark:bg-slate-900 rounded-lg shadow-sm hover:bg-slate-50 transition-all"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'رابط Webhook (خارجي)' : 'External Webhook URL'}
                  </label>
                  <input 
                    name="webhook_url" 
                    defaultValue={settings.webhookConfig?.url}
                    placeholder="https://api.shipping.com/webhook"
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'السر (Secret Key)' : 'Secret Key'}
                  </label>
                  <input 
                    name="webhook_secret" 
                    type="password"
                    defaultValue={settings.webhookConfig?.secret}
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
              </div>
              <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                <input 
                  type="checkbox" 
                  name="webhook_active"
                  defaultChecked={settings.webhookConfig?.active}
                  className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{isRtl ? 'تفعيل Webhook' : 'Enable Webhook'}</span>
              </div>
            </div>

            {/* WhatsApp Meta API Integration */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-green-500/10 rounded-2xl">
                  <Bot className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'ربط WhatsApp (Meta API)' : 'WhatsApp Integration (Meta API)'}</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'رمز الوصول (Access Token)' : 'Access Token'}
                  </label>
                  <input 
                    name="wa_accessToken"
                    type="password"
                    defaultValue={settings.chatbotConfig?.accessToken}
                    placeholder="EAAB..."
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-green-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'معرف رقم الهاتف (Phone Number ID)' : 'Phone Number ID'}
                  </label>
                  <input 
                    name="wa_phoneNumberId"
                    defaultValue={settings.chatbotConfig?.phoneNumberId}
                    placeholder="1234567890"
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-green-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'معرف حساب الأعمال (Business Account ID)' : 'Business Account ID'}
                  </label>
                  <input 
                    name="wa_businessAccountId"
                    defaultValue={settings.chatbotConfig?.businessAccountId}
                    placeholder="0987654321"
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-green-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'رمز التحقق (Verify Token)' : 'Verify Token'}
                  </label>
                  <input 
                    name="wa_verifyToken"
                    defaultValue={settings.chatbotConfig?.verifyToken}
                    placeholder="your_custom_token"
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-green-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
                <div className="md:col-span-2 space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'رسالة الترحيب التلقائية' : 'Welcome Message'}
                  </label>
                  <textarea 
                    name="wa_welcomeMessage"
                    defaultValue={settings.chatbotConfig?.welcomeMessage}
                    rows={3}
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-green-500 transition-all outline-none resize-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>
              </div>
              
              <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                <input 
                  type="checkbox"
                  name="wa_active"
                  defaultChecked={settings.chatbotConfig?.active}
                  className="w-5 h-5 rounded-lg border-slate-300 text-green-600 focus:ring-green-500"
                />
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {isRtl ? 'تفعيل ربط الواتساب' : 'Enable WhatsApp Integration'}
                </span>
              </div>

              <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl border border-blue-100 dark:border-blue-800">
                <p className={cn("text-xs font-bold text-blue-700 dark:text-blue-300 leading-relaxed", isRtl ? "text-right" : "")}>
                  {isRtl 
                    ? 'لاستقبال الرسائل، يرجى ضبط رابط الـ Webhook في Meta Developer Portal على: ' 
                    : 'To receive messages, set your Webhook URL in Meta Developer Portal to: '}
                  <code className="bg-white dark:bg-slate-800 px-2 py-0.5 rounded mx-1 font-mono">
                    {window.location.origin}/api/webhook/whatsapp
                  </code>
                </p>
              </div>
            </div>

            <button 
              type="submit"
              className="w-full flex items-center justify-center gap-3 py-5 bg-blue-600 text-white rounded-3xl font-black text-lg hover:bg-blue-700 transition-all shadow-2xl shadow-blue-500/40 group"
            >
              <Save className="w-6 h-6 group-hover:scale-110 transition-transform" />
              {isRtl ? 'حفظ جميع التغييرات' : 'Save All Changes'}
            </button>
          </motion.div>
        )}

        {activeTab === 'security' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Change Password */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-blue-500/10 rounded-2xl">
                  <Lock className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'تغيير كلمة المرور' : 'Change Password'}</h3>
              </div>
              
              <div className="space-y-6">
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'كلمة المرور الحالية' : 'Current Password'}
                  </label>
                  <input 
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className={cn(
                      "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                      isRtl ? "text-right" : ""
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3">
                    <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'كلمة المرور الجديدة' : 'New Password'}
                    </label>
                    <input 
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      minLength={6}
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                  <div className="space-y-3">
                    <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'تأكيد كلمة المرور الجديدة' : 'Confirm New Password'}
                    </label>
                    <input 
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      minLength={6}
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-5 text-sm font-bold focus:ring-2 focus:ring-blue-500 transition-all outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                </div>

                <button 
                  type="button"
                  onClick={handleChangePassword}
                  disabled={isChangingPassword}
                  className="w-full flex items-center justify-center gap-3 py-4 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 dark:hover:bg-slate-100 transition-all disabled:opacity-50"
                >
                  {isChangingPassword ? (
                    <div className="w-5 h-5 border-2 border-white dark:border-slate-900 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Key className="w-4 h-4" />
                  )}
                  {isRtl ? 'تحديث كلمة المرور' : 'Update Password'}
                </button>
              </div>
            </div>

            {/* Advanced Security Settings */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8 opacity-50 pointer-events-none">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-blue-500/10 rounded-2xl">
                  <Shield className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'إعدادات الأمان المتقدمة' : 'Advanced Security Settings'}</h3>
              </div>
              
              <div className="space-y-6">
                <div className={cn("flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                  <div className={cn("space-y-1", isRtl ? "text-right" : "")}>
                    <p className="text-sm font-black text-slate-900 dark:text-white">{isRtl ? 'المصادقة الثنائية (2FA)' : 'Two-Factor Authentication (2FA)'}</p>
                    <p className="text-xs text-slate-500 font-bold">{isRtl ? 'إضافة طبقة أمان إضافية لحسابك.' : 'Add an extra layer of security to your account.'}</p>
                  </div>
                  <div className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  </div>
                </div>

                <div className={cn("flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                  <div className={cn("space-y-1", isRtl ? "text-right" : "")}>
                    <p className="text-sm font-black text-slate-900 dark:text-white">{isRtl ? 'تنبيهات تسجيل الدخول' : 'Login Alerts'}</p>
                    <p className="text-xs text-slate-500 font-bold">{isRtl ? 'تلقي إشعار عند تسجيل الدخول من جهاز جديد.' : 'Receive a notification when logging in from a new device.'}</p>
                  </div>
                  <div className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Active Sessions */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-indigo-500/10 rounded-2xl">
                  <Globe className="w-6 h-6 text-indigo-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'الأجهزة النشطة' : 'Active Sessions'}</h3>
              </div>
              
              <div className="space-y-4">
                <div className={cn("flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                  <div className="w-10 h-10 bg-white dark:bg-slate-900 rounded-xl flex items-center justify-center shadow-sm">
                    <Globe className="w-5 h-5 text-slate-400" />
                  </div>
                  <div className={cn("flex-1", isRtl ? "text-right" : "")}>
                    <p className="text-sm font-black text-slate-900 dark:text-white">Chrome on Windows</p>
                    <p className="text-[10px] text-slate-500 font-bold">Casablanca, Morocco • {isRtl ? 'نشط الآن' : 'Active now'}</p>
                  </div>
                  <div className="px-3 py-1 bg-emerald-500/10 text-emerald-600 text-[10px] font-black rounded-lg uppercase">
                    {isRtl ? 'هذا الجهاز' : 'This Device'}
                  </div>
                </div>
              </div>
            </div>

            {/* License & Activation */}
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-amber-500/10 rounded-2xl">
                  <Key className="w-6 h-6 text-amber-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'التفعيل والترخيص' : 'License & Activation'}</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'مفتاح الترخيص (License Key)' : 'License Key'}
                  </label>
                  <div className="relative">
                    <div className={cn("absolute inset-y-0 flex items-center px-4 pointer-events-none text-slate-400", isRtl ? "right-0" : "left-0")}>
                      <Lock className="w-4 h-4" />
                    </div>
                    <input 
                      name="licenseKey" 
                      defaultValue={settings.licenseKey}
                      placeholder="XXXX-XXXX-XXXX-XXXX"
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-12 text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                </div>
                <div className="space-y-3">
                  <label className={cn("text-xs font-black text-slate-500 uppercase tracking-wider block", isRtl ? "text-right" : "")}>
                    {isRtl ? 'كود الشراء (Purchase Code)' : 'Purchase Code'}
                  </label>
                  <div className="relative">
                    <div className={cn("absolute inset-y-0 flex items-center px-4 pointer-events-none text-slate-400", isRtl ? "right-0" : "left-0")}>
                      <Key className="w-4 h-4" />
                    </div>
                    <input 
                      name="purchaseCode" 
                      defaultValue={settings.purchaseCode}
                      placeholder="envato-purchase-code"
                      className={cn(
                        "w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl py-3.5 px-12 text-sm font-bold focus:ring-2 focus:ring-amber-500 transition-all outline-none",
                        isRtl ? "text-right" : ""
                      )}
                    />
                  </div>
                </div>
              </div>
            </div>

            <button 
              type="submit"
              className="w-full flex items-center justify-center gap-3 py-5 bg-blue-600 text-white rounded-3xl font-black text-lg hover:bg-blue-700 transition-all shadow-2xl shadow-blue-500/40 group"
            >
              <Save className="w-6 h-6 group-hover:scale-110 transition-transform" />
              {isRtl ? 'حفظ جميع التغييرات' : 'Save All Changes'}
            </button>
          </motion.div>
        )}
        {activeTab === 'database' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-8">
              <div className={cn("flex items-center gap-4 pb-6 border-b dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                <div className="p-3 bg-blue-500/10 rounded-2xl">
                  <Settings className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">{isRtl ? 'إدارة البيانات' : 'Data Management'}</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <h4 className={cn("text-sm font-black text-slate-900 dark:text-white mb-2", isRtl ? "text-right" : "")}>
                    {isRtl ? 'تصدير البيانات' : 'Export Data'}
                  </h4>
                  <p className={cn("text-xs text-slate-500 mb-4", isRtl ? "text-right" : "")}>
                    {isRtl ? 'قم بتحميل نسخة احتياطية من جميع الطلبات والمنتجات.' : 'Download a backup of all orders and products.'}
                  </p>
                  <button 
                    type="button"
                    onClick={() => toast.info(isRtl ? 'سيتم تفعيل هذه الميزة قريباً' : 'This feature will be available soon')}
                    className="w-full py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-black hover:bg-slate-50 transition-all"
                  >
                    {isRtl ? 'تصدير بصيغة JSON' : 'Export as JSON'}
                  </button>
                </div>

                <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <h4 className={cn("text-sm font-black text-slate-900 dark:text-white mb-2", isRtl ? "text-right" : "")}>
                    {isRtl ? 'تنظيف السجلات' : 'Clear Logs'}
                  </h4>
                  <p className={cn("text-xs text-slate-500 mb-4", isRtl ? "text-right" : "")}>
                    {isRtl ? 'حذف جميع سجلات النظام القديمة لتوفير المساحة.' : 'Delete all old system logs to save space.'}
                  </p>
                  <button 
                    type="button"
                    onClick={() => toast.info(isRtl ? 'سيتم تفعيل هذه الميزة قريباً' : 'This feature will be available soon')}
                    className="w-full py-3 bg-rose-50 text-rose-600 border border-rose-100 rounded-xl text-xs font-black hover:bg-rose-100 transition-all"
                  >
                    {isRtl ? 'تنظيف الآن' : 'Clear Now'}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </form>
    </div>
  );
}
