export interface Brand {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  origin: string;
  specialty: string;
  foundedYear: number;
  featured: boolean;
  productCount: number;
}

export interface ProductBrand {
  id: number;
  slug: string;
  name: string;
  origin: string;
  tagline: string;
}

export interface Product {
  id: number;
  slug: string;
  sku: string;
  name: string;
  category: string;
  priceCents: number;
  compareAtCents: number | null;
  shortDescription: string;
  description: string;
  specs: Record<string, string>;
  highlights: string[];
  imageUrl: string;
  stockCount: number;
  rating: number;
  reviewCount: number;
  badge: string | null;
  featured: boolean;
  brand: ProductBrand;
}

export interface CategorySummary {
  name: string;
  count: number;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  phone: string;
  addressLine: string;
  city: string;
  postalCode: string;
  country: string;
  bio: string;
  authProvider?: string;
  googleLinked?: boolean;
  googleEmail?: string | null;
  telegramLinked?: boolean;
  telegramUsername?: string | null;
  createdAt: string;
  orderCount?: number;
}

export type PaymentType = 'card' | 'wallet_qr' | 'cod';
export type WalletProvider = 'KBZPay' | 'WavePay' | 'PromptPay';

export interface OAuthConfig {
  googleClientId: string | null;
  telegramBotUsername: string | null;
  googleLive: boolean;
  telegramLive: boolean;
}

export interface CartItem {
  productId: number;
  slug: string;
  sku: string;
  name: string;
  category: string;
  brandName: string;
  brandSlug: string;
  priceCents: number;
  imageUrl: string;
  stockCount: number;
  quantity: number;
  lineTotalCents: number;
}

export interface CartSummary {
  totalItems: number;
  subtotalCents: number;
  shippingCents: number;
  freeShippingThresholdCents: number;
  taxCents: number;
  totalCents: number;
}

export interface CartResponse {
  items: CartItem[];
  summary: CartSummary;
}

export interface OrderItem {
  id?: number;
  productId: number;
  productName: string;
  productSku: string;
  productImage: string;
  unitPriceCents: number;
  quantity: number;
}

export interface Order {
  id: number;
  orderNumber: string;
  status: string;
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  paymentMethod?: string;
  paymentStatus?: string;
  paymentRef?: string | null;
  shipping: {
    name: string;
    email: string;
    address: string;
    city: string;
    postal: string;
    country: string;
  };
  createdAt: string;
  items: OrderItem[];
}

export interface AdminStats {
  totalRevenueCents: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
  lowStockCount: number;
}

export interface AdminProduct {
  id: number;
  slug: string;
  sku: string;
  name: string;
  brandId: number;
  brandName: string;
  category: string;
  priceCents: number;
  compareAtCents: number | null;
  shortDescription: string;
  description: string;
  imageUrl: string;
  stockCount: number;
  badge: string | null;
  featured: boolean;
}

export interface AdminOrder {
  id: number;
  orderNumber: string;
  status: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
  paymentMethod: string;
  paymentStatus: string;
  paymentRef: string | null;
  shipping: {
    name: string;
    address: string;
    city: string;
    postal: string;
    country: string;
  };
  createdAt: string;
  items: {
    productName: string;
    productSku: string;
    quantity: number;
    unitPriceCents: number;
  }[];
}

export interface AdminCustomer {
  id: number;
  fullName: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  phone: string;
  city: string;
  country: string;
  authProvider: string;
  googleLinked: boolean;
  googleEmail: string | null;
  telegramLinked: boolean;
  telegramUsername: string | null;
  orderCount: number;
  totalSpentCents: number;
  createdAt: string;
}
