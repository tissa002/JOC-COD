import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { auth } from '../firebase';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(error: any, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      providerInfo: auth.currentUser?.providerData.map(p => ({
        providerId: p.providerId,
        displayName: p.displayName,
        email: p.email,
        photoUrl: p.photoURL
      })) || []
    }
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function toDate(date: any): Date {
  if (!date) return new Date();
  if (typeof date.toDate === 'function') return date.toDate();
  if (date instanceof Date) return date;
  if (typeof date === 'string' || typeof date === 'number') return new Date(date);
  return new Date();
}

export function toDateString(date: any): string {
  const d = toDate(date);
  return d.toISOString();
}

export function calculateOrderProfit(order: any, settings: any) {
  const salePrice = order.totalPrice || 0;
  const productCost = order.buyingPrice || 0;
  const shippingCost = order.shippingCost || 0;
  const adSpend = order.adSpend || 0; // If per order
  const packagingCost = order.packagingCost || 0;
  const extraExpenses = order.extraExpenses || 0;
  
  if (order.status === 'Livre' || order.status === 'Livrée') {
    return salePrice - productCost - shippingCost - adSpend - packagingCost - extraExpenses;
  }
  
  if (order.status === 'Retourner' || order.status === 'Retournée' || order.status === 'Refus') {
    // Loss is shipping + ads + packaging + extra
    return -(shippingCost + adSpend + packagingCost + extraExpenses);
  }
  
  return 0;
}
