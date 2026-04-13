import { useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  onSnapshot, 
  orderBy, 
  limit, 
  serverTimestamp, 
  addDoc, 
  doc, 
  getDoc, 
  updateDoc,
  collectionGroup,
  setDoc
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Automation, AutomationTrigger, StoreSettings, AutomationAction } from '../types';
import { toast } from 'sonner';
import { OperationType, handleFirestoreError } from './utils';
import { sendWhatsAppMessage } from './whatsapp';

export function useAutomations(settings: StoreSettings | null, language: 'ar' | 'en') {
  const retry = async (fn: () => Promise<any>, retries = 3, delay = 2000) => {
    for (let i = 0; i < retries; i++) {
      try {
        return await fn();
      } catch (error) {
        if (i === retries - 1) throw error;
        await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
      }
    }
  };

  const processAutomations = async (trigger: AutomationTrigger, data: any, oldData?: any) => {
    if (!auth.currentUser || !settings) return;

    try {
      const q = query(collection(db, 'automations'), where('trigger', '==', trigger), where('active', '==', true));
      const snapshot = await getDocs(q);
      const automations = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Automation));

      for (const automation of automations) {
        let conditionsMet = true;
        
        if (automation.conditions && automation.conditions.length > 0) {
          for (const condition of automation.conditions) {
            const fieldValue = data[condition.field];
            const oldFieldValue = oldData ? oldData[condition.field] : undefined;

            if (condition.operator === 'equals') {
              if (fieldValue !== condition.value) conditionsMet = false;
            } else if (condition.operator === 'contains') {
              const val = fieldValue?.toString().toLowerCase() || '';
              const search = condition.value?.toString().toLowerCase() || '';
              if (!val.includes(search) || !val) conditionsMet = false;
            } else if (condition.operator === 'changed_to') {
              if (fieldValue !== condition.value) {
                conditionsMet = false;
              } else if (oldData && oldFieldValue === condition.value) {
                conditionsMet = false;
              }
            }
            
            if (!conditionsMet) break;
          }
        }

        if (conditionsMet) {
          for (const action of automation.actions) {
            try {
              if (action.type === 'update_order' && data.id) {
                if (data.status === action.params.status) {
                  continue;
                }

                await retry(() => updateDoc(doc(db, 'orders', data.id), {
                  status: action.params.status,
                  updatedAt: serverTimestamp()
                }));
              } else if (action.type === 'send_whatsapp' && settings?.chatbotConfig?.active) {
                const phone = data.phone || data.customerPhone;
                if (!phone) continue;

                let message = action.params.message || '';
                // Replace placeholders
                message = message
                  .replace(/{customerName}/g, data.customerName || '')
                  .replace(/{orderNumber}/g, data.orderNumber || '')
                  .replace(/{totalPrice}/g, data.totalPrice?.toString() || '')
                  .replace(/{status}/g, data.status || '');

                if (message) {
                  await sendWhatsAppMessage(phone, message, settings.chatbotConfig);
                  console.log(`WhatsApp sent via automation: ${automation.name}`);
                }
              }
            } catch (error: any) {
              console.error(`Action failed in automation "${automation.name}":`, error);
              
              toast.error(
                language === 'ar' 
                  ? `فشلت الأتمتة "${automation.name}": ${error.message || 'خطأ غير معروف'}`
                  : `Automation "${automation.name}" failed: ${error.message || 'Unknown error'}`,
                { duration: 5000 }
              );
            }
          }
        }
      }
    } catch (error) {
      console.error('Error processing automations:', error);
    }
  };

  useEffect(() => {
    if (!auth.currentUser || !settings) return;
    
    const qOrders = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(10));
    const unsubscribeOrders = onSnapshot(qOrders, async (snapshot) => {
      for (const change of snapshot.docChanges()) {
        const order = { id: change.doc.id, ...change.doc.data() } as any;
        const now = new Date();
        const orderTime = order.createdAt?.toDate?.() || new Date(order.createdAt);
        
        if (change.type === 'added') {
          if (now.getTime() - orderTime.getTime() < 60000) {
            await processAutomations('order_created', order);
          }
        } else if (change.type === 'modified') {
          await processAutomations('order_updated', order);
        } else if (change.type === 'removed') {
          await processAutomations('order_deleted', order);
        }
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'orders'));

    const qCustomers = query(collection(db, 'customers'), orderBy('createdAt', 'desc'), limit(5));
    const unsubscribeCustomers = onSnapshot(qCustomers, async (snapshot) => {
      for (const change of snapshot.docChanges()) {
        const customer = { id: change.doc.id, ...change.doc.data() } as any;
        const now = new Date();
        const customerTime = customer.createdAt?.toDate?.() || new Date(customer.createdAt);
        
        if (change.type === 'added') {
          if (now.getTime() - customerTime.getTime() < 60000) {
            await processAutomations('customer_created', customer);
          }
        } else if (change.type === 'modified') {
          await processAutomations('customer_updated', customer);
        } else if (change.type === 'removed') {
          await processAutomations('customer_deleted', customer);
        }
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'customers'));

    const qActivities = query(collection(db, 'dailyProfits'), orderBy('date', 'desc'), limit(5));
    const unsubscribeActivities = onSnapshot(qActivities, async (snapshot) => {
      for (const change of snapshot.docChanges()) {
        const activity = { id: change.doc.id, ...change.doc.data() } as any;
        if (change.type === 'added') {
          await processAutomations('activity_created', activity);
        } else if (change.type === 'modified') {
          await processAutomations('activity_updated', activity);
        } else if (change.type === 'removed') {
          await processAutomations('activity_deleted', activity);
        }
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'dailyProfits'));

    return () => {
      unsubscribeOrders();
      unsubscribeCustomers();
      unsubscribeActivities();
    };
  }, [auth.currentUser, settings]);
}
