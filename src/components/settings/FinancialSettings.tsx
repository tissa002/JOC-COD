import React from 'react';
import { 
  DollarSign, 
  Package, 
  Truck, 
  CheckCircle2, 
  Box, 
  RotateCcw, 
  XCircle, 
  Save,
  Plus,
  Trash2,
  Clock
} from 'lucide-react';

interface FinancialSettingsProps {
  formData: any;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onSave: () => void;
  isRtl: boolean;
}

const FinancialSettings: React.FC<FinancialSettingsProps> = ({
  formData,
  setFormData,
  onSave,
  isRtl
}) => {
  const fields = [
    { id: 'sellingPriceDefault', label: isRtl ? 'سعر البيع الافتراضي' : 'Default Selling Price', icon: DollarSign },
    { id: 'productCostDefault', label: isRtl ? 'تكلفة المنتج الافتراضية' : 'Default Product Cost', icon: Package },
    { id: 'shippingCostDefault', label: isRtl ? 'تكلفة التوصيل الافتراضية' : 'Default Shipping Cost', icon: Truck },
    { id: 'confirmationCostDefault', label: isRtl ? 'تكلفة التأكيد الافتراضية' : 'Default Confirmation Cost', icon: CheckCircle2 },
    { id: 'packagingCostDefault', label: isRtl ? 'تكلفة التغليف الافتراضية' : 'Default Packaging Cost', icon: Box },
    { id: 'returnCostDefault', label: isRtl ? 'رسوم المرتجعة الافتراضية' : 'Default Return Fee', icon: RotateCcw },
    { id: 'refusedCostDefault', label: isRtl ? 'خسارة المرفوضة الافتراضية' : 'Default Refused Loss', icon: XCircle },
  ];

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
        <div>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'الإعدادات المالية' : 'Financial Settings'}</h3>
          <p className="text-slate-500 text-sm font-bold mt-1">{isRtl ? 'ضبط التكاليف الافتراضية والمصاريف الثابتة' : 'Set default costs and fixed monthly expenses'}</p>
        </div>
        <button 
          onClick={onSave}
          className="btn-primary py-3 px-8 text-sm shadow-vibrant"
        >
          <Save className="w-4 h-4" />
          <span>{isRtl ? 'حفظ التغييرات' : 'Save Changes'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {fields.map((field) => (
          <div key={field.id} className="space-y-2 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-transparent hover:border-primary/10 transition-all">
            <div className="flex items-center gap-2 mb-1">
              <field.icon className="w-3.5 h-3.5 text-primary" />
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{field.label}</label>
            </div>
            <input 
              type="number" 
              value={(formData as any)[field.id]}
              onChange={(e) => setFormData((prev: any) => ({ ...prev, [field.id]: parseFloat(e.target.value) }))}
              className="input-field py-3 rounded-xl bg-white dark:bg-slate-900"
            />
          </div>
        ))}
      </div>

      <div className="space-y-6 bg-slate-50 dark:bg-slate-800/50 p-8 rounded-[2.5rem] border border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <h4 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">{isRtl ? 'المصاريف الشهرية الثابتة' : 'Fixed Monthly Expenses'}</h4>
          </div>
          <button 
            onClick={() => setFormData((prev: any) => ({ ...prev, fixedMonthlyCosts: [...(prev.fixedMonthlyCosts || []), { name: '', amount: 0 }] }))}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-900 text-primary rounded-xl font-black text-xs hover:bg-primary hover:text-white transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'إضافة مصروف' : 'Add Expense'}</span>
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(formData.fixedMonthlyCosts || []).map((cost: any, index: number) => (
            <div key={index} className="flex items-center gap-3 p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 group">
              <input 
                type="text" 
                placeholder={isRtl ? 'اسم المصروف' : 'Expense Name'}
                value={cost.name}
                onChange={(e) => {
                  const newCosts = [...formData.fixedMonthlyCosts];
                  newCosts[index].name = e.target.value;
                  setFormData((prev: any) => ({ ...prev, fixedMonthlyCosts: newCosts }));
                }}
                className="flex-1 bg-transparent border-none text-sm font-bold focus:ring-0"
              />
              <div className="flex items-center gap-2">
                <input 
                  type="number" 
                  placeholder="0"
                  value={cost.amount}
                  onChange={(e) => {
                    const newCosts = [...formData.fixedMonthlyCosts];
                    newCosts[index].amount = parseFloat(e.target.value);
                    setFormData((prev: any) => ({ ...prev, fixedMonthlyCosts: newCosts }));
                  }}
                  className="w-20 bg-slate-50 dark:bg-slate-800 border-none text-sm font-black text-right rounded-lg focus:ring-0"
                />
                <button 
                  onClick={() => {
                    const newCosts = formData.fixedMonthlyCosts.filter((_: any, i: number) => i !== index);
                    setFormData((prev: any) => ({ ...prev, fixedMonthlyCosts: newCosts }));
                  }}
                  className="p-2 text-slate-300 hover:text-rose-500 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FinancialSettings;
