import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react';
import type {
  AdminCustomer,
  AdminOrder,
  AdminProduct,
  AdminStats,
  Brand,
} from '../../types';
import { adminApi } from '../../api/client';
import { usePreferences } from '../../context/PreferencesContext';
import { GoogleIcon, TelegramIcon } from '../auth/ProviderIcons';
import { UserAvatar } from '../common/UserAvatar';

interface AdminModalProps {
  open: boolean;
  brands: Brand[];
  onClose: () => void;
  onCatalogChanged: () => void;
}

const CATEGORIES = [
  'Input & Control',
  'Diagnostic Tools',
  'Power & Docks',
  'Audio & Optics',
  'Workstation',
  'Storage & Drives',
];

const STUDIO_IMAGES = [
  { label: '75% Mechanical Keyboard', url: '/images/products/vectr-k01-keyboard.jpg' },
  { label: 'Wireless Mechanical Numpad', url: '/images/products/kw-numpad-21.jpg' },
  { label: 'Ergonomic Wireless Mouse', url: '/images/products/vectr-m4-mouse.jpg' },
  { label: 'Digital Multimeter', url: '/images/products/arcus-t12-multimeter.jpg' },
  { label: 'Infrared Thermal Camera', url: '/images/products/bc-thermal-cam.jpg' },
  { label: 'Hot Air Rework Station', url: '/images/products/bc-hot-air-rework.jpg' },
  { label: 'Smart Soldering Station', url: '/images/products/arcus-s06-soldering.jpg' },
  { label: '140W GaN Desk Charger', url: '/images/products/kineta-g140-gan.jpg' },
  { label: 'Thunderbolt 5 Dock', url: '/images/products/strata-tb5-hub.jpg' },
  { label: 'Studio Audio Interface', url: '/images/products/sc-audio-interface.jpg' },
  { label: 'Studio Headphones', url: '/images/products/monolith-h90-headphones.jpg' },
  { label: 'USB4 NVMe Enclosure', url: '/images/products/nordic-a04-nvme.jpg' },
];

