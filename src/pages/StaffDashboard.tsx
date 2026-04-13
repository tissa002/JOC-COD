import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { confirmationService } from '../services/confirmationService';
import { motion } from 'motion/react';
import { 
  CheckCircle2, 
  XCircle, 
  Truck, 
  TrendingUp, 
  DollarSign, 
  Award,
  Clock,
  Package
} from 'lucide-react';
import { cn } from '../lib/utils';

const StaffDashboard: React.FC = () => {
  const { staffProfile } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (staffProfile) {
      confirmationService.getEmployeeStats(staffProfile.id).then(res => {
        setStats(res);
        setLoading(false);
      });
    }
  }, [staffProfile]);

  if (loading) return <div>Loading stats...</div>;

  const cards = [
    { 
      label: 'Confirmation Rate', 
      value: `${stats.confirmationRate.toFixed(1)}%`, 
      icon: CheckCircle2, 
      color: 'text-emerald-600', 
      bg: 'bg-emerald-50' 
    },
    { 
      label: 'Delivery Rate', 
      value: `${stats.deliveredRate.toFixed(1)}%`, 
      icon: Truck, 
      color: 'text-blue-600', 
      bg: 'bg-blue-50' 
    },
    { 
      label: 'Cancellation Rate', 
      value: `${stats.cancellationRate.toFixed(1)}%`, 
      icon: XCircle, 
      color: 'text-rose-600', 
      bg: 'bg-rose-50' 
    },
    { 
      label: 'Total Commission', 
      value: `${stats.totalCommission.toFixed(2)} DH`, 
      icon: DollarSign, 
      color: 'text-amber-600', 
      bg: 'bg-amber-50' 
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Welcome back, {staffProfile?.name}
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-bold">
            Here's your performance overview for this month
          </p>
        </div>
        <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-2 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
            <Award className="w-6 h-6" />
          </div>
          <div className="pr-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bonus Progress</p>
            <p className="text-sm font-black text-slate-900 dark:text-white">
              {stats.total} / {staffProfile?.bonusThreshold} Orders
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800"
          >
            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center mb-4", card.bg)}>
              <card.icon className={cn("w-6 h-6", card.color)} />
            </div>
            <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">{card.label}</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{card.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-sm border border-slate-200 dark:border-slate-800">
          <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            <Clock className="w-6 h-6 text-primary" />
            Recent Activity
          </h3>
          <div className="space-y-6">
            {/* Placeholder for recent orders confirmed by this staff */}
            <div className="flex items-center justify-center h-48 text-slate-400 font-bold italic">
              No recent activity found
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-primary to-primary-dark rounded-3xl p-8 text-white shadow-xl shadow-primary/20">
          <h3 className="text-xl font-black mb-6 flex items-center gap-2">
            <TrendingUp className="w-6 h-6" />
            Upsell Performance
          </h3>
          <div className="space-y-8">
            <div>
              <p className="text-white/60 text-sm font-bold mb-1">Total Upsell Amount</p>
              <p className="text-4xl font-black tracking-tighter">{stats.totalUpsell.toFixed(2)} DH</p>
            </div>
            
            <div className="pt-8 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold">Monthly Goal</span>
                <span className="text-sm font-black">75%</span>
              </div>
              <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-white w-3/4 rounded-full shadow-[0_0_15px_rgba(255,255,255,0.5)]" />
              </div>
            </div>

            <button className="w-full py-4 bg-white text-primary font-black rounded-2xl hover:bg-slate-50 transition-all shadow-lg">
              View My Invoices
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffDashboard;
