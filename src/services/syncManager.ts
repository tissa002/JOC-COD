import { db } from './db';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  query, 
  where, 
  onSnapshot, 
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { db as firestore } from '../firebase';
import { toast } from 'sonner';

class SyncManager {
  private isSyncing = false;
  private syncInterval: any = null;

  constructor() {
    window.addEventListener('online', () => this.sync());
    this.startSyncInterval();
  }

  private startSyncInterval() {
    if (this.syncInterval) clearInterval(this.syncInterval);
    this.syncInterval = setInterval(() => this.sync(), 30000); // Sync every 30 seconds
  }

  async sync() {
    if (this.isSyncing || !navigator.onLine) return;
    this.isSyncing = true;

    try {
      const queue = await db.syncQueue.toArray();
      if (queue.length === 0) {
        this.isSyncing = false;
        return;
      }

      console.log(`[SyncManager] Processing ${queue.length} items in queue...`);
      
      const batch = writeBatch(firestore);
      const processedIds: number[] = [];

      for (const item of queue) {
        const collectionName = item.collection === 'users' ? 'staff' : item.collection;
        const docRef = doc(firestore, collectionName, item.data.id || item.data.uid);
        
        if (item.action === 'add' || item.action === 'update') {
          // Sanitize data: remove undefined values which Firestore doesn't support
          let sanitizedData = Object.keys(item.data).reduce((acc: any, key) => {
            if (item.data[key] !== undefined) {
              acc[key] = item.data[key];
            }
            return acc;
          }, {});

          // Check for document size (Firestore limit is 1MB)
          const dataString = JSON.stringify(sanitizedData);
          if (dataString.length > 900000) { // Using 900KB as a safe threshold
            console.warn(`[SyncManager] Document in ${collectionName} is too large (${dataString.length} bytes). Stripping large fields to allow sync.`);
            // Strip common large fields
            if (sanitizedData.imageUrl) sanitizedData.imageUrl = "IMAGE_TOO_LARGE_STRIPPED";
            if (sanitizedData.image) sanitizedData.image = "IMAGE_TOO_LARGE_STRIPPED";
            
            // Re-check size after stripping
            const reducedSize = JSON.stringify(sanitizedData).length;
            if (reducedSize > 900000) {
              console.error(`[SyncManager] Document in ${collectionName} is still too large after stripping (${reducedSize} bytes). Skipping.`);
              processedIds.push(item.id!); // Mark as processed to remove from queue even if skipped
              continue;
            }
          }

          batch.set(docRef, {
            ...sanitizedData,
            updatedAt: serverTimestamp()
          }, { merge: true });
        } else if (item.action === 'delete') {
          batch.delete(docRef);
        }
        
        processedIds.push(item.id!);
      }

      await batch.commit();
      await db.syncQueue.bulkDelete(processedIds);
      
      toast.success(`Synced ${processedIds.length} changes to cloud`);
    } catch (error) {
      console.error('[SyncManager] Sync failed:', error);
      // toast.error('Sync failed. Will retry later.');
    } finally {
      this.isSyncing = false;
    }
  }

  async addToQueue(collection: string, action: 'add' | 'update' | 'delete', data: any) {
    await db.syncQueue.add({
      collection,
      action,
      data,
      timestamp: Date.now()
    });
    
    if (navigator.onLine) {
      this.sync();
    }
  }

  async enqueue(collection: string, action: 'add' | 'update' | 'delete', data: any) {
    return this.addToQueue(collection, action, data);
  }

  // Initial pull from Firestore to IndexedDB
  async initialPull(userId: string) {
    if (!navigator.onLine) return;
    
    const collections = [
      'orders', 
      'products', 
      'customers', 
      'dailyProfits', 
      'debts', 
      'settings', 
      'automations', 
      'staff',
      'invoices',
      'expenses',
      'shippingCompanies'
    ];
    
    for (const colName of collections) {
      try {
        const snapshot = await getDocs(collection(firestore, colName));
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        
        if (colName === 'orders') await db.orders.bulkPut(data as any);
        if (colName === 'products') await db.products.bulkPut(data as any);
        if (colName === 'customers') await db.customers.bulkPut(data as any);
        if (colName === 'dailyProfits') await db.dailyProfits.bulkPut(data as any);
        if (colName === 'debts') await db.debts.bulkPut(data as any);
        if (colName === 'settings') await db.settings.bulkPut(data as any);
        if (colName === 'automations') await db.automations.bulkPut(data as any);
        if (colName === 'staff') await db.staff.bulkPut(data as any);
        if (colName === 'invoices') await db.invoices.bulkPut(data as any);
        if (colName === 'expenses') await db.expenses.bulkPut(data as any);
        if (colName === 'shippingCompanies') await db.shippingCompanies.bulkPut(data as any);
        
      } catch (error) {
        console.error(`[SyncManager] Failed to pull ${colName}:`, error);
      }
    }
  }

  async fullRefresh(userId: string) {
    if (!navigator.onLine) {
      toast.error('Internet connection required for full refresh');
      return;
    }

    try {
      const collections = [
        'orders', 'products', 'customers', 'dailyProfits', 'debts', 
        'settings', 'automations', 
        'staff', 'invoices', 'expenses', 'shippingCompanies'
      ];
      
      for (const col of collections) {
        await (db as any)[col].clear();
      }
      
      await this.initialPull(userId);
      toast.success('Data refreshed successfully from cloud');
    } catch (error) {
      console.error('[SyncManager] Full refresh failed:', error);
      toast.error('Full refresh failed');
    }
  }
}

export const syncManager = new SyncManager();
