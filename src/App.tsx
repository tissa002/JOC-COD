import { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { auth, db } from './firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { OperationType, handleFirestoreError } from './lib/utils';
import { syncManager } from './services/syncManager';
import { useOffline } from './hooks/useOffline';

// Layouts
import MainLayout from './layouts/MainLayout';

// Lazy loaded Pages
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const DailyProfit = lazy(() => import('./pages/DailyProfit'));
const Orders = lazy(() => import('./pages/Orders'));
const Products = lazy(() => import('./pages/Products'));
const Customers = lazy(() => import('./pages/Customers'));
const Tracking = lazy(() => import('./pages/Tracking'));
const Debts = lazy(() => import('./pages/Debts'));
const Expenses = lazy(() => import('./pages/Expenses'));
const Shipping = lazy(() => import('./pages/Shipping'));
const Reports = lazy(() => import('./pages/Reports'));
const Invoices = lazy(() => import('./pages/Invoices'));
const Staff = lazy(() => import('./pages/Staff'));
const Chats = lazy(() => import('./pages/Chats'));
const Automations = lazy(() => import('./pages/Automations'));
const Settings = lazy(() => import('./pages/Settings'));

import ErrorBoundary from './components/ErrorBoundary';

const PageLoader = ({ language }: { language: 'ar' | 'en' }) => (
  <div className="flex flex-col items-center justify-center p-20 gap-4">
    <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    <p className="text-slate-500 font-bold text-sm">
      {language === 'ar' ? 'جاري التحميل...' : 'Loading...'}
    </p>
  </div>
);

import { useAuth } from './contexts/AuthContext';

export default function App() {
  const { settings } = useOffline();
  const { user, firebaseUser, loading: authLoading } = useAuth();
  const [language, setLanguage] = useState<'ar' | 'en'>('ar');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    if (settings && settings[0]) {
      if (settings[0].language) setLanguage(settings[0].language);
      if (settings[0].theme) setTheme(settings[0].theme);
    }
  }, [settings]);

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-950 gap-6">
        <div className="relative">
          <div className="w-20 h-20 border-4 border-primary/20 rounded-3xl animate-pulse" />
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin shadow-vibrant" />
          </div>
        </div>
        <div className="flex flex-col items-center gap-2">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter">JOC COD</h2>
          <p className="text-slate-500 dark:text-slate-400 font-bold text-sm animate-pulse">
            {language === 'ar' ? 'جاري التحميل...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Router>
        <Toaster position="top-center" richColors />
        <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-slate-950" />}>
          <Routes>
            <Route 
              path="/login" 
              element={!firebaseUser ? <Login /> : <Navigate to="/" />} 
            />
            
            <Route 
              path="/*" 
              element={
                firebaseUser ? (
                  <MainLayout>
                    <Suspense fallback={<PageLoader language={language} />}>
                      <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/daily-profit" element={<DailyProfit />} />
                        <Route path="/orders" element={<Orders />} />
                        <Route path="/products" element={<Products />} />
                        <Route path="/customers" element={<Customers />} />
                        <Route path="/tracking" element={<Tracking />} />
                        <Route path="/debts" element={<Debts />} />
                        <Route path="/expenses" element={<Expenses />} />
                        <Route path="/shipping" element={<Shipping />} />
                        <Route path="/reports" element={<Reports />} />
                        <Route path="/invoices" element={<Invoices />} />
                        <Route path="/staff" element={<Staff />} />
                        <Route path="/chats" element={<Chats />} />
                        <Route path="/automations" element={<Automations />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="*" element={<Navigate to="/" />} />
                      </Routes>
                    </Suspense>
                  </MainLayout>
                ) : (
                  <Navigate to="/login" />
                )
              } 
            />
          </Routes>
        </Suspense>
      </Router>
    </ErrorBoundary>
  );
}
