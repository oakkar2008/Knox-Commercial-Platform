import { useEffect, useState } from 'react';
import { LogOut, Package, X } from 'lucide-react';
import type { Order, User } from '../types';
import { api, formatPrice, formatPriceExact } from '../lib/api';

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
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [fullName, setFullName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !user) return;
    setFullName(user.fullName);
    setStatusMessage(null);
    setLoadingOrders(true);
    api
      .getOrders()
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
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
    setSavingName(true);
    setStatusMessage(null);
    try {
      const { user: updated } = await api.updateProfile(fullName.trim());
      onProfileUpdated(updated);
      setStatusMessage('Profile name updated.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSavingName(false);
    }
  }

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Account and order history"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel medium">
        <div className="panel-header">
          <div>
            <div className="mono" style={{ fontSize: 10.5, color: '#71717c' }}>
              MEMBER ACCOUNT · {user.email}
            </div>
            <h2 className="panel-title">{user.fullName}</h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ height: 34, padding: '0 12px', fontSize: 12.5 }}
              onClick={onLogout}
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
            <button
              type="button"
              className="icon-close-btn"
              onClick={onClose}
              aria-label="Close account window"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="panel-scroll" style={{ padding: 22 }}>
          <form
            onSubmit={handleSaveName}
            style={{
              padding: 16,
              backgroundColor: '#f7f7f8',
              border: '1px solid #e4e4e8',
              borderRadius: 10,
              marginBottom: 24,
            }}
          >
            <div
              className="mono"
              style={{
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#71717c',
                marginBottom: 10,
              }}
            >
              Account Profile
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <input
                type="text"
                className="form-input"
                style={{ flex: 1, minWidth: 200 }}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-label="Full name"
              />
              <button
                type="submit"
                className="btn-primary"
                style={{ height: 42 }}
                disabled={savingName}
              >
                {savingName ? 'Saving...' : 'Update Name'}
              </button>
            </div>
            {statusMessage && (
              <div style={{ fontSize: 12.5, color: '#4a4a54', marginTop: 8 }}>
                {statusMessage}
              </div>
            )}
          </form>

          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 14,
              }}
            >
              <div
                className="mono"
                style={{
                  fontSize: 11,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: '#71717c',
                }}
              >
                Order History ({orders.length})
              </div>
            </div>

            {loadingOrders ? (
              <div style={{ padding: '24px 0', color: '#71717c', fontSize: 13.5 }}>
                Loading your orders...
              </div>
            ) : orders.length === 0 ? (
              <div
                style={{
                  padding: '36px 20px',
                  border: '1px solid #e4e4e8',
                  borderRadius: 10,
                  textAlign: 'center',
                  color: '#71717c',
                }}
              >
                <Package
                  size={28}
                  strokeWidth={1.5}
                  style={{ margin: '0 auto 10px', color: '#a0a0ab' }}
                />
                <div style={{ fontWeight: 600, color: '#111114', marginBottom: 4 }}>
                  No orders placed yet
                </div>
                <div style={{ fontSize: 13 }}>
                  Completed orders will appear here with full itemized receipts.
                </div>
              </div>
            ) : (
              orders.map((order) => (
                <div key={order.id} className="order-card">
                  <div className="order-card-head">
                    <div>
                      <span className="mono" style={{ fontSize: 12.5, fontWeight: 600 }}>
                        {order.orderNumber}
                      </span>
                      <span
                        style={{
                          marginLeft: 12,
                          fontSize: 12,
                          color: '#71717c',
                        }}
                      >
                        {new Date(order.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="mono" style={{ fontSize: 13.5, fontWeight: 600 }}>
                        {formatPriceExact(order.totalCents)}
                      </span>
                      <span className="order-status-badge">{order.status}</span>
                    </div>
                  </div>

                  <div style={{ padding: 14 }}>
                    {order.items.map((item) => (
                      <div
                        key={`${order.id}-${item.productId}`}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '48px 1fr auto',
                          alignItems: 'center',
                          gap: 12,
                          padding: '6px 0',
                        }}
                      >
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          style={{
                            width: 48,
                            height: 36,
                            objectFit: 'cover',
                            borderRadius: 4,
                            backgroundColor: '#ececef',
                          }}
                        />
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 600 }}>
                            {item.productName}
                          </div>
                          <div className="mono" style={{ fontSize: 11, color: '#71717c' }}>
                            Qty {item.quantity} × {formatPrice(item.unitPriceCents)}
                          </div>
                        </div>
                        <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>
                          {formatPrice(item.unitPriceCents * item.quantity)}
                        </div>
                      </div>
                    ))}
                    <div
                      style={{
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: '1px solid #f1f1f4',
                        fontSize: 12,
                        color: '#71717c',
                      }}
                    >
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
