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
  createdAt: string;
  orderCount?: number;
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
