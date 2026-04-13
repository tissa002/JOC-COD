export type OrderStatus = string;

export interface ProductVariant {
  id: string;
  name: string;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  code?: string;
  image?: string;
  imageUrl?: string;
  wholesalePrice: number;
  sellingPrice: number;
  cost?: number;
  packagingCost: number;
  stock: number;
  lowStockThreshold: number;
  lowStockAlert?: boolean;
  active: boolean;
  notes?: string;
  variants?: ProductVariant[];
  category?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  variantId?: string | null;
  variantName?: string | null;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  date: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  items: OrderItem[];
  totalQuantity: number;
  totalPrice: number;
  buyingPrice: number;
  status: OrderStatus;
  paymentStatus: 'unpaid' | 'paid' | 'partially_paid';
  deliveryType: 'company' | 'courier';
  provider: string;
  shippingCost: number;
  packagingCost?: number;
  confirmationCost?: number;
  adSpend?: number;
  extraExpenses?: number;
  trackingNumber?: string;
  trackingStatus?: string;
  shippingCompanyId?: string;
  isDuplicate?: boolean;
  source?: string;
  notes?: string;
  internalNotes?: string;
  priority?: 'low' | 'medium' | 'high';
  confirmedBy?: string;
  upsellAmount?: number;
  commission?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DailyProfit {
  id: string;
  date: string;
  totalSent: number;
  deliveredCount: number;
  returnedCount: number;
  refusedCount: number;
  sellPrice: number;
  buyPrice: number;
  packagingCost: number;
  confirmationCost: number;
  shippingCost: number;
  returnCost: number;
  refusedCost: number;
  adSpend: number;
  extraExpenses: number;
  extraIncome: number;
  netProfit: number;
  totalOrders?: number;
}

export interface OrderStatusConfig {
  id: string;
  label: string;
  labelAr: string;
  color: string;
  icon?: string;
}

export interface StoreSettings {
  id: string;
  name: string;
  logo?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  sellingPriceDefault: number;
  productCostDefault: number;
  shippingCostDefault: number;
  confirmationCostDefault: number;
  packagingCostDefault: number;
  returnCostDefault: number;
  refusedCostDefault: number;
  fixedMonthlyCosts: { name: string; amount: number }[];
  language: 'ar' | 'en';
  theme: 'light' | 'dark';
  orderStatuses?: OrderStatusConfig[];
  notifications?: {
    lowStock: boolean;
    newMessage: boolean;
    newOrder: boolean;
    newOrderSound: boolean;
  };
  shippingCompanies?: { id: string; name: string; contact?: string }[];
  googleSheetsConfig?: {
    apiKey?: string;
    spreadsheetId: string;
    range: string;
    active: boolean;
  };
  webhookConfig?: {
    url: string;
    secret?: string;
    active: boolean;
  };
  chatbotConfig?: {
    accessToken: string;
    phoneNumberId: string;
    businessAccountId: string;
    verifyToken: string;
    active: boolean;
    welcomeMessage?: string;
  };
  licenseKey?: string;
  purchaseCode?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  city: string;
  address: string;
  totalOrders: number;
  totalSpent: number;
  deliveredCount?: number;
  returnedCount?: number;
  reliabilityScore?: number;
  lastOrderDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  interestedProduct?: string | null;
  interestedProductName?: string | null;
  interestedVariant?: string | null;
  interestedVariantName?: string | null;
  quantity?: number;
  price?: number;
}

export interface Debt {
  id: string;
  customerName: string;
  phone: string;
  amount: number;
  paidAmount: number;
  type: 'to_me' | 'i_owe';
  status: 'Pending' | 'Partial' | 'Paid';
  dueDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingMethod {
  id: string;
  name: string;
  type: 'company' | 'courier';
  baseCost: number;
  active: boolean;
}

export interface User {
  uid: string;
  email: string;
  role: 'admin' | 'staff';
  displayName?: string;
}

export type AutomationTrigger = 
  | 'order_created' 
  | 'order_updated' 
  | 'order_deleted'
  | 'order_status_changed'
  | 'customer_created'
  | 'customer_updated'
  | 'customer_deleted'
  | 'low_stock'
  | 'message_received'
  | 'activity_created'
  | 'activity_updated'
  | 'activity_deleted';

export type AutomationActionType = 'update_order' | 'add_to_sheets' | 'send_whatsapp' | 'send_webhook';

export interface AutomationAction {
  type: AutomationActionType;
  params: {
    status?: string;
    message?: string;
    messageType?: 'text' | 'template' | 'image' | 'interactive' | 'video' | 'audio';
    templateId?: string;
    templateName?: string;
    imageUrl?: string;
    videoUrl?: string;
    audioUrl?: string;
    headerText?: string;
    footerText?: string;
    buttons?: { id: string; title: string }[];
    [key: string]: any;
  };
}

export interface AutomationCondition {
  field: string;
  operator: 'equals' | 'contains' | 'changed_to';
  value: any;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  amount: number;
  description: string;
  type: 'expense' | 'income';
  paymentMethod?: string;
  createdAt: string;
}

export interface ShippingCompany {
  id: string;
  name: string;
  type: 'company' | 'courier';
  baseCost: number;
  active: boolean;
  phone?: string;
  email?: string;
  website?: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  orderId?: string;
  orderNumber?: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  customerCity?: string;
  date: string;
  dueDate?: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'paid' | 'unpaid' | 'cancelled' | 'draft';
  type: 'invoice' | 'quote';
  priority?: 'low' | 'medium' | 'high';
  notes?: string;
  logo?: string;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  name: string;
  role: 'admin' | 'manager' | 'staff' | 'delivery';
  email: string;
  password?: string;
  phone: string;
  active: boolean;
  commissionRate: number;
  bonusThreshold: number;
  bonusAmount: number;
  permissions: {
    dashboard: boolean;
    orders: boolean;
    products: boolean;
    customers: boolean;
    reports: boolean;
    expenses: boolean;
    settings: boolean;
    shipping: boolean;
    staff: boolean;
    chatbot: boolean;
    profit: boolean;
    debts: boolean;
  };
  createdAt: string;
}

export interface Chat {
  id: string;
  customerName: string;
  customerPhone: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  orderId?: string;
  status: 'active' | 'archived';
}

export interface ChatMessage {
  id: string;
  chatId: string;
  text: string;
  sender: 'bot' | 'customer' | 'staff';
  direction: 'inbound' | 'outbound';
  senderId?: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'read';
  type: 'text' | 'image' | 'template';
  mediaUrl?: string;
}

export interface ChatbotRule {
  id: string;
  trigger: string;
  response: string;
  active: boolean;
  matchType: 'exact' | 'contains' | 'regex';
}

export interface ChatbotTemplate {
  id: string;
  name: string;
  content: string;
  language: string;
  category: string;
  components: any[];
  status: 'pending' | 'approved' | 'rejected';
}

export interface Automation {
  id: string;
  name: string;
  description?: string;
  trigger: AutomationTrigger;
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  priority?: 'low' | 'medium' | 'high';
  active: boolean;
  createdAt: any;
  updatedAt: any;
}
