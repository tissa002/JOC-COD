import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Zap, 
  Plus, 
  Search, 
  Play, 
  Pause, 
  Trash2, 
  Settings, 
  MessageSquare, 
  Mail, 
  Bell,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronRight,
  MoreVertical,
  ArrowRight,
  Filter,
  Activity,
  Smartphone,
  Globe,
  Database,
  ChevronDown,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useOffline } from '../hooks/useOffline';
import { cn } from '../lib/utils';
import { Automation, AutomationTrigger, AutomationActionType, AutomationCondition } from '../types';
import { toast } from 'sonner';

const Automations: React.FC = () => {
  const { automations, settings, addAutomation, updateAutomation, deleteAutomation } = useOffline();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAutomation, setEditingAutomation] = useState<Automation | null>(null);
  
  const storeSettings = settings[0];
  const isRtl = storeSettings?.language === 'ar';

  const [formData, setFormData] = useState<Partial<Automation>>({
    name: '',
    description: '',
    trigger: 'order_created',
    conditions: [],
    actions: [],
    priority: 'medium',
    active: true
  });

  useEffect(() => {
    if (editingAutomation) {
      setFormData(editingAutomation);
    } else {
      setFormData({
        name: '',
        description: '',
        trigger: 'order_created',
        conditions: [],
        actions: [],
        priority: 'medium',
        active: true
      });
    }
  }, [editingAutomation, isModalOpen]);

  const triggers: { id: AutomationTrigger; label: string; labelAr: string; icon: any }[] = useMemo(() => [
    { id: 'order_created', label: 'Order Created', labelAr: 'عند إنشاء طلب جديد', icon: Plus },
    { id: 'order_status_changed', label: 'Order Status Changed', labelAr: 'عند تغير حالة الطلب', icon: Activity },
    { id: 'low_stock', label: 'Low Stock', labelAr: 'عند انخفاض المخزون', icon: AlertCircle },
    { id: 'message_received', label: 'WhatsApp Message Received', labelAr: 'عند استلام رسالة واتساب', icon: MessageSquare },
  ], []);

  const actionTypes: { id: AutomationActionType; label: string; labelAr: string; icon: any }[] = useMemo(() => [
    { id: 'send_whatsapp', label: 'Send WhatsApp Message', labelAr: 'إرسال رسالة واتساب', icon: MessageSquare },
    { id: 'update_order', label: 'Update Order Status', labelAr: 'تحديث حالة الطلب', icon: CheckCircle2 },
    { id: 'add_to_sheets', label: 'Add to Google Sheets', labelAr: 'إضافة إلى Google Sheets', icon: Globe },
    { id: 'send_webhook', label: 'Send Webhook', labelAr: 'إرسال Webhook', icon: Database },
  ], []);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.trigger) {
      toast.error(isRtl ? 'يرجى إكمال البيانات الأساسية' : 'Please complete basic info');
      return;
    }

    try {
      if (editingAutomation) {
        await updateAutomation(editingAutomation.id, formData);
        toast.success(isRtl ? 'تم تحديث الأتمتة' : 'Automation updated');
      } else {
        await addAutomation({
          ...formData,
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        toast.success(isRtl ? 'تم إنشاء الأتمتة' : 'Automation created');
      }
      setIsModalOpen(false);
      setEditingAutomation(null);
    } catch (error) {
      console.error('Error saving automation:', error);
      toast.error(isRtl ? 'فشل الحفظ' : 'Failed to save');
    }
  }, [formData, editingAutomation, updateAutomation, addAutomation, isRtl]);

  const addCondition = useCallback(() => {
    const newCondition: AutomationCondition = { field: 'status', operator: 'equals', value: '' };
    setFormData(prev => ({
      ...prev,
      conditions: [...(prev.conditions || []), newCondition]
    }));
  }, []);

  const removeCondition = useCallback((index: number) => {
    setFormData(prev => ({
      ...prev,
      conditions: prev.conditions?.filter((_, i) => i !== index)
    }));
  }, []);

  const addAction = useCallback(() => {
    setFormData(prev => ({
      ...prev,
      actions: [...(prev.actions || []), { type: 'send_whatsapp', params: { message: '' } }]
    }));
  }, []);

  const removeAction = useCallback((index: number) => {
    setFormData(prev => ({
      ...prev,
      actions: prev.actions?.filter((_, i) => i !== index)
    }));
  }, []);

  const filteredAutomations = useMemo(() => automations.filter(auto => 
    auto.name.toLowerCase().includes(searchTerm.toLowerCase())
  ), [automations, searchTerm]);

  return (
    <div className={cn("space-y-8 pb-12", isRtl ? 'rtl' : 'ltr')}>
      {/* Header Section */}
      <div className={cn("flex flex-col lg:flex-row lg:items-center justify-between gap-6", isRtl ? "lg:flex-row-reverse" : "")}>
        <div className={cn("flex items-center gap-5", isRtl ? "flex-row-reverse" : "")}>
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-yellow-400 to-amber-600 p-1 shadow-vibrant">
            <div className="w-full h-full rounded-[1.4rem] bg-white dark:bg-slate-900 flex items-center justify-center">
              <Zap className="w-8 h-8 text-amber-500" />
            </div>
          </div>
          <div className={isRtl ? "text-right" : ""}>
            <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tighter">
              {isRtl ? 'الأتمتة والمهام' : 'Automations'}
            </h1>
            <p className="text-slate-500 dark:text-slate-400 font-bold mt-1 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              {isRtl ? 'وفر وقتك وأتمت عمليات متجرك' : 'Save time and automate your store operations'}
            </p>
          </div>
        </div>
        <button 
          onClick={() => { setEditingAutomation(null); setIsModalOpen(true); }}
          className="btn-primary py-4 px-8 text-sm shadow-vibrant bg-amber-500 hover:bg-amber-600"
        >
          <Plus className="w-5 h-5" />
          <span>{isRtl ? 'أتمتة جديدة' : 'New Automation'}</span>
        </button>
      </div>

      {/* Automations List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredAutomations.map((auto) => (
          <motion.div 
            key={auto.id}
            layout
            className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-lg transition-all"
          >
            <div className={cn("flex items-center gap-6", isRtl ? "flex-row-reverse" : "")}>
              <div className={cn(
                "w-14 h-14 rounded-2xl flex items-center justify-center shadow-sm",
                auto.active ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-400"
              )}>
                <Zap className="w-7 h-7" />
              </div>
              <div className={isRtl ? "text-right" : ""}>
                <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{auto.name}</h3>
                <div className={cn("flex items-center gap-3 mt-1", isRtl ? "flex-row-reverse" : "")}>
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <Activity className="w-3 h-3" />
                    {isRtl ? triggers.find(t => t.id === auto.trigger)?.labelAr : triggers.find(t => t.id === auto.trigger)?.label}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                  <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />
                    {auto.actions.length} {isRtl ? 'إجراءات' : 'Actions'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={() => updateAutomation(auto.id, { active: !auto.active })}
                className={cn(
                  "px-4 py-2 rounded-xl font-black text-xs transition-all",
                  auto.active ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"
                )}
              >
                {auto.active ? (isRtl ? 'نشط' : 'Active') : (isRtl ? 'متوقف' : 'Paused')}
              </button>
              <button 
                onClick={() => { setEditingAutomation(auto); setIsModalOpen(true); }}
                className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-primary transition-all"
              >
                <Settings className="w-5 h-5" />
              </button>
              <button 
                onClick={() => {
                  if (window.confirm(isRtl ? 'هل أنت متأكد من حذف هذه الأتمتة؟' : 'Are you sure you want to delete this automation?')) {
                    deleteAutomation(auto.id);
                  }
                }}
                className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-rose-500 transition-all"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-[2.5rem] shadow-2xl border border-slate-200 dark:border-slate-800"
            >
              <div className={cn("p-8 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                  {editingAutomation ? (isRtl ? 'تعديل الأتمتة' : 'Edit Automation') : (isRtl ? 'أتمتة جديدة' : 'New Automation')}
                </h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
                  <X className="w-6 h-6 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-8 space-y-8">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className={cn("text-xs font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'اسم الأتمتة' : 'Automation Name'}
                    </label>
                    <input 
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className={cn("input-field", isRtl ? "text-right" : "")}
                      placeholder={isRtl ? 'مثال: رسالة تأكيد الطلب' : 'e.g. Order Confirmation Message'}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className={cn("text-xs font-black text-slate-400 uppercase tracking-widest block", isRtl ? "text-right" : "")}>
                      {isRtl ? 'المشغل (Trigger)' : 'Trigger'}
                    </label>
                    <select 
                      value={formData.trigger}
                      onChange={(e) => setFormData(prev => ({ ...prev, trigger: e.target.value as AutomationTrigger }))}
                      className={cn("input-field", isRtl ? "text-right" : "")}
                    >
                      {triggers.map(t => (
                        <option key={t.id} value={t.id}>{isRtl ? t.labelAr : t.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Conditions */}
                <div className="space-y-4">
                  <div className={cn("flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <Filter className="w-4 h-4 text-primary" />
                      {isRtl ? 'الشروط (اختياري)' : 'Conditions (Optional)'}
                    </h3>
                    <button 
                      type="button"
                      onClick={addCondition}
                      className="text-xs font-black text-primary hover:underline"
                    >
                      {isRtl ? '+ إضافة شرط' : '+ Add Condition'}
                    </button>
                  </div>
                  <div className="space-y-3">
                    {formData.conditions?.map((condition, index) => (
                      <div key={index} className={cn("flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                        <select 
                          value={condition.field}
                          onChange={(e) => {
                            const newConditions = [...(formData.conditions || [])];
                            newConditions[index].field = e.target.value;
                            setFormData(prev => ({ ...prev, conditions: newConditions }));
                          }}
                          className="bg-transparent border-none text-xs font-bold focus:ring-0"
                        >
                          <option value="status">{isRtl ? 'الحالة' : 'Status'}</option>
                          <option value="totalPrice">{isRtl ? 'السعر الإجمالي' : 'Total Price'}</option>
                          <option value="city">{isRtl ? 'المدينة' : 'City'}</option>
                        </select>
                        <select 
                          value={condition.operator}
                          onChange={(e) => {
                            const newConditions = [...(formData.conditions || [])];
                            newConditions[index].operator = e.target.value as any;
                            setFormData(prev => ({ ...prev, conditions: newConditions }));
                          }}
                          className="bg-transparent border-none text-xs font-bold focus:ring-0"
                        >
                          <option value="equals">{isRtl ? 'يساوي' : 'Equals'}</option>
                          <option value="contains">{isRtl ? 'يحتوي على' : 'Contains'}</option>
                          <option value="changed_to">{isRtl ? 'تغير إلى' : 'Changed to'}</option>
                        </select>
                        <input 
                          type="text"
                          value={condition.value}
                          onChange={(e) => {
                            const newConditions = [...(formData.conditions || [])];
                            newConditions[index].value = e.target.value;
                            setFormData(prev => ({ ...prev, conditions: newConditions }));
                          }}
                          className="flex-1 bg-white dark:bg-slate-900 border-none rounded-xl py-2 px-4 text-xs font-bold focus:ring-2 focus:ring-primary"
                          placeholder={isRtl ? 'القيمة...' : 'Value...'}
                        />
                        <button 
                          type="button"
                          onClick={() => removeCondition(index)}
                          className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                <div className="space-y-4">
                  <div className={cn("flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <Zap className="w-4 h-4 text-primary" />
                      {isRtl ? 'الإجراءات' : 'Actions'}
                    </h3>
                    <button 
                      type="button"
                      onClick={addAction}
                      className="text-xs font-black text-primary hover:underline"
                    >
                      {isRtl ? '+ إضافة إجراء' : '+ Add Action'}
                    </button>
                  </div>
                  <div className="space-y-4">
                    {formData.actions?.map((action, index) => (
                      <div key={index} className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-3xl border border-slate-100 dark:border-slate-800 space-y-4">
                        <div className={cn("flex items-center justify-between", isRtl ? "flex-row-reverse" : "")}>
                          <div className={cn("flex items-center gap-3", isRtl ? "flex-row-reverse" : "")}>
                            <select 
                              value={action.type}
                              onChange={(e) => {
                                const newActions = [...(formData.actions || [])];
                                newActions[index].type = e.target.value as AutomationActionType;
                                setFormData(prev => ({ ...prev, actions: newActions }));
                              }}
                              className="bg-white dark:bg-slate-900 border-none rounded-xl py-2 px-4 text-xs font-black focus:ring-2 focus:ring-primary"
                            >
                              {actionTypes.map(at => (
                                <option key={at.id} value={at.id}>{isRtl ? at.labelAr : at.label}</option>
                              ))}
                            </select>
                          </div>
                          <button 
                            type="button"
                            onClick={() => removeAction(index)}
                            className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {action.type === 'send_whatsapp' && (
                          <div className="space-y-3">
                            <textarea 
                              value={action.params.message}
                              onChange={(e) => {
                                const newActions = [...(formData.actions || [])];
                                newActions[index].params.message = e.target.value;
                                setFormData(prev => ({ ...prev, actions: newActions }));
                              }}
                              className={cn("w-full bg-white dark:bg-slate-900 border-none rounded-2xl py-3 px-4 text-xs font-bold focus:ring-2 focus:ring-primary h-24", isRtl ? "text-right" : "")}
                              placeholder={isRtl ? 'محتوى الرسالة... يمكنك استخدام {customerName}, {orderNumber}, {totalPrice}' : 'Message content... you can use {customerName}, {orderNumber}, {totalPrice}'}
                            />
                          </div>
                        )}

                        {action.type === 'update_order' && (
                          <div className="space-y-3">
                            <select 
                              value={action.params.status}
                              onChange={(e) => {
                                const newActions = [...(formData.actions || [])];
                                newActions[index].params.status = e.target.value;
                                setFormData(prev => ({ ...prev, actions: newActions }));
                              }}
                              className={cn("w-full bg-white dark:bg-slate-900 border-none rounded-2xl py-3 px-4 text-xs font-bold focus:ring-2 focus:ring-primary", isRtl ? "text-right" : "")}
                            >
                              <option value="">{isRtl ? 'اختر الحالة...' : 'Select status...'}</option>
                              {storeSettings?.orderStatuses?.map(s => (
                                <option key={s.id} value={s.id}>{isRtl ? s.labelAr : s.label}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className={cn("flex justify-end gap-4 pt-8 border-t border-slate-100 dark:border-slate-800", isRtl ? "flex-row-reverse" : "")}>
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-8 py-4 text-sm font-black text-slate-500 hover:text-slate-700 transition-all"
                  >
                    {isRtl ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button 
                    type="submit"
                    className="px-12 py-4 bg-amber-500 text-white rounded-2xl font-black hover:bg-amber-600 transition-all shadow-xl shadow-amber-500/20"
                  >
                    {editingAutomation ? (isRtl ? 'حفظ التعديلات' : 'Save Changes') : (isRtl ? 'إنشاء الأتمتة' : 'Create Automation')}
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

export default Automations;
