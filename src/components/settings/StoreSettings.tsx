import React from 'react';
import { 
  Store, 
  Image as ImageIcon, 
  Mail, 
  Phone, 
  Globe, 
  MapPin, 
  Save,
  Trash2
} from 'lucide-react';

interface StoreSettingsProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onSave: () => void;
  isRtl: boolean;
}

const StoreSettings: React.FC<StoreSettingsProps> = ({
  formData,
  setFormData,
  onSave,
  isRtl
}) => {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
        <div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'معلومات المتجر' : 'Store Information'}</h3>
          <p className="text-slate-500 text-sm font-bold mt-1">{isRtl ? 'تعديل التفاصيل الأساسية لمتجرك' : 'Edit your store basic details'}</p>
        </div>
        <button 
          onClick={onSave}
          className="btn-primary py-3 px-8 text-sm shadow-vibrant"
        >
          <Save className="w-4 h-4" />
          <span>{isRtl ? 'حفظ التغييرات' : 'Save Changes'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Store className="w-4 h-4 text-primary" />
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'اسم المتجر' : 'Store Name'}</label>
          </div>
          <input 
            type="text" 
            value={formData.name}
            onChange={(e) => setFormData((prev: any) => ({ ...prev, name: e.target.value }))}
            className="input-field py-4 rounded-2xl"
          />
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <ImageIcon className="w-4 h-4 text-primary" />
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'شعار المتجر' : 'Store Logo'}</label>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-all group">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <ImageIcon className="w-8 h-8 text-slate-400 group-hover:text-primary mb-2" />
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-bold">
                    {isRtl ? 'انقر لرفع صورة' : 'Click to upload image'}
                  </p>
                </div>
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setFormData((prev: any) => ({ ...prev, logo: reader.result as string }));
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </label>
            </div>
            {formData.logo && (
              <div className="w-32 h-32 rounded-2xl border-2 border-slate-100 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-800 flex items-center justify-center shrink-0 relative group">
                <img src={formData.logo} alt="Preview" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                <button 
                  onClick={() => setFormData((prev: any) => ({ ...prev, logo: '' }))}
                  className="absolute inset-0 bg-rose-500/80 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all"
                >
                  <Trash2 className="w-6 h-6" />
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Mail className="w-4 h-4 text-primary" />
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'البريد الإلكتروني' : 'Email Address'}</label>
          </div>
          <input 
            type="email" 
            value={formData.email}
            onChange={(e) => setFormData((prev: any) => ({ ...prev, email: e.target.value }))}
            className="input-field py-4 rounded-2xl"
          />
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Phone className="w-4 h-4 text-primary" />
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'رقم الهاتف' : 'Phone Number'}</label>
          </div>
          <input 
            type="text" 
            value={formData.phone}
            onChange={(e) => setFormData((prev: any) => ({ ...prev, phone: e.target.value }))}
            className="input-field py-4 rounded-2xl"
          />
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Globe className="w-4 h-4 text-primary" />
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'الموقع الإلكتروني' : 'Website'}</label>
          </div>
          <input 
            type="text" 
            value={formData.website}
            onChange={(e) => setFormData((prev: any) => ({ ...prev, website: e.target.value }))}
            className="input-field py-4 rounded-2xl"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <MapPin className="w-4 h-4 text-primary" />
          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRtl ? 'العنوان' : 'Address'}</label>
        </div>
        <textarea 
          rows={4}
          value={formData.address}
          onChange={(e) => setFormData((prev: any) => ({ ...prev, address: e.target.value }))}
          className="input-field min-h-[120px] py-4 rounded-2xl"
        ></textarea>
      </div>
    </div>
  );
};

export default StoreSettings;
