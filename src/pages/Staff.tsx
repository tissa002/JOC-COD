import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Plus, 
  Shield, 
  Mail, 
  Phone, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  XCircle,
  CheckCircle2,
  Lock,
  UserPlus,
  Search,
  BadgeCheck,
  RefreshCw,
  X
} from 'lucide-react';
import { auth } from '../firebase';
import { useOffline } from '../hooks/useOffline';
import { cn } from '../lib/utils';
import { StaffMember } from '../types';

const Staff: React.FC = () => {
  const { staff, settings, addStaff, updateStaff, deleteStaff, fullRefresh } = useOffline();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    const user = auth.currentUser;
    if (user) {
      await fullRefresh(user.uid);
    }
    setIsRefreshing(false);
  }, [fullRefresh]);

  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  const [formData, setFormData] = useState<Partial<StaffMember>>({
    name: '',
    role: 'staff',
    email: '',
    password: '',
    phone: '',
    active: true,
    permissions: {
      dashboard: true,
      orders: true,
      products: true,
      customers: true,
      reports: true,
      expenses: true,
      settings: false,
      shipping: false,
      staff: false,
      chatbot: false,
      profit: false,
      debts: false
    }
  });

  React.useEffect(() => {
    if (editingStaff) {
      setFormData({
        ...editingStaff,
        password: editingStaff.password || ''
      });
    } else {
      setFormData({
        name: '',
        role: 'staff',
        email: '',
        password: '',
        phone: '',
        active: true,
        permissions: {
          dashboard: true,
          orders: true,
          products: true,
          customers: true,
          reports: true,
          expenses: true,
          settings: false,
          shipping: false,
          staff: false,
          chatbot: false,
          profit: false,
          debts: false
        }
      });
    }
  }, [editingStaff, isModalOpen]);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const staffData = {
      ...formData,
      id: editingStaff?.id || crypto.randomUUID(),
      createdAt: editingStaff?.createdAt || new Date().toISOString()
    } as StaffMember;

    if (editingStaff) {
      await updateStaff(editingStaff.id, staffData);
    } else {
      await addStaff(staffData);
    }
    setIsModalOpen(false);
    setEditingStaff(null);
  }, [formData, editingStaff, updateStaff, addStaff]);

  const filteredStaff = useMemo(() => staff.filter(s => 
    (s.name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
    (s.email?.toLowerCase() || '').includes(searchTerm.toLowerCase())
  ), [staff, searchTerm]);

  const roles = useMemo(() => [
    { id: 'admin', label: isRtl ? 'مدير' : 'Admin', color: 'text-rose-500 bg-rose-50 dark:bg-rose-900/20' },
    { id: 'manager', label: isRtl ? 'مشرف' : 'Manager', color: 'text-amber-500 bg-amber-50 dark:bg-amber-900/20' },
    { id: 'staff', label: isRtl ? 'موظف' : 'Staff', color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' },
    { id: 'delivery', label: isRtl ? 'موزع' : 'Delivery', color: 'text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' }
  ], [isRtl]);

  const permissionsList = useMemo(() => [
    { id: 'dashboard', label: isRtl ? 'لوحة التحكم' : 'Dashboard' },
    { id: 'orders', label: isRtl ? 'الطلبات' : 'Orders' },
    { id: 'products', label: isRtl ? 'المنتجات' : 'Products' },
    { id: 'customers', label: isRtl ? 'العملاء' : 'Customers' },
    { id: 'reports', label: isRtl ? 'التقارير' : 'Reports' },
    { id: 'expenses', label: isRtl ? 'المصاريف' : 'Expenses' },
    { id: 'settings', label: isRtl ? 'الإعدادات' : 'Settings' },
    { id: 'shipping', label: isRtl ? 'الشحن' : 'Shipping' },
    { id: 'staff', label: isRtl ? 'الموظفين' : 'Staff' },
    { id: 'chatbot', label: isRtl ? 'الواتساب' : 'WhatsApp' },
    { id: 'profit', label: isRtl ? 'الأرباح' : 'Profit' },
    { id: 'debts', label: isRtl ? 'الديون' : 'Debts' },
  ], [isRtl]);

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className={cn("flex flex-col lg:flex-row lg:items-center justify-between gap-6", isRtl ? "lg:flex-row-reverse" : "")}>
        <div className={cn("flex items-center gap-5", isRtl ? "flex-row-reverse" : "")}>
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-violet-500 to-purple-600 p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <Users className="w-8 h-8 text-violet-500" />
            </div>
          </div>
          <div className={isRtl ? "text-right" : ""}>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'إدارة الفريق' : 'Staff Management'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Shield className="w-4 h-4 text-violet-500" />
              {isRtl ? 'إدارة الموظفين والصلاحيات والأدوار' : 'Manage staff members, permissions, and roles'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={cn(
              "p-4 bg-white dark:bg-slate-800 rounded-2xl text-slate-400 hover:text-primary transition-all shadow-sm border border-slate-100 dark:border-slate-800",
              isRefreshing && "animate-spin"
            )}
            title={isRtl ? 'تحديث البيانات' : 'Refresh Data'}
          >
            <RefreshCw className={cn("w-5 h-5", isRefreshing && "animate-spin")} />
          </button>
          <button 
            onClick={() => { setEditingStaff(null); setIsModalOpen(true); }}
            className="btn-primary py-4 px-8 text-sm shadow-vibrant"
          >
            <UserPlus className="w-5 h-5" />
            <span>{isRtl ? 'إضافة موظف' : 'Add Staff Member'}</span>
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="app-card border-none shadow-soft p-6">
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary transition-colors" />
          <input 
            type="text" 
            placeholder={isRtl ? 'بحث باسم الموظف أو البريد الإلكتروني...' : 'Search by name or email...'}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-12 py-4 rounded-2xl"
          />
        </div>
      </div>

      {/* Staff Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredStaff.map((member) => {
          const role = roles.find(r => r.id === member.role);
          const activePermissions = Object.entries(member.permissions || {})
            .filter(([_, value]) => value)
            .map(([key, _]) => key);

          return (
            <motion.div 
              key={member.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="app-card border-none shadow-soft group hover:shadow-vibrant transition-all duration-500 relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-all duration-500 group-hover:scale-110">
                  <Users className="w-8 h-8" />
                </div>
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm border",
                    member.active ? "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-400" : "bg-slate-50 text-slate-400 border-slate-100 dark:bg-slate-800 dark:text-slate-500"
                  )}>
                    {member.active ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'معطل' : 'Disabled')}
                  </div>
                  <button 
                    onClick={() => deleteStaff(member.id)}
                    className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="mb-8">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{member.name}</h3>
                  {member.role === 'admin' && <BadgeCheck className="w-5 h-5 text-blue-500" />}
                </div>
                <span className={cn(
                  "px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest",
                  role?.color
                )}>
                  {role?.label}
                </span>
              </div>

              <div className="space-y-3 mb-8">
                <div className="flex items-center gap-3 text-sm font-bold text-slate-500 dark:text-slate-400">
                  <Mail className="w-4 h-4 text-violet-500" />
                  {member.email}
                </div>
                <div className="flex items-center gap-3 text-sm font-bold text-slate-500 dark:text-slate-400">
                  <Phone className="w-4 h-4 text-violet-500" />
                  {member.phone}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-8">
                {activePermissions.slice(0, 3).map(p => (
                  <span key={p} className="text-[9px] font-black text-slate-400 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md border border-slate-100 dark:border-slate-700">
                    {permissionsList.find(pl => pl.id === p)?.label}
                  </span>
                ))}
                {activePermissions.length > 3 && (
                  <span className="text-[9px] font-black text-slate-400 bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-md">
                    +{activePermissions.length - 3}
                  </span>
                )}
              </div>

              <button 
                onClick={() => { setEditingStaff(member); setIsModalOpen(true); }}
                className="w-full flex items-center justify-center gap-2 py-4 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl font-black text-sm hover:bg-primary hover:text-white transition-all shadow-sm"
              >
                <Edit2 className="w-4 h-4" />
                <span>{isRtl ? 'تعديل الصلاحيات' : 'Edit Permissions'}</span>
              </button>
            </motion.div>
          );
        })}
      </div>

      {/* Empty State */}
      {staff.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-20 text-center shadow-soft">
          <div className="w-24 h-24 bg-slate-100 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center text-slate-300 mx-auto mb-8">
            <Users className="w-12 h-12" />
          </div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-3 tracking-tight">
            {isRtl ? 'لا يوجد موظفين' : 'No Staff Members'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 font-bold max-w-md mx-auto text-lg leading-relaxed">
            {isRtl ? 'ابدأ بإضافة أعضاء فريقك وتعيين الصلاحيات المناسبة لهم.' : 'Start by adding your team members and assigning them appropriate permissions.'}
          </p>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="mt-10 btn-primary py-4 px-10 text-sm shadow-vibrant"
          >
            <UserPlus className="w-5 h-5" />
            {isRtl ? 'إضافة موظف' : 'Add Staff Member'}
          </button>
        </div>
      )}

      {/* Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-2xl h-full md:h-auto md:max-h-[90vh] overflow-y-auto rounded-none md:rounded-[2.5rem] shadow-2xl border-none md:border md:border-slate-100 md:dark:border-slate-800"
            >
              <div className={cn("p-6 md:p-8 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md z-10 flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {editingStaff ? (isRtl ? 'تعديل الموظف' : 'Edit Staff Member') : (isRtl ? 'إضافة موظف جديد' : 'Add New Staff Member')}
                </h2>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="p-3 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-all shadow-sm"
                >
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="md:col-span-2">
                    <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block", isRtl ? "text-right" : "")}>{isRtl ? 'الاسم الكامل' : 'Full Name'}</label>
                    <input 
                      type="text" 
                      required
                      value={formData.name || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className={cn("input-field py-3 rounded-xl", isRtl ? "text-right" : "")}
                    />
                  </div>
                  <div>
                    <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block", isRtl ? "text-right" : "")}>{isRtl ? 'البريد الإلكتروني (للدخول)' : 'Email (for Login)'}</label>
                    <input 
                      type="email" 
                      required
                      value={formData.email || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      className={cn("input-field py-3 rounded-xl", isRtl ? "text-right" : "")}
                    />
                  </div>
                  <div>
                    <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block", isRtl ? "text-right" : "")}>{isRtl ? 'كلمة المرور' : 'Password'}</label>
                    <input 
                      type="password" 
                      required={!editingStaff}
                      value={formData.password || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                      className={cn("input-field py-3 rounded-xl", isRtl ? "text-right" : "")}
                      placeholder={editingStaff ? (isRtl ? 'اتركه فارغاً للإبقاء' : 'Leave blank to keep') : ''}
                    />
                  </div>
                  <div>
                    <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block", isRtl ? "text-right" : "")}>{isRtl ? 'رقم الهاتف' : 'Phone Number'}</label>
                    <input 
                      type="tel" 
                      required
                      value={formData.phone || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                      className={cn("input-field py-3 rounded-xl", isRtl ? "text-right" : "")}
                    />
                  </div>
                  <div>
                    <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 block", isRtl ? "text-right" : "")}>{isRtl ? 'الدور الوظيفي' : 'Role'}</label>
                    <select 
                      required
                      value={formData.role || 'staff'}
                      onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value as any }))}
                      className={cn("input-field py-3 rounded-xl appearance-none", isRtl ? "text-right" : "")}
                    >
                      {roles.map(r => (
                        <option key={r.id} value={r.id}>{r.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className={cn("text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block", isRtl ? "text-right" : "")}>{isRtl ? 'الصلاحيات' : 'Permissions'}</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {permissionsList.map(p => (
                        <label key={p.id} className={cn("flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl cursor-pointer hover:bg-primary/5 transition-all group", isRtl ? "flex-row-reverse" : "")}>
                          <input 
                            type="checkbox" 
                            checked={!!(formData.permissions as any)?.[p.id]}
                            onChange={(e) => {
                              const current = formData.permissions || {} as any;
                              setFormData(prev => ({ 
                                ...prev, 
                                permissions: { 
                                  ...current, 
                                  [p.id]: e.target.checked 
                                } 
                              }));
                            }}
                            className="w-5 h-5 rounded-lg border-slate-300 text-primary focus:ring-primary"
                          />
                          <span className="text-sm font-bold text-slate-600 dark:text-slate-400 group-hover:text-primary transition-colors">{p.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>

                <div className={cn("pt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-4", isRtl ? "flex-row-reverse" : "")}>
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-8 py-4 text-sm font-black text-slate-500 hover:text-slate-700 transition-all"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button 
                    type="submit"
                    className="btn-primary py-4 px-12 text-sm shadow-vibrant"
                  >
                    {editingStaff ? (isRtl ? 'حفظ التغييرات' : 'Save Changes') : (isRtl ? 'إضافة الموظف' : 'Add Staff')}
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

export default Staff;
