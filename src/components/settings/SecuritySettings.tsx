import React from 'react';
import { Shield, Trash2 } from 'lucide-react';

interface SecuritySettingsProps {
  isRtl: boolean;
}

const SecuritySettings: React.FC<SecuritySettingsProps> = ({ isRtl }) => {
  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'الأمان والخصوصية' : 'Security & Privacy'}</h3>
          <p className="text-slate-500 text-sm font-bold mt-1">{isRtl ? 'إدارة حماية بياناتك والوصول إليها' : 'Manage your data protection and access'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="p-8 bg-slate-50 dark:bg-slate-800/50 rounded-[2rem] border border-slate-100 dark:border-slate-800 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
              <Shield className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'تشفير البيانات المحلية' : 'Local Data Encryption'}</h4>
              <p className="text-sm font-bold text-slate-500 mt-0.5">{isRtl ? 'يتم تشفير جميع بياناتك محلياً لضمان أقصى درجات الخصوصية' : 'All your data is encrypted locally to ensure maximum privacy'}</p>
            </div>
          </div>
          <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl">
            <span className="text-sm font-bold text-slate-600 dark:text-slate-400">{isRtl ? 'حالة التشفير' : 'Encryption Status'}</span>
            <span className="px-3 py-1 bg-emerald-500/10 text-emerald-600 text-[10px] font-black rounded-lg uppercase tracking-widest">{isRtl ? 'مفعل' : 'Active'}</span>
          </div>
        </div>

        <div className="p-8 bg-rose-50 dark:bg-rose-900/10 rounded-[2rem] border border-rose-100 dark:border-rose-900/20 space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-xl shadow-rose-500/20">
              <Trash2 className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-lg font-black text-rose-600 tracking-tight">{isRtl ? 'منطقة الخطر' : 'Danger Zone'}</h4>
              <p className="text-sm font-bold text-slate-500 mt-0.5">{isRtl ? 'حذف جميع البيانات المحلية بشكل نهائي' : 'Permanently delete all local data'}</p>
            </div>
          </div>
          <button 
            onClick={() => {
              if (window.confirm(isRtl ? 'هل أنت متأكد من حذف جميع البيانات؟ لا يمكن التراجع عن هذا الإجراء.' : 'Are you sure you want to delete all data? This action cannot be undone.')) {
                localStorage.clear();
                window.location.reload();
              }
            }}
            className="w-full py-4 bg-rose-500 text-white rounded-2xl font-black text-sm hover:bg-rose-600 transition-all shadow-xl shadow-rose-500/20"
          >
            {isRtl ? 'حذف جميع البيانات' : 'Delete All Data'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SecuritySettings;
