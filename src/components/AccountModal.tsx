import { useEffect, useState } from 'react';
import { LogOut, Package, X } from 'lucide-react';
import type { Order, User } from '../types';
import { api, formatPrice, formatPriceExact } from '../api/client';

interface AccountModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onLogout: () => Promise<void> | void;
  onProfileUpdated: (user: User) => void;
}

export function AccountModal({
  open,
  user,
  onClose,
  onLogout,
  onProfileUpdated,
}: AccountModalProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [fullName, setFullName] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !user) return;
    setFullName(user.fullName);
    setMessage(null);
    setLoading(true);
    api
      .getOrders()
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !user) return null;

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim() === user?.fullName) return;
    setSaving(true);
    setMessage(null);
    try {
      const { user: updated } = await api.updateProfile(fullName.trim());
      onProfileUpdated(updated);
      setMessage('Profile updated.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Account and order history"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-md">
        <div className="panel-head">
          <div>
            <div className="mono panel-sub">{user.email}</div>
            <h2 className="panel-title">{user.fullName}</h2>
          </div>

          <div className="panel-head-actions">
            <button type="button" className="btn-secondary btn-sm" onClick={onLogout}>
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              className="close-btn"
              onClick={onClose}
              aria-label="Close account modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="panel-body panel-body-padded">
          <form onSubmit={handleSaveName} className="profile-card">
            <div className="mono sub-heading">Profile</div>
            <div className="profile-row">
              <input
                type="text"
                className="form-input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-label="Full name"
              />
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Update Name'}
              </button>
            </div>
            {message && <div className="profile-status">{message}</div>}
          </form>

          <div>
            <div className="mono sub-heading">Order History ({orders.length})</div>

            {loading ? (
              <div className="profile-status">Loading orders...</div>
            ) : orders.length === 0 ? (
              <div className="orders-empty">
                <Package size={28} strokeWidth={1.5} className="cart-empty-icon" />
                <div className="cart-empty-title">No orders yet</div>
                <div>Your completed orders will appear here.</div>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="order-card">
                  <div className="order-head">
                    <div>
                      <span className="mono">{order.orderNumber}</span>
                      <span className="order-date">
                        {new Date(order.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="panel-head-actions">
                      <span className="mono">{formatPriceExact(order.totalCents)}</span>
                      <span className="order-status">{order.status}</span>
                    </div>
                  </div>

                  <div className="order-body">
                    {order.items.map((item) => (
                      <div key={`${order.id}-${item.productId}`} className="order-item-row">
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          className="order-item-img"
                        />
                        <div>
                          <div className="cart-row-name">{item.productName}</div>
                          <div className="mono panel-sub">
                            Qty {item.quantity} × {formatPrice(item.unitPriceCents)}
                          </div>
                        </div>
                        <div className="mono">
                          {formatPrice(item.unitPriceCents * item.quantity)}
                        </div>
                      </div>
                    ))}
                    <div className="payment-meta-line">
                      <span>{order.paymentMethod || 'Card (Test)'}</span>
                      <span className="mono">{order.paymentStatus || 'Paid'}</span>
                    </div>
                    <div className="order-ship-to">
                      Ship to: {order.shipping.name}, {order.shipping.address},{' '}
                      {order.shipping.city} {order.shipping.postal},{' '}
                      {order.shipping.country}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
