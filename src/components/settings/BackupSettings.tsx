import React from 'react';
import { RefreshCw, Database, Download } from 'lucide-react';

interface BackupSettingsProps {
  onFullRefresh: () => void;
  isRtl: boolean;
}

const BackupSettings: React.FC<BackupSettingsProps> = ({ onFullRefresh, isRtl }) => {
  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
        <div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'النسخ الاحتياطي والمزامنة' : 'Backup & Sync'}</h3>
          <p className="text-slate-500 text-sm font-bold mt-1">{isRtl ? 'إدارة بياناتك وضمان سلامتها' : 'Manage your data and ensure its safety'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-10 bg-gradient-to-br from-primary/5 to-primary/10 rounded-[2.5rem] border border-primary/10 space-y-8">
          <div className="w-16 h-16 rounded-3xl bg-primary text-white flex items-center justify-center shadow-xl shadow-primary/20">
            <RefreshCw className="w-8 h-8" />
          </div>
          <div>
            <h4 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'تحديث البيانات' : 'Refresh Data'}</h4>
            <p className="text-sm font-bold text-slate-500 mt-2 leading-relaxed">{isRtl ? 'قم بتحديث البيانات من السيرفر للتأكد من أنك تعمل على أحدث نسخة.' : 'Refresh data from the server to ensure you are working on the latest version.'}</p>
          </div>
          <button 
            onClick={onFullRefresh}
            className="w-full py-4 bg-primary text-white rounded-2xl font-black text-sm hover:bg-primary-dark transition-all shadow-xl shadow-primary/20 flex items-center justify-center gap-3"
          >
            <RefreshCw className="w-5 h-5" />
            <span>{isRtl ? 'تحديث الآن' : 'Refresh Now'}</span>
          </button>
        </div>

        <div className="p-10 bg-slate-50 dark:bg-slate-800/50 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 space-y-8">
          <div className="w-16 h-16 rounded-3xl bg-white dark:bg-slate-900 text-slate-400 flex items-center justify-center shadow-sm border border-slate-100 dark:border-slate-800">
            <Database className="w-8 h-8" />
          </div>
          <div>
            <h4 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'تصدير البيانات' : 'Export Data'}</h4>
            <p className="text-sm font-bold text-slate-500 mt-2 leading-relaxed">{isRtl ? 'قم بتصدير جميع بياناتك بصيغة JSON للاحتفاظ بنسخة احتياطية يدوية.' : 'Export all your data in JSON format for a manual backup.'}</p>
          </div>
          <button 
            onClick={() => {
              const data = localStorage.getItem('offline_data');
              if (data) {
                const blob = new Blob([data], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `backup-${new Date().toISOString().split('T')[0]}.json`;
                a.click();
              }
            }}
            className="w-full py-4 bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-2xl font-black text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-all flex items-center justify-center gap-3"
          >
            <Download className="w-5 h-5" />
            <span>{isRtl ? 'تصدير JSON' : 'Export JSON'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default BackupSettings;
