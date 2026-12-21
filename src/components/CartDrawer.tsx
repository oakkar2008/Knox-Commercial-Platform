import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartResponse, Order, User } from '../types';
import { api, formatPrice, formatPriceExact } from '../lib/api';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartResponse;
  user: User | null;
  onUpdateQuantity: (productId: number, quantity: number) => Promise<void> | void;
  onRemoveItem: (productId: number) => Promise<void> | void;
  onClearCart: () => Promise<void> | void;
  onRequireAuth: () => void;
  onOrderCompleted: (order: Order) => void;
  onOpenAccountOrders: () => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  user,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onRequireAuth,
  onOrderCompleted,
  onOpenAccountOrders,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [shippingName, setShippingName] = useState('');
  const [shippingEmail, setShippingEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingPostal, setShippingPostal] = useState('');
  const [shippingCountry, setShippingCountry] = useState('United States');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      setShippingName((prev) => prev || user.fullName);
      setShippingEmail((prev) => prev || user.email);
    }
  }, [user]);

  useEffect(() => {
    if (!open) {
      setError(null);
      if (step === 'confirmed') {
        setStep('cart');
        setConfirmedOrder(null);
      }
    }
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const { items, summary } = cart;
  const remainingForFreeShipping = Math.max(
    0,
    summary.freeShippingThresholdCents - summary.subtotalCents
  );
  const progressPct = Math.min(
    100,
    Math.round((summary.subtotalCents / summary.freeShippingThresholdCents) * 100)
  );

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { order } = await api.createOrder({
        shippingName,
        shippingEmail,
        shippingAddress,
        shippingCity,
        shippingPostal,
        shippingCountry,
      });
      setConfirmedOrder(order);
      setStep('confirmed');
      onOrderCompleted(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="overlay-backdrop drawer-mode"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {step === 'checkout' && (
              <button
                type="button"
                className="icon-close-btn"
                onClick={() => setStep('cart')}
                aria-label="Back to cart"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <div>
              <h2 className="panel-title">
                {step === 'cart' && `Shopping Cart (${summary.totalItems})`}
                {step === 'checkout' && 'Shipping & Dispatch'}
                {step === 'confirmed' && 'Order Confirmed'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            aria-label="Close cart"
          >
            <X size={18} />
          </button>
        </div>

        {step === 'cart' && (
          <>
            {items.length > 0 && (
              <div className="shipping-meter">
                {remainingForFreeShipping > 0 ? (
                  <span>
                    Add{' '}
                    <strong className="mono">
                      {formatPrice(remainingForFreeShipping)}
                    </strong>{' '}
                    more for complimentary insured shipping.
                  </span>
                ) : (
                  <span>
                    <strong>Complimentary insured shipping</strong> unlocked on this order.
                  </span>
                )}
                <div className="shipping-bar-track">
                  <div
                    className="shipping-bar-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            )}

            <div className="panel-scroll">
              {items.length === 0 ? (
                <div
                  style={{
                    padding: '64px 28px',
                    textAlign: 'center',
                    color: '#71717c',
                  }}
                >
                  <ShoppingBag
                    size={34}
                    strokeWidth={1.5}
                    style={{ margin: '0 auto 14px', color: '#a0a0ab' }}
                  />
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 18,
                      fontWeight: 600,
                      color: '#111114',
                      marginBottom: 6,
                    }}
                  >
                    Your Knox cart is empty
                  </div>
                  <p style={{ margin: '0 0 20px', fontSize: 13.5 }}>
                    Add precision tech tools from our catalog to configure your order.
                  </p>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={onClose}
                  >
                    Browse Catalog
                  </button>
                </div>
              ) : (
                <>
                  {items.map((item) => (
                    <div key={item.productId} className="cart-item-row">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="cart-item-thumb"
                      />
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: 8,
                            alignItems: 'flex-start',
                          }}
                        >
                          <div>
                            <div
                              className="mono"
                              style={{ fontSize: 10.5, color: '#71717c' }}
                            >
                              {item.brandName} · {item.sku}
                            </div>
                            <div
                              style={{
                                fontSize: 14,
                                fontWeight: 600,
                                color: '#111114',
                                lineHeight: 1.35,
                                marginTop: 2,
                              }}
                            >
                              {item.name}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="search-clear-btn"
                            onClick={() => onRemoveItem(item.productId)}
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginTop: 12,
                          }}
                        >
                          <div className="qty-stepper" style={{ height: 32 }}>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateQuantity(item.productId, item.quantity - 1)
                              }
                              aria-label="Decrease quantity"
                            >
                              <Minus size={12} />
                            </button>
                            <span>{item.quantity}</span>
                            <button
                              type="button"
                              disabled={item.quantity >= item.stockCount}
                              onClick={() =>
                                onUpdateQuantity(item.productId, item.quantity + 1)
                              }
                              aria-label="Increase quantity"
                            >
                              <Plus size={12} />
                            </button>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div
                              className="mono"
                              style={{ fontSize: 14, fontWeight: 600 }}
                            >
                              {formatPrice(item.lineTotalCents)}
                            </div>
                            {item.quantity > 1 && (
                              <div
                                className="mono"
                                style={{ fontSize: 11, color: '#71717c' }}
                              >
                                {formatPrice(item.priceCents)} each
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div style={{ padding: '12px 22px', textAlign: 'right' }}>
                    <button
                      type="button"
                      className="footer-link"
                      style={{ fontSize: 12 }}
                      onClick={onClearCart}
                    >
                      Clear all items
                    </button>
                  </div>
                </>
              )}
            </div>

            {items.length > 0 && (
              <div className="cart-footer">
                <div className="summary-line">
                  <span>Subtotal</span>
                  <span className="mono">
                    {formatPriceExact(summary.subtotalCents)}
                  </span>
                </div>
                <div className="summary-line">
                  <span>Insured Shipping</span>
                  <span className="mono">
                    {summary.shippingCents === 0
                      ? 'FREE'
                      : formatPriceExact(summary.shippingCents)}
                  </span>
                </div>
                <div className="summary-line">
                  <span>Estimated Tax (8%)</span>
                  <span className="mono">{formatPriceExact(summary.taxCents)}</span>
                </div>
                <div className="summary-line total">
                  <span>Total</span>
                  <span className="mono">{formatPriceExact(summary.totalCents)}</span>
                </div>

                {user ? (
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ width: '100%', marginTop: 14 }}
                    onClick={() => setStep('checkout')}
                  >
                    <Lock size={15} />
                    <span>Proceed to Checkout</span>
                  </button>
                ) : (
                  <div style={{ marginTop: 14 }}>
                    <div className="alert-info" style={{ marginBottom: 10 }}>
                      Sign in or create a Knox account to save your cart to the database
                      and complete checkout.
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ width: '100%' }}
                      onClick={onRequireAuth}
                    >
                      Sign In / Create Account to Checkout
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {step === 'checkout' && (
          <form
            onSubmit={handleCheckoutSubmit}
            className="panel-scroll"
            style={{ display: 'flex', flexDirection: 'column' }}
          >
            <div className="form-stack" style={{ flex: 1 }}>
              {error && <div className="alert-error">{error}</div>}

              <div className="form-field">
                <label className="form-label" htmlFor="ship-name">
                  Recipient Full Name
                </label>
                <input
                  id="ship-name"
                  className="form-input"
                  required
                  value={shippingName}
                  onChange={(e) => setShippingName(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="ship-email">
                  Dispatch Confirmation Email
                </label>
                <input
                  id="ship-email"
                  type="email"
                  className="form-input"
                  required
                  value={shippingEmail}
                  onChange={(e) => setShippingEmail(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="ship-address">
                  Street Address
                </label>
                <input
                  id="ship-address"
                  className="form-input"
                  required
                  placeholder="742 Market Street, Suite 400"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                />
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label className="form-label" htmlFor="ship-city">
                    City
                  </label>
                  <input
                    id="ship-city"
                    className="form-input"
                    required
                    placeholder="San Francisco"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="ship-postal">
                    Postal Code
                  </label>
                  <input
                    id="ship-postal"
                    className="form-input"
                    required
                    placeholder="94103"
                    value={shippingPostal}
                    onChange={(e) => setShippingPostal(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="ship-country">
                  Country
                </label>
                <input
                  id="ship-country"
                  className="form-input"
                  required
                  value={shippingCountry}
                  onChange={(e) => setShippingCountry(e.target.value)}
                />
              </div>
            </div>

            <div className="cart-footer">
              <div className="summary-line total" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
                <span>Order Total ({summary.totalItems} items)</span>
                <span className="mono">{formatPriceExact(summary.totalCents)}</span>
              </div>
              <button
                type="submit"
                className="btn-primary"
                disabled={submitting}
                style={{ width: '100%', marginTop: 12 }}
              >
                {submitting ? 'Confirming Order...' : 'Place Order'}
              </button>
            </div>
          </form>
        )}

        {step === 'confirmed' && confirmedOrder && (
          <div className="panel-scroll" style={{ padding: '28px 22px' }}>
            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <CheckCircle2
                size={42}
                strokeWidth={1.6}
                style={{ margin: '0 auto 12px', color: '#111114' }}
              />
              <div className="mono" style={{ fontSize: 12, color: '#71717c' }}>
                ORDER {confirmedOrder.orderNumber}
              </div>
              <h3
                style={{
                  margin: '6px 0 8px',
                  fontFamily: 'var(--font-display)',
                  fontSize: 22,
                }}
              >
                Dispatch Scheduled
              </h3>
              <p style={{ margin: 0, fontSize: 13.5, color: '#4a4a54' }}>
                Your order is saved to your Knox account and queued for serialized
                inspection.
              </p>
            </div>

            <div className="order-card">
              <div className="order-card-head">
                <span className="mono" style={{ fontSize: 12, fontWeight: 600 }}>
                  {confirmedOrder.orderNumber}
                </span>
                <span className="order-status-badge">{confirmedOrder.status}</span>
              </div>
              <div style={{ padding: 14 }}>
                {confirmedOrder.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.productSku}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: 13,
                      padding: '6px 0',
                      borderBottom: '1px solid #f1f1f4',
                    }}
                  >
                    <span>
                      {item.quantity} × {item.productName}
                    </span>
                    <span className="mono">
                      {formatPrice(item.unitPriceCents * item.quantity)}
                    </span>
                  </div>
                ))}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: 12,
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  <span>Total Paid</span>
                  <span className="mono">
                    {formatPriceExact(confirmedOrder.totalCents)}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  onClose();
                  onOpenAccountOrders();
                }}
              >
                View Order History
              </button>
              <button type="button" className="btn-secondary" onClick={onClose}>
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
