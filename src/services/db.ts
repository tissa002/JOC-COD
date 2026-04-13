import Dexie, { type Table } from 'dexie';
import { Order, Product, Customer, DailyProfit, Debt, StoreSettings, User, Automation, Expense, ShippingCompany, Invoice, StaffMember } from '../types';

export class AppDatabase extends Dexie {
  orders!: Table<Order>;
  products!: Table<Product>;
  customers!: Table<Customer>;
  dailyProfits!: Table<DailyProfit>;
  debts!: Table<Debt>;
  settings!: Table<StoreSettings>;
  automations!: Table<Automation>;
  expenses!: Table<Expense>;
  shippingCompanies!: Table<ShippingCompany>;
  invoices!: Table<Invoice>;
  staff!: Table<StaffMember>;
  syncQueue!: Table<{
    id?: number;
    collection: string;
    action: 'add' | 'update' | 'delete';
    data: any;
    timestamp: number;
  }>;

  constructor() {
    super('CODManagerDB');
    this.version(1).stores({
      orders: 'id, orderNumber, phone, status, date',
      products: 'id, name, code, active',
      customers: 'id, phone, name',
      dailyProfits: 'id, date',
      debts: 'id, customerName, phone, status',
      settings: 'id',
      automations: 'id, name, trigger',
      expenses: 'id, date, category, type',
      shippingCompanies: 'id, name, active',
      invoices: 'id, invoiceNumber, orderId, customerName',
      staff: 'id, name, email, role',
      syncQueue: '++id, collection, action, timestamp'
    });
  }
}

export const db = new AppDatabase();