export function AdminModal({
  open,
  brands,
  onClose,
  onCatalogChanged,
}: AdminModalProps) {
  const { formatMoney } = usePreferences();
  const [tab, setTab] = useState<'products' | 'orders' | 'customers'>('products');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [statuses, setStatuses] = useState<string[]>([
    'Confirmed',
    'Processing',
    'Shipped',
    'Delivered',
    'Cancelled',
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [brandId, setBrandId] = useState<number>(brands[0]?.id || 1);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priceDollars, setPriceDollars] = useState('');
  const [stockCount, setStockCount] = useState('20');
  const [badge, setBadge] = useState('');
  const [imageUrl, setImageUrl] = useState(STUDIO_IMAGES[0].url);
  const [shortDescription, setShortDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statsRes, productsRes, ordersRes, customersRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getProducts(),
        adminApi.getOrders(),
        adminApi.getCustomers(),
      ]);
      setStats(statsRes.stats);
      setProducts(productsRes.products);
      setOrders(ordersRes.orders);
      setCustomers(customersRes.customers);
      if (ordersRes.statuses.length > 0) setStatuses(ordersRes.statuses);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    loadData();
  }, [open, loadData]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.telegramUsername && c.telegramUsername.toLowerCase().includes(q)) ||
        (c.phone && c.phone.toLowerCase().includes(q)) ||
        (c.city && c.city.toLowerCase().includes(q))
    );
  }, [customers, customerSearch]);

  if (!open) return null;

  function startCreate() {
    setEditingId(null);
    setName('');
    setSku('');
    setBrandId(brands[0]?.id || 1);
    setCategory(CATEGORIES[0]);
    setPriceDollars('');
    setStockCount('20');
    setBadge('New');
    setImageUrl(STUDIO_IMAGES[0].url);
    setShortDescription('');
    setError(null);
    setFormOpen(true);
  }

  function startEdit(product: AdminProduct) {
    setEditingId(product.id);
    setName(product.name);
    setSku(product.sku);
    setBrandId(product.brandId);
    setCategory(product.category);
    setPriceDollars(String(product.priceCents / 100));
    setStockCount(String(product.stockCount));
    setBadge(product.badge || '');
    setImageUrl(product.imageUrl);
    setShortDescription(product.shortDescription);
    setError(null);
    setFormOpen(true);
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name,
        sku,
        brandId: Number(brandId),
        category,
        priceDollars: Number(priceDollars),
        stockCount: Number(stockCount),
        badge: badge.trim() || null,
        imageUrl: imageUrl.trim(),
        shortDescription: shortDescription.trim(),
      };

      if (editingId) {
        await adminApi.updateProduct(editingId, payload);
      } else {
        await adminApi.createProduct(payload);
      }

      setFormOpen(false);
      setEditingId(null);
      await loadData();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save product.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct(product: AdminProduct) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    setError(null);
    try {
      await adminApi.deleteProduct(product.id);
      await loadData();
      onCatalogChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete product.');
    }
  }

  async function handleStatusChange(orderId: number, nextStatus: string) {
    setError(null);
    try {
      await adminApi.updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      const { stats: refreshed } = await adminApi.getStats();
      setStats(refreshed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update status.');
    }
  }

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Knox Admin Dashboard"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-xl">
        <div className="panel-head">
          <div>
            <div className="panel-sub">Admin Console · Restricted Access</div>
            <h2 className="panel-title">Store Management</h2>
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close admin dashboard"
          >
            <X size={18} />
          </button>
        </div>

        {stats && (
          <div className="admin-stats-grid">
            <div className="stat-tile">
              <div className="stat-tile-label">Revenue</div>
              <div className="stat-tile-value">{formatMoney(stats.totalRevenueCents)}</div>
            </div>
            <button
              type="button"
              className="stat-tile stat-tile-btn"
              onClick={() => setTab('orders')}
            >
              <div className="stat-tile-label">Orders</div>
              <div className="stat-tile-value">{stats.totalOrders}</div>
            </button>
            <button
              type="button"
              className="stat-tile stat-tile-btn"
              onClick={() => setTab('products')}
            >
              <div className="stat-tile-label">Products</div>
              <div className="stat-tile-value">{stats.totalProducts}</div>
            </button>
            <button
              type="button"
              className="stat-tile stat-tile-btn"
              onClick={() => setTab('customers')}
            >
              <div className="stat-tile-label">Customers</div>
              <div className="stat-tile-value">{stats.totalCustomers}</div>
            </button>
            <div className="stat-tile">
              <div className="stat-tile-label">Low Stock</div>
              <div className="stat-tile-value">{stats.lowStockCount}</div>
            </div>
          </div>
        )}

        <div className="admin-toolbar">
          <div className="admin-tab-group" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'products'}
              className={`tab-btn${tab === 'products' ? ' active' : ''}`}
              onClick={() => setTab('products')}
            >
              Products ({products.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'orders'}
              className={`tab-btn${tab === 'orders' ? ' active' : ''}`}
              onClick={() => setTab('orders')}
            >
              Orders ({orders.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'customers'}
              className={`tab-btn${tab === 'customers' ? ' active' : ''}`}
              onClick={() => setTab('customers')}
            >
              Customers ({customers.length})
            </button>
          </div>

          {tab === 'products' && (
            <button type="button" className="btn-primary btn-sm" onClick={startCreate}>
              <Plus size={14} />
              <span>Add Product</span>
            </button>
          )}

          {tab === 'customers' && (
            <div className="admin-customer-filter">
              <Search size={14} className="search-icon" />
              <input
                type="search"
                className="admin-filter-input"
                placeholder="Search name, email, or @telegram..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                aria-label="Filter customers"
              />
            </div>
          )}
        </div>

        <div className="panel-body panel-body-padded">
          {error && (
            <div className="alert-error" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}

          {loading ? (
            <div className="profile-status">Loading store data...</div>
          ) : tab === 'products' ? (
            <>
              {formOpen && (
                <form onSubmit={handleSaveProduct} className="admin-form-panel">
                  <div className="admin-form-head">
                    <h3 className="admin-form-title">
                      {editingId ? 'Edit Product' : 'New Product'}
                    </h3>
                    <button
                      type="button"
                      className="icon-btn-plain"
                      onClick={() => setFormOpen(false)}
                      aria-label="Close form"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="admin-form-grid">
                    <div className="form-field admin-form-span-2">
                      <label className="form-label" htmlFor="adm-name">
                        Product Name
                      </label>
                      <input
                        id="adm-name"
                        className="form-input"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Keywork 6-Key Macro Pad"
                      />
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="adm-sku">
                        SKU
                      </label>
                      <input
                        id="adm-sku"
                        className="form-input"
                        required
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        placeholder="e.g. KW-MP06"
                      />
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="adm-brand">
                        Brand
                      </label>
                      <select
                        id="adm-brand"
                        className="form-input"
                        value={brandId}
                        onChange={(e) => setBrandId(Number(e.target.value))}
                      >
                        {brands.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="adm-cat">
                        Category
                      </label>
                      <select
                        id="adm-cat"
                        className="form-input"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="adm-price">
                        Price (USD)
                      </label>
                      <input
                        id="adm-price"
                        type="number"
                        step="0.01"
                        min="1"
                        className="form-input"
                        required
                        value={priceDollars}
                        onChange={(e) => setPriceDollars(e.target.value)}
                        placeholder="149"
                      />
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="adm-stock">
                        Stock Count
                      </label>
                      <input
                        id="adm-stock"
                        type="number"
                        min="0"
                        className="form-input"
                        required
                        value={stockCount}
                        onChange={(e) => setStockCount(e.target.value)}
                      />
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="adm-badge">
                        Badge (Optional)
                      </label>
                      <input
                        id="adm-badge"
                        className="form-input"
                        value={badge}
                        onChange={(e) => setBadge(e.target.value)}
                        placeholder="Sale / New"
                      />
                    </div>

                    <div className="form-field">
                      <label className="form-label" htmlFor="adm-image-preset">
                        Studio Photo
                      </label>
                      <select
                        id="adm-image-preset"
                        className="form-input"
                        value={
                          STUDIO_IMAGES.some((img) => img.url === imageUrl)
                            ? imageUrl
                            : ''
                        }
                        onChange={(e) => {
                          if (e.target.value) setImageUrl(e.target.value);
                        }}
                      >
                        <option value="">Custom Image URL</option>
                        {STUDIO_IMAGES.map((img) => (
                          <option key={img.url} value={img.url}>
                            {img.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="form-field admin-form-span-3">
                      <label className="form-label" htmlFor="adm-img-url">
                        Image Path or URL
                      </label>
                      <input
                        id="adm-img-url"
                        className="form-input"
                        required
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                      />
                    </div>

                    <div className="form-field admin-form-span-3">
                      <label className="form-label" htmlFor="adm-desc">
                        Short Description
                      </label>
                      <input
                        id="adm-desc"
                        className="form-input"
                        required
                        value={shortDescription}
                        onChange={(e) => setShortDescription(e.target.value)}
                        placeholder="Concise summary shown on the product card"
                      />
                    </div>
                  </div>

                  <div className="admin-form-actions">
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => setFormOpen(false)}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-primary btn-sm" disabled={saving}>
                      {saving
                        ? 'Saving...'
                        : editingId
                        ? 'Save Changes'
                        : 'Create Product'}
                    </button>
                  </div>
                </form>
              )}

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Brand</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <div className="admin-product-cell">
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="admin-thumb"
                            />
                            <div>
                              <div style={{ fontWeight: 600 }}>{product.name}</div>
                              <div className="mono panel-sub">{product.sku}</div>
                            </div>
                          </div>
                        </td>
                        <td>{product.brandName}</td>
                        <td>{product.category}</td>
                        <td className="mono">{formatMoney(product.priceCents)}</td>
                        <td className="mono">{product.stockCount}</td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="row-action-btn"
                              onClick={() => startEdit(product)}
                            >
                              <Pencil size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              className="row-action-btn danger"
                              onClick={() => handleDeleteProduct(product)}
                            >
                              <Trash2 size={12} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : tab === 'orders' ? (
            orders.length === 0 ? (
              <div className="orders-empty">
                <div className="cart-empty-title">No customer orders yet</div>
                <div>Orders placed at checkout will appear here for fulfillment.</div>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="order-card">
                  <div className="order-head">
                    <div>
                      <span className="mono">{order.orderNumber}</span>
                      <span className="order-date">
                        {order.customerName} ({order.customerEmail})
                      </span>
                    </div>
                    <div className="panel-head-actions">
                      <span className="mono">{formatMoney(order.totalCents, true)}</span>
                      <select
                        className="status-select"
                        value={order.status}
                        aria-label={`Order status for ${order.orderNumber}`}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      >
                        {statuses.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="order-body">
                    {order.items.map((item, idx) => (
                      <div key={`${order.id}-${idx}`} className="order-line">
                        <span>
                          {item.quantity} × {item.productName}{' '}
                          <span className="mono panel-sub">({item.productSku})</span>
                        </span>
                        <span className="mono">
                          {formatMoney(item.unitPriceCents * item.quantity)}
                        </span>
                      </div>
                    ))}
                    <div className="payment-meta-line">
                      <span>
                        Payment: <strong>{order.paymentMethod}</strong> ·{' '}
                        {order.paymentStatus}
                      </span>
                      <span className="panel-sub">
                        {order.shipping.city}, {order.shipping.country}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )
          ) : filteredCustomers.length === 0 ? (
            <div className="orders-empty">
              <Users size={28} strokeWidth={1.5} className="cart-empty-icon" />
              <div className="cart-empty-title">No matching accounts found</div>
              <div>Registered customer accounts will appear here.</div>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Contact</th>
                    <th>Auth &amp; Linked</th>
                    <th>Location</th>
                    <th>Orders</th>
                    <th>Total Spent</th>
                    <th>Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <div className="admin-product-cell">
                          <UserAvatar
                            avatarUrl={customer.avatarUrl}
                            name={customer.fullName}
                            size={34}
                          />
                          <div>
                            <div className="customer-name-cell">
                              <span>{customer.fullName}</span>
                              <span
                                className={`role-badge${
                                  customer.role === 'admin' ? ' admin' : ''
                                }`}
                              >
                                {customer.role === 'admin' ? 'Admin' : 'Customer'}
                              </span>
                            </div>
                            <div className="mono panel-sub">ID #{customer.id}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div>{customer.email}</div>
                        {customer.phone && (
                          <div className="mono panel-sub">{customer.phone}</div>
                        )}
                      </td>
                      <td>
                        <div className="customer-provider-badges">
                          {customer.authProvider === 'email' && (
                            <span className="provider-mini-badge">Email</span>
                          )}
                          {customer.googleLinked && (
                            <span
                              className="provider-mini-badge"
                              title={customer.googleEmail || 'Google linked'}
                            >
                              <GoogleIcon size={12} />
                              <span>Google</span>
                            </span>
                          )}
                          {customer.telegramLinked && (
                            <span className="provider-mini-badge">
                              <TelegramIcon size={12} />
                              <span>@{customer.telegramUsername || 'telegram'}</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {customer.city
                          ? `${customer.city}, ${customer.country}`
                          : customer.country}
                      </td>
                      <td className="mono">{customer.orderCount}</td>
                      <td className="mono">
                        {formatMoney(customer.totalSpentCents, true)}
                      </td>
                      <td className="mono panel-sub">
                        {customer.createdAt
                          ? new Date(customer.createdAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                            })
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
