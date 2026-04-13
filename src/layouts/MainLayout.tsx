import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  MessageSquare,
  LayoutDashboard, 
  ShoppingCart, 
  Package, 
  Users, 
  Calculator, 
  BarChart3, 
  Settings, 
  LogOut, 
  Menu, 
  X, 
  Wifi, 
  WifiOff,
  UserCircle,
  Bell,
  Search,
  Plus,
  CreditCard,
  Zap,
  Truck,
  Wallet,
  FileText,
  UserCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { auth } from '../firebase';
import { useOffline } from '../hooks/useOffline';
import { useAutomations } from '../lib/useAutomations';

import { useAuth } from '../contexts/AuthContext';

const MainLayout: React.FC<{ children: React.ReactNode }> = React.memo(({ children }) => {
  const { user, logout } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const navigate = useNavigate();
  const { settings } = useOffline();
  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  // Use the custom hook for automations
  useAutomations(storeSettings || null, storeSettings?.language || 'ar');

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const navItems = [
    { name: 'Dashboard', label: '🏠 الرئيسية', path: '/', icon: LayoutDashboard, color: 'from-indigo-500 to-blue-500' },
    { name: 'Chats', label: '💬 المحادثات', path: '/chats', icon: MessageSquare, color: 'from-green-500 to-emerald-500' },
    { name: 'Daily Profit', label: '💰 الربح اليومي', path: '/daily-profit', icon: Calculator, color: 'from-rose-500 to-pink-500' },
    { name: 'Orders', label: '📦 الطلبيات', path: '/orders', icon: ShoppingCart, color: 'from-emerald-500 to-teal-500' },
    { name: 'Products', label: '🏷️ المنتجات', path: '/products', icon: Package, color: 'from-amber-500 to-orange-500' },
    { name: 'Customers', label: '👥 العملاء CRM', path: '/customers', icon: Users, color: 'from-violet-500 to-purple-500' },
    { name: 'Tracking', label: '🚚 تتبع الشحنات', path: '/tracking', icon: Truck, color: 'from-blue-500 to-indigo-500' },
    { name: 'Debts', label: '💳 الديون', path: '/debts', icon: CreditCard, color: 'from-orange-500 to-red-500' },
    { name: 'Expenses', label: '💸 المصاريف', path: '/expenses', icon: Wallet, color: 'from-rose-500 to-red-500' },
    { name: 'Shipping', label: '⚙️ الشحن', path: '/shipping', icon: Truck, color: 'from-indigo-500 to-blue-500' },
    { name: 'Reports', label: '📊 التقارير', path: '/reports', icon: BarChart3, color: 'from-cyan-500 to-blue-500' },
    { name: 'Invoices', label: '📄 الفواتير', path: '/invoices', icon: FileText, color: 'from-blue-400 to-blue-600' },
    { name: 'Staff', label: '👨‍💼 الموظفين', path: '/staff', icon: UserCheck, color: 'from-purple-500 to-violet-500' },
    { name: 'Automations', label: '⚡ الأتمتة', path: '/automations', icon: Zap, color: 'from-yellow-400 to-amber-500' },
    { name: 'Settings', label: '🛠️ الإعدادات', path: '/settings', icon: Settings, color: 'from-slate-500 to-slate-700' },
  ];

  const handleLogout = useCallback(async () => {
    await logout();
    navigate('/login');
  }, [logout, navigate]);

  const toggleSidebar = useCallback(() => setIsSidebarOpen(prev => !prev), []);
  const closeMobileMenu = useCallback(() => setIsMobileMenuOpen(false), []);
  const openMobileMenu = useCallback(() => setIsMobileMenuOpen(true), []);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex font-sans">
      {/* Desktop Sidebar */}
      <aside 
        className={cn(
          "hidden lg:flex flex-col bg-gradient-to-b from-primary to-primary-dark border-none transition-all duration-300 sticky top-0 h-screen shadow-2xl z-50",
          isSidebarOpen ? "w-64" : "w-20"
        )}
      >
        <div className="p-6 flex items-center justify-between">
          {isSidebarOpen ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl flex items-center justify-center text-white font-black text-xl shadow-xl overflow-hidden">
                {storeSettings?.logo ? (
                  <img src={storeSettings.logo} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  storeSettings?.name?.[0] || 'C'
                )}
              </div>
              <span className="font-black text-xl tracking-tighter text-white">
                {storeSettings?.name || 'COD Manager'}
              </span>
            </div>
          ) : (
            <div className="w-10 h-10 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl flex items-center justify-center text-white font-black text-xl mx-auto shadow-xl overflow-hidden">
              {storeSettings?.logo ? (
                <img src={storeSettings.logo} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                storeSettings?.name?.[0] || 'C'
              )}
            </div>
          )}
        </div>

        <nav className="flex-1 px-3 space-y-1 mt-4 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => cn(
                "flex items-center gap-2 px-3 py-2 rounded-xl transition-all group relative overflow-hidden",
                isActive 
                  ? "bg-white text-primary shadow-lg shadow-black/10 font-black scale-[1.01]" 
                  : "text-white/60 hover:text-white hover:bg-white/10 font-bold"
              )}
            >
              {({ isActive }) => (
                <>
                  <div className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center transition-all",
                    isActive ? "bg-primary/10 text-primary" : "bg-white/10 text-white group-hover:bg-white/20"
                  )}>
                    <item.icon className="w-3.5 h-3.5" />
                  </div>
                  {isSidebarOpen && <span className="text-xs tracking-tight">{isRtl ? item.label : item.name}</span>}
                  {isActive && isSidebarOpen && (
                    <motion.div 
                      layoutId="activeNav"
                      className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-primary rounded-r-full"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <button 
            onClick={handleLogout}
            className={cn(
              "flex items-center gap-3 px-4 py-3 w-full rounded-xl text-white/60 hover:text-white hover:bg-rose-500/20 transition-all font-black text-sm",
              isSidebarOpen ? "" : "justify-center"
            )}
          >
            <LogOut className="w-5 h-5" />
            {isSidebarOpen && <span className="tracking-tight">Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-4 left-4 right-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-slate-200/50 dark:border-slate-800/50 px-1 py-2 flex items-center justify-around z-50 rounded-[2rem] shadow-2xl">
        <NavLink
          to="/"
          className={({ isActive }) => cn(
            "flex flex-col items-center gap-1 transition-all relative px-1",
            isActive ? "text-primary scale-105" : "text-slate-400"
          )}
        >
          {({ isActive }) => (
            <>
              <div className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center transition-all",
                isActive ? "bg-primary text-white shadow-lg shadow-primary/30" : "bg-slate-100 dark:bg-slate-800"
              )}>
                <LayoutDashboard className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-black uppercase tracking-tighter">{isRtl ? 'الرئيسية' : 'Home'}</span>
            </>
          )}
        </NavLink>

        <NavLink
          to="/orders"
          className={({ isActive }) => cn(
            "flex flex-col items-center gap-1 transition-all relative px-1",
            isActive ? "text-primary scale-105" : "text-slate-400"
          )}
        >
          {({ isActive }) => (
            <>
              <div className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center transition-all",
                isActive ? "bg-primary text-white shadow-lg shadow-primary/30" : "bg-slate-100 dark:bg-slate-800"
              )}>
                <ShoppingCart className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-black uppercase tracking-tighter">{isRtl ? 'الطلبيات' : 'Orders'}</span>
            </>
          )}
        </NavLink>

        {/* Central New Order Button */}
        <div className="relative -top-6">
          <button 
            onClick={() => navigate('/orders')}
            className="w-14 h-14 bg-gradient-to-br from-secondary to-accent rounded-full flex items-center justify-center text-white shadow-xl shadow-secondary/40 border-4 border-white dark:border-slate-900 active:scale-90 transition-all"
          >
            <Plus className="w-7 h-7" />
          </button>
        </div>

        <NavLink
          to="/daily-profit"
          className={({ isActive }) => cn(
            "flex flex-col items-center gap-1 transition-all relative px-1",
            isActive ? "text-primary scale-105" : "text-slate-400"
          )}
        >
          {({ isActive }) => (
            <>
              <div className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center transition-all",
                isActive ? "bg-primary text-white shadow-lg shadow-primary/30" : "bg-slate-100 dark:bg-slate-800"
              )}>
                <Calculator className="w-4 h-4" />
              </div>
              <span className="text-[9px] font-black uppercase tracking-tighter">{isRtl ? 'الربح' : 'Profit'}</span>
            </>
          )}
        </NavLink>

        <button 
          onClick={openMobileMenu}
          className="flex flex-col items-center gap-1 transition-all relative px-1 text-slate-400"
        >
          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
            <Menu className="w-4 h-4" />
          </div>
          <span className="text-[9px] font-black uppercase tracking-tighter">{isRtl ? 'القائمة' : 'Menu'}</span>
        </button>
      </nav>

      {/* Mobile Menu Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeMobileMenu}
              className="fixed inset-0 bg-black/60 backdrop-blur-md z-[60] lg:hidden"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              className="fixed top-0 right-0 bottom-0 w-72 bg-white dark:bg-slate-900 z-[70] lg:hidden p-6 shadow-2xl overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
                    <Settings className="w-5 h-5" />
                  </div>
                  <span className="font-black text-lg text-slate-900 dark:text-white tracking-tight">{isRtl ? 'القائمة' : 'Menu'}</span>
                </div>
                <button onClick={closeMobileMenu} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500 hover:text-primary transition-all">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2">
                {navItems.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    onClick={closeMobileMenu}
                    className={({ isActive }) => cn(
                      "flex items-center gap-2 px-3 py-2 rounded-xl transition-all font-black text-xs",
                      isActive 
                        ? "bg-primary text-white shadow-vibrant" 
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-primary"
                    )}
                  >
                    {({ isActive }) => (
                      <>
                        <div className={cn(
                          "w-7 h-7 rounded-lg flex items-center justify-center transition-all",
                          isActive ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                        )}>
                          <item.icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="tracking-tight">{isRtl ? item.label : item.name}</span>
                      </>
                    )}
                  </NavLink>
                ))}
                <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800">
                  <button 
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 w-full rounded-2xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all font-black text-sm"
                  >
                    <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-900/20 flex items-center justify-center">
                      <LogOut className="w-4 h-4" />
                    </div>
                    <span className="tracking-tight">{isRtl ? 'تسجيل الخروج' : 'Logout'}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 pb-32 lg:pb-0">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-800/50 px-4 lg:px-8 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <button 
              onClick={toggleSidebar}
              className="hidden lg:flex p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all text-slate-500 hover:text-primary"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="relative hidden md:block">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder={isRtl ? 'ابحث عن أي شيء...' : 'Search anything...'}
                className="pl-11 pr-4 py-2.5 bg-slate-100 dark:bg-slate-800/50 border-transparent rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:bg-white dark:focus:bg-slate-800 w-72 transition-all shadow-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 lg:gap-6">
            {/* Online/Offline Status */}
            <div className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm",
              isOnline 
                ? "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-800/30" 
                : "bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-800/30"
            )}>
              <div className={cn("w-2 h-2 rounded-full animate-pulse", isOnline ? "bg-emerald-500" : "bg-rose-500")}></div>
              <span>{isOnline ? (isRtl ? 'متصل' : 'Online') : (isRtl ? 'غير متصل' : 'Offline')}</span>
            </div>

            <button className="p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all relative group">
              <Bell className="w-6 h-6 group-hover:text-primary transition-all" />
              <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-secondary rounded-full border-2 border-white dark:border-slate-900 shadow-sm"></span>
            </button>

            <div className="flex items-center gap-4 pl-4 lg:pl-8 border-l border-slate-200 dark:border-slate-800">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-black text-slate-900 dark:text-white leading-none tracking-tight">{user?.displayName || 'Admin'}</p>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1.5 flex items-center justify-end gap-1">
                  <div className="w-1 h-1 rounded-full bg-primary"></div>
                  {user?.role || 'Administrator'}
                </div>
              </div>
              <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center text-white shadow-vibrant p-0.5 overflow-hidden">
                <div className="w-full h-full rounded-[0.9rem] bg-white dark:bg-slate-900 flex items-center justify-center overflow-hidden">
                  {storeSettings?.logo ? (
                    <img src={storeSettings.logo} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <UserCircle className="w-7 h-7 text-primary" />
                  )}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-4 lg:p-8 max-w-[1600px] mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
});

export default MainLayout;
