export interface Product {
  id: string;
  name: string;
  code: string;
  price: number;
  quantity: number;
}

export interface Bill {
  id: string;
  merchantName: string;
  date: string;
  totalAmount: number;
  currency: string;
  category: string;
  description: string;
  originalImage?: string; // Base64 string for thumbnail
  products: Product[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export enum AppView {
  DASHBOARD = 'DASHBOARD',
  BILLS = 'BILLS',
  PRODUCTS = 'PRODUCTS',
  CHAT = 'CHAT',
  SETTINGS = 'SETTINGS',
}