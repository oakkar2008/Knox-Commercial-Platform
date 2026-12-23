import type {
  AdminCustomer,
  AdminOrder,
  AdminProduct,
  AdminStats,
  Brand,
  CartItem,
  CartResponse,
  CategorySummary,
  OAuthConfig,
  Order,
  PaymentType,
  Product,
  User,
} from '../types';

export const FREE_SHIPPING_THRESHOLD_CENTS = 25000;
export const STANDARD_SHIPPING_CENTS = 1500;
export const TAX_RATE = 0.08;

const GUEST_CART_KEY = 'knox_cart_v1';

export interface GuestCartItem {
  productId: number;
  quantity: number;
}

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

async function fetchJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface ProfileUpdatePayload {
  fullName: string;
  avatarUrl?: string | null;
  phone?: string;
  addressLine?: string;
  city?: string;
  postalCode?: string;
  country?: string;
  bio?: string;
}

export const api = {
  getBrands: () => fetchJson<{ brands: Brand[] }>('/api/brands'),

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
    return fetchJson<{
      products: Product[];
      total: number;
      categories: CategorySummary[];
    }>(`/api/products${qs ? `?${qs}` : ''}`);
  },

  getMe: () => fetchJson<{ user: User | null }>('/api/auth/me'),

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    rememberMe?: boolean;
    guestCart?: GuestCartItem[];
  }) =>
    fetchJson<{ user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: {
    email: string;
    password: string;
    rememberMe?: boolean;
    guestCart?: GuestCartItem[];
  }) =>
    fetchJson<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => fetchJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  getOAuthConfig: () => fetchJson<OAuthConfig>('/api/auth/oauth/config'),

  oauthGoogle: (payload: {
    credential?: string;
    email?: string;
    fullName?: string;
    rememberMe?: boolean;
    guestCart?: GuestCartItem[];
  }) =>
    fetchJson<{ user: User; isNewAccount: boolean }>('/api/auth/oauth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  oauthTelegram: (payload: {
    widgetData?: Record<string, unknown>;
    telegramUsername?: string;
    fullName?: string;
    rememberMe?: boolean;
    guestCart?: GuestCartItem[];
  }) =>
    fetchJson<{ user: User; isNewAccount: boolean }>('/api/auth/oauth/telegram', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  linkSocialAccount: (
    payload:
      | { provider: 'google'; email?: string; credential?: string }
      | { provider: 'telegram'; telegramUsername?: string; widgetData?: Record<string, unknown> }
  ) =>
    fetchJson<{ user: User }>('/api/auth/oauth/link', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  unlinkSocialAccount: (provider: 'google' | 'telegram') =>
    fetchJson<{ user: User }>(`/api/auth/oauth/link/${provider}`, {
      method: 'DELETE',
    }),

  updateProfile: (payload: ProfileUpdatePayload) =>
    fetchJson<{ user: User }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    fetchJson<{ ok: boolean }>('/api/auth/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  getCart: () => fetchJson<CartResponse>('/api/cart'),

  addToCart: (productId: number, quantity: number) =>
    fetchJson<CartResponse>('/api/cart', {
      method: 'POST',
      body: JSON.stringify({ productId, quantity }),
    }),

  updateCartItem: (productId: number, quantity: number) =>
    fetchJson<CartResponse>(`/api/cart/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    }),

  removeCartItem: (productId: number) =>
    fetchJson<CartResponse>(`/api/cart/${productId}`, { method: 'DELETE' }),

  clearCart: () => fetchJson<CartResponse>('/api/cart', { method: 'DELETE' }),

  getOrders: () => fetchJson<{ orders: Order[] }>('/api/orders'),

  createOrder: (payload: {
    shippingName: string;
    shippingEmail: string;
    shippingAddress: string;
    shippingCity: string;
    shippingPostal: string;
    shippingCountry: string;
    paymentType: PaymentType;
    cardHolder?: string;
    cardNumber?: string;
    cardExpiry?: string;
    cardCvc?: string;
    paypalEmail?: string;
    contactPhone?: string;
  }) =>
    fetchJson<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getPaymentConfig: () =>
    fetchJson<{ stripeEnabled: boolean; mode: 'stripe_checkout' | 'test_card' }>(
      '/api/payments/config'
    ),

  createStripeSession: (payload: {
    shippingName: string;
    shippingEmail: string;
    shippingAddress: string;
    shippingCity: string;
    shippingPostal: string;
    shippingCountry: string;
  }) =>
    fetchJson<{ url: string; sessionId: string }>(
      '/api/payments/create-checkout-session',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  confirmStripeSession: (sessionId: string) =>
    fetchJson<{ order: Order }>('/api/payments/confirm-session', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),
};

export const adminApi = {
  getStats: () => fetchJson<{ stats: AdminStats }>('/api/admin/stats'),
  getProducts: () => fetchJson<{ products: AdminProduct[] }>('/api/admin/products'),
  createProduct: (payload: {
    name: string;
    sku: string;
    brandId: number;
    category: string;
    priceDollars: number;
    compareAtDollars?: number | null;
    stockCount: number;
    shortDescription: string;
    description?: string;
    imageUrl: string;
    badge?: string | null;
    featured?: boolean;
  }) =>
    fetchJson<{ id: number; slug: string }>('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateProduct: (
    id: number,
    payload: Partial<{
      name: string;
      sku: string;
      brandId: number;
      category: string;
      priceDollars: number;
      compareAtDollars: number | null;
      stockCount: number;
      shortDescription: string;
      description: string;
      imageUrl: string;
      badge: string | null;
      featured: boolean;
    }>
  ) =>
    fetchJson<{ ok: boolean }>(`/api/admin/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id: number) =>
    fetchJson<{ ok: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' }),
  getOrders: () => fetchJson<{ orders: AdminOrder[]; statuses: string[] }>('/api/admin/orders'),
  updateOrderStatus: (id: number, status: string) =>
    fetchJson<{ ok: boolean; status: string }>(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getCustomers: () => fetchJson<{ customers: AdminCustomer[] }>('/api/admin/customers'),
};

export function readGuestCart(): GuestCartItem[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => Number.isInteger(Number(item?.productId)) && Number(item?.quantity) > 0)
      .map((item) => ({
        productId: Number(item.productId),
        quantity: Number(item.quantity),
      }));
  } catch {
    return [];
  }
}

export function writeGuestCart(items: GuestCartItem[]): void {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function clearGuestCart(): void {
  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch {
    // ignore
  }
}

export function computeCartResponse(items: CartItem[]): CartResponse {
  const subtotalCents = items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const shippingCents =
    subtotalCents === 0 || subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ? 0
      : STANDARD_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);

  return {
    items,
    summary: {
      totalItems,
      subtotalCents,
      shippingCents,
      freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
      taxCents,
      totalCents: subtotalCents + shippingCents + taxCents,
    },
  };
}

export function optimisticAddProduct(
  cart: CartResponse,
  product: Product,
  deltaQty: number
): CartResponse {
  const found = cart.items.find((i) => i.productId === product.id);
  const nextItems: CartItem[] = found
    ? cart.items.map((i) => {
        if (i.productId !== product.id) return i;
        const qty = Math.min(product.stockCount, i.quantity + deltaQty);
        return { ...i, quantity: qty, lineTotalCents: i.priceCents * qty };
      })
    : [
        ...cart.items,
        {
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
          quantity: Math.min(product.stockCount, deltaQty),
          lineTotalCents: product.priceCents * Math.min(product.stockCount, deltaQty),
        },
      ];
  return computeCartResponse(nextItems);
}

export function optimisticSetQuantity(
  cart: CartResponse,
  productId: number,
  quantity: number
): CartResponse {
  const nextItems =
    quantity <= 0
      ? cart.items.filter((i) => i.productId !== productId)
      : cart.items.map((i) => {
          if (i.productId !== productId) return i;
          const qty = Math.min(i.stockCount, quantity);
          return { ...i, quantity: qty, lineTotalCents: i.priceCents * qty };
        });
  return computeCartResponse(nextItems);
}

export function buildGuestCart(entries: GuestCartItem[], products: Product[]): CartResponse {
  const byId = new Map(products.map((p) => [p.id, p]));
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

  return computeCartResponse(items);
}
