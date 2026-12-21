import type {
  Brand,
  CartResponse,
  CategorySummary,
  Order,
  Product,
  User,
} from '../types';

export const FREE_SHIPPING_THRESHOLD_CENTS = 25000;
export const STANDARD_SHIPPING_CENTS = 1500;
export const TAX_RATE = 0.08;

export function formatPrice(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatPriceExact(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export const api = {
  getBrands: () => request<{ brands: Brand[] }>('/api/brands'),

  getProducts: (params: {
    q?: string;
    category?: string;
    brand?: string;
    sort?: string;
    featured?: boolean;
  } = {}) => {
    const query = new URLSearchParams();
    if (params.q) query.set('q', params.q);
    if (params.category && params.category !== 'All') query.set('category', params.category);
    if (params.brand && params.brand !== 'all') query.set('brand', params.brand);
    if (params.sort) query.set('sort', params.sort);
    if (params.featured) query.set('featured', 'true');
    const qs = query.toString();
    return request<{
      products: Product[];
      total: number;
      categories: CategorySummary[];
    }>(`/api/products${qs ? `?${qs}` : ''}`);
  },

  getProductBySlug: (slug: string) =>
    request<{ product: Product; related: Product[] }>(`/api/products/${encodeURIComponent(slug)}`),

  getMe: () => request<{ user: User | null }>('/api/auth/me'),

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    guestCart?: { productId: number; quantity: number }[];
  }) =>
    request<{ user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: {
    email: string;
    password: string;
    guestCart?: { productId: number; quantity: number }[];
  }) =>
    request<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () =>
    request<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
    }),

  updateProfile: (fullName: string) =>
    request<{ user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ fullName }),
    }),

  getCart: () => request<CartResponse>('/api/cart'),

  addToCart: (productId: number, quantity: number) =>
    request<CartResponse>('/api/cart', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    }),

  updateCartItem: (productId: number, quantity: number) =>
    request<CartResponse>(`/api/cart/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),

  removeCartItem: (productId: number) =>
    request<CartResponse>(`/api/cart/${productId}`, {
      method: 'DELETE',
    }),

  clearCart: () =>
    request<CartResponse>('/api/cart', {
      method: 'DELETE',
    }),

  getOrders: () => request<{ orders: Order[] }>('/api/orders'),

  createOrder: (payload: {
    shippingName: string;
    shippingEmail: string;
    shippingAddress: string;
    shippingCity: string;
    shippingPostal: string;
    shippingCountry: string;
  }) =>
    request<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

const GUEST_CART_KEY = 'knox_guest_cart_v1';

export interface GuestCartEntry {
  productId: number;
  quantity: number;
}

export function readGuestCart(): GuestCartEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          Number.isInteger(Number(item.productId)) &&
          Number.isInteger(Number(item.quantity)) &&
          Number(item.quantity) > 0
      )
      .map((item) => ({
        productId: Number(item.productId),
        quantity: Number(item.quantity),
      }));
  } catch {
    return [];
  }
}

export function writeGuestCart(entries: GuestCartEntry[]): void {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage quota failures
  }
}

export function clearGuestCart(): void {
  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch {
    // ignore
  }
}

export function buildGuestCartResponse(
  entries: GuestCartEntry[],
  allProducts: Product[]
): CartResponse {
  const byId = new Map(allProducts.map((p) => [p.id, p]));
  const items = entries
    .map((entry) => {
      const product = byId.get(entry.productId);
      if (!product) return null;
      const qty = Math.min(product.stockCount, Math.max(1, entry.quantity));
      return {
        productId: product.id,
        slug: product.slug,
        sku: product.sku,
        name: product.name,
        category: product.category,
        brandName: product.brand.name,
        brandSlug: product.brand.slug,
        priceCents: product.priceCents,
        imageUrl: product.imageUrl,
        stockCount: product.stockCount,
        quantity: qty,
        lineTotalCents: product.priceCents * qty,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const subtotalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const shippingCents =
    subtotalCents === 0 || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : STANDARD_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + shippingCents + taxCents;

  return {
    items,
    summary: {
      totalItems,
      subtotalCents,
      shippingCents,
      freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
      taxCents,
      totalCents,
    },
  };
}
