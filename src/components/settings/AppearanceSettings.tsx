import React from 'react';
import { 
  Languages, 
  Palette, 
  Sun, 
  Moon, 
  Save 
} from 'lucide-react';
import { cn } from '../../lib/utils';

interface AppearanceSettingsProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onSave: () => void;
  isRtl: boolean;
}

const AppearanceSettings: React.FC<AppearanceSettingsProps> = ({
  formData,
  setFormData,
  onSave,
  isRtl
}) => {
  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
        <div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'تخصيص المظهر' : 'Appearance Customization'}</h3>
          <p className="text-slate-500 text-sm font-bold mt-1">{isRtl ? 'اختر اللغة والوضع المفضل لديك' : 'Choose your preferred language and theme mode'}</p>
        </div>
        <button 
          onClick={onSave}
          className="btn-primary py-3 px-8 text-sm shadow-vibrant"
        >
          <Save className="w-4 h-4" />
          <span>{isRtl ? 'حفظ التغييرات' : 'Save Changes'}</span>
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Languages className="w-4 h-4 text-primary" />
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'اللغة' : 'Language'}</label>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { id: 'ar', label: 'العربية', icon: '🇸🇦' },
              { id: 'en', label: 'English', icon: '🇺🇸' }
            ].map((lang) => (
              <button 
                key={lang.id}
                onClick={() => setFormData((prev: any) => ({ ...prev, language: lang.id }))}
                className={cn(
                  "flex flex-col items-center gap-3 p-8 rounded-[2rem] border-2 transition-all group",
                  formData.language === lang.id 
                    ? "border-primary bg-primary/5 text-primary shadow-lg shadow-primary/10" 
                    : "border-slate-100 dark:border-slate-800 text-slate-500 hover:border-primary/20"
                )}
              >
                <span className="text-3xl group-hover:scale-110 transition-transform">{lang.icon}</span>
                <span className="font-black text-sm">{lang.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الوضع' : 'Theme Mode'}</label>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[
              { id: 'light', label: 'Light', icon: Sun, color: 'text-amber-500' },
              { id: 'dark', label: 'Dark', icon: Moon, color: 'text-indigo-500' }
            ].map((theme) => (
              <button 
                key={theme.id}
                onClick={() => setFormData((prev: any) => ({ ...prev, theme: theme.id }))}
                className={cn(
                  "flex flex-col items-center gap-3 p-8 rounded-[2rem] border-2 transition-all group",
                  formData.theme === theme.id 
                    ? "border-primary bg-primary/5 text-primary shadow-lg shadow-primary/10" 
                    : "border-slate-100 dark:border-slate-800 text-slate-500 hover:border-primary/20"
                )}
              >
                <theme.icon className={cn("w-8 h-8 group-hover:scale-110 transition-transform", theme.color)} />
                <span className="font-black text-sm">{theme.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppearanceSettings;
