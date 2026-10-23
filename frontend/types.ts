export interface ProductHistory {
  id: string;
  billId: string;
  date: string;
  price: number;
  quantity: number;
  decimals: number;
  merchantName?: string;
}

export interface ProductCategory {
  id: number;
  name: string;
  color: string;
  keywords: CategoryKeyword[];
}

export interface CategoryKeyword {
  id: number;
  categoryId: number;
  keyword: string;
}

export interface Product {
  id: string;
  name: string;
  code: string;
  totalQuantity: number;
  categoryId?: number;
  history: ProductHistory[];
}

export interface BillProduct {
  id?: string;
  productId?: string;
  categoryId?: number;
  name: string;
  code: string;
  price: number;
  quantity: number;
  date?: string;
  decimals?: number;
}

export interface Bill {
  id: string;
  merchantName: string;
  date: string;
  totalAmount: number;
  currency: string;
  category: string;
  description?: string;
  originalImage?: string; // Base64 encoded image data
  products?: BillProduct[];
  productCount?: number;
  decimals?: number;
  mimeType?: string;
}

export interface ChatSession {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatSessionMessage {
  id: number;
  role: 'user' | 'model';
  content: string;
  created_at: string;
}

export interface ChatMessage {
  id: number | string;
  role: 'user' | 'model';
  content: string;
  created_at?: string;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  BILLS = 'BILLS',
  PRODUCTS = 'PRODUCTS',
  CHAT = 'CHAT',
  SETTINGS = 'SETTINGS',
}

export interface SummaryStats {
  total_spent: number;
  total_bills: number;
  total_items: number;
  unique_items: number;
  category_breakdown: Record<string, number>;
}

export interface DashboardData {
  recent_bills: Bill[];
  recent_products: BillProduct[];
}