import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartResponse, Order, User } from '../../types';
import { api } from '../../api/client';
import { usePreferences } from '../../context/PreferencesContext';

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

function formatCardDigits(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryInput(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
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
  const { formatMoney } = usePreferences();
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [stripeEnabled, setStripeEnabled] = useState(false);

  const [shippingName, setShippingName] = useState('');
  const [shippingEmail, setShippingEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingPostal, setShippingPostal] = useState('');
  const [shippingCountry, setShippingCountry] = useState('United States');

  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    api
      .getPaymentConfig()
      .then((res) => setStripeEnabled(res.stripeEnabled))
      .catch(() => setStripeEnabled(false));
  }, []);

  useEffect(() => {
    if (user) {
      setShippingName(user.fullName || '');
      setShippingEmail(user.email || '');
      if (user.addressLine) setShippingAddress((prev) => prev || user.addressLine);
      if (user.city) setShippingCity((prev) => prev || user.city);
      if (user.postalCode) setShippingPostal((prev) => prev || user.postalCode);
      if (user.country) setShippingCountry((prev) => prev || user.country);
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
  const freeShippingLeft = Math.max(
    0,
    summary.freeShippingThresholdCents - summary.subtotalCents
  );
  const progressPct = Math.min(
    100,
    Math.round((summary.subtotalCents / summary.freeShippingThresholdCents) * 100)
  );

  function fillStripeTestCard() {
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('12/28');
    setCardCvc('424');
    setError(null);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (stripeEnabled && !cardNumber.trim()) {
        const { url } = await api.createStripeSession({
          shippingName,
          shippingEmail,
          shippingAddress,
          shippingCity,
          shippingPostal,
          shippingCountry,
        });
        window.location.href = url;
        return;
      }

      const { order } = await api.createOrder({
        shippingName,
        shippingEmail,
        shippingAddress,
        shippingCity,
        shippingPostal,
        shippingCountry,
        cardNumber,
        cardExpiry,
        cardCvc,
      });
      setConfirmedOrder(order);
      setCardNumber('');
      setCardExpiry('');
      setCardCvc('');
      setStep('confirmed');
      onOrderCompleted(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process payment.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="backdrop drawer"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-box">
        <div className="panel-head">
          <div className="panel-head-left">
            {step === 'checkout' && (
              <button
                type="button"
                className="close-btn"
                onClick={() => setStep('cart')}
                aria-label="Back to cart"
              >
                <ArrowLeft size={16} />
              </button>
            )}
            <h2 className="panel-title">
              {step === 'cart' && `Shopping Cart (${summary.totalItems})`}
              {step === 'checkout' && 'Checkout & Payment'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close cart"
          >
            <X size={18} />
          </button>
        </div>

        {step === 'cart' && (
          <>
            {items.length > 0 && (
              <div className="shipping-bar">
                {freeShippingLeft > 0 ? (
                  <span>
                    Add <strong className="mono">{formatMoney(freeShippingLeft)}</strong>{' '}
                    more for free shipping.
                  </span>
                ) : (
                  <span>
                    <strong>Free shipping</strong> unlocked on this order.
                  </span>
                )}
                <div className="shipping-track">
                  <div className="shipping-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </div>
            )}

            <div className="panel-body">
              {items.length === 0 ? (
                <div className="cart-empty">
                  <ShoppingBag size={34} strokeWidth={1.5} className="cart-empty-icon" />
                  <div className="cart-empty-title">Your cart is empty</div>
                  <p>Add tech tools from the store to start your order.</p>
                  <button type="button" className="btn-primary" onClick={onClose}>
                    Browse Products
                  </button>
                </div>
              ) : (
                <>
                  {items.map((item) => (
                    <div key={item.productId} className="cart-row">
                      <img src={item.imageUrl} alt={item.name} className="cart-thumb" />
                      <div>
                        <div className="cart-row-top">
                          <div>
                            <div className="mono panel-sub">
                              {item.brandName} · {item.sku}
                            </div>
                            <div className="cart-row-name">{item.name}</div>
                          </div>
                          <button
                            type="button"
                            className="icon-btn-plain"
                            onClick={() => onRemoveItem(item.productId)}
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>

                        <div className="cart-row-bottom">
                          <div className="qty-box qty-box-sm">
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

                          <div className="cart-row-price">
                            <div className="mono">{formatMoney(item.lineTotalCents)}</div>
                            {item.quantity > 1 && (
                              <div className="mono panel-sub">
                                {formatMoney(item.priceCents)} each
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="cart-clear-wrap">
                    <button
                      type="button"
                      className="cart-clear-btn"
                      onClick={onClearCart}
                    >
                      Clear cart
                    </button>
                  </div>
                </>
              )}
            </div>

            {items.length > 0 && (
              <div className="cart-foot">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span className="mono">{formatMoney(summary.subtotalCents, true)}</span>
                </div>
                <div className="summary-row">
                  <span>Shipping</span>
                  <span className="mono">
                    {summary.shippingCents === 0
                      ? 'FREE'
                      : formatMoney(summary.shippingCents, true)}
                  </span>
                </div>
                <div className="summary-row">
                  <span>Estimated Tax (8%)</span>
                  <span className="mono">{formatMoney(summary.taxCents, true)}</span>
                </div>
                <div className="summary-row total">
                  <span>Total</span>
                  <span className="mono">{formatMoney(summary.totalCents, true)}</span>
                </div>

                {user ? (
                  <button
                    type="button"
                    className="btn-primary btn-full checkout-cta"
                    onClick={() => setStep('checkout')}
                  >
                    <Lock size={15} />
                    <span>Proceed to Checkout</span>
                  </button>
                ) : (
                  <div className="checkout-cta">
                    <div className="alert-info">
                      Log in or create an account to save your cart and complete checkout.
                    </div>
                    <button
                      type="button"
                      className="btn-primary btn-full checkout-cta"
                      onClick={onRequireAuth}
                    >
                      Log in / Create Account to Checkout
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {step === 'checkout' && (
          <form onSubmit={handleCheckout} className="panel-body checkout-form">
            <div className="form-stack">
              {error && <div className="alert-error">{error}</div>}

              <div className="form-field">
                <label className="form-label" htmlFor="ship-name">
                  Full Name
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
                  Email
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

              <div className="payment-card-box">
                <div className="payment-card-head">
                  <span className="payment-badge">
                    <CreditCard size={13} />
                    <span>
                      {stripeEnabled ? 'Stripe Checkout Ready' : 'Stripe Test Mode'}
                    </span>
                  </span>
                  {!stripeEnabled && (
                    <button
                      type="button"
                      className="fill-test-btn"
                      onClick={fillStripeTestCard}
                    >
                      Fill Test Card (4242)
                    </button>
                  )}
                </div>

                {stripeEnabled ? (
                  <div className="payment-hint">
                    You will be redirected to Stripe&apos;s secure Checkout page.
                  </div>
                ) : (
                  <>
                    <div className="form-field">
                      <label className="form-label" htmlFor="card-number">
                        Card Number
                      </label>
                      <input
                        id="card-number"
                        className="form-input mono"
                        inputMode="numeric"
                        required
                        placeholder="4242 4242 4242 4242"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardDigits(e.target.value))}
                      />
                    </div>

                    <div className="form-grid-2">
                      <div className="form-field">
                        <label className="form-label" htmlFor="card-expiry">
                          Expiry (MM/YY)
                        </label>
                        <input
                          id="card-expiry"
                          className="form-input mono"
                          inputMode="numeric"
                          required
                          placeholder="12/28"
                          value={cardExpiry}
                          onChange={(e) =>
                            setCardExpiry(formatExpiryInput(e.target.value))
                          }
                        />
                      </div>
                      <div className="form-field">
                        <label className="form-label" htmlFor="card-cvc">
                          CVC
                        </label>
                        <input
                          id="card-cvc"
                          className="form-input mono"
                          inputMode="numeric"
                          required
                          maxLength={4}
                          placeholder="424"
                          value={cardCvc}
                          onChange={(e) =>
                            setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))
                          }
                        />
                      </div>
                    </div>

                    <div className="payment-hint">
                      Test card: 4242 4242 4242 4242 · Decline test: 4000 0000 0000 0002
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="cart-foot">
              <div className="summary-row total compact">
                <span>Order Total ({summary.totalItems} items)</span>
                <span className="mono">{formatMoney(summary.totalCents, true)}</span>
              </div>
              <button
                type="submit"
                className="btn-primary btn-full checkout-cta"
                disabled={submitting}
              >
                <Lock size={14} />
                <span>
                  {submitting
                    ? 'Processing Payment...'
                    : `Pay ${formatMoney(summary.totalCents, true)}`}
                </span>
              </button>
            </div>
          </form>
        )}

        {step === 'confirmed' && confirmedOrder && (
          <div className="panel-body confirm-box">
            <div className="confirm-head">
              <CheckCircle2 size={42} strokeWidth={1.6} />
              <div className="mono panel-sub">ORDER {confirmedOrder.orderNumber}</div>
              <h3>Payment Confirmed</h3>
              <p>Your order has been paid and saved to your Knox account.</p>
            </div>

            <div className="order-card">
              <div className="order-head">
                <span className="mono">{confirmedOrder.orderNumber}</span>
                <span className="order-status">{confirmedOrder.status}</span>
              </div>
              <div className="order-body">
                {confirmedOrder.items.map((item) => (
                  <div key={`${item.productId}-${item.productSku}`} className="order-line">
                    <span>
                      {item.quantity} × {item.productName}
                    </span>
                    <span className="mono">
                      {formatMoney(item.unitPriceCents * item.quantity)}
                    </span>
                  </div>
                ))}
                <div className="payment-meta-line">
                  <span>{confirmedOrder.paymentMethod || 'Card (Test)'}</span>
                  <span className="mono">{confirmedOrder.paymentStatus || 'Paid'}</span>
                </div>
                {confirmedOrder.paymentRef && (
                  <div className="mono panel-sub" style={{ marginTop: 4 }}>
                    Ref: {confirmedOrder.paymentRef}
                  </div>
                )}
                <div className="order-total-row">
                  <span>Total Paid</span>
                  <span className="mono">
                    {formatMoney(confirmedOrder.totalCents, true)}
                  </span>
                </div>
              </div>
            </div>

            <div className="confirm-actions">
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
