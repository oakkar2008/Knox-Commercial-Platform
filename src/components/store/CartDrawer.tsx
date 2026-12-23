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
import type { CartResponse, Order, PaymentType, User } from '../../types';
import { api } from '../../api/client';
import { usePreferences } from '../../context/PreferencesContext';
import {
  CodLogo,
  MastercardLogo,
  PayPalLogo,
  VisaLogo,
} from './PaymentBrandIcons';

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

  const [shippingName, setShippingName] = useState('');
  const [shippingEmail, setShippingEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingPostal, setShippingPostal] = useState('');
  const [shippingCountry, setShippingCountry] = useState('United States');

  const [selectedPayment, setSelectedPayment] = useState<PaymentType | null>(null);
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [paypalEmail, setPaypalEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user) {
      setShippingName(user.fullName || '');
      setShippingEmail(user.email || '');
      setCardHolder((prev) => prev || user.fullName || '');
      setPaypalEmail((prev) =>
        prev || (user.email.endsWith('.local') ? 'alex.mercer@paypal.com' : user.email)
      );
      if (user.phone) setContactPhone((prev) => prev || user.phone);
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

  function selectMethod(method: PaymentType) {
    setError(null);
    setSelectedPayment((prev) => (prev === method ? null : method));
  }

  function fillDemoCard(brand: 'mastercard' | 'visa') {
    setCardHolder(shippingName || 'Alex Mercer');
    setCardNumber(
      brand === 'mastercard' ? '5555 5555 5555 4444' : '4242 4242 4242 4242'
    );
    setCardExpiry(brand === 'mastercard' ? '08/28' : '12/28');
    setCardCvc(brand === 'mastercard' ? '554' : '424');
    setError(null);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPayment) {
      setError('Please choose a payment method below.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const isCard = selectedPayment === 'mastercard' || selectedPayment === 'visa';
      const { order } = await api.createOrder({
        shippingName,
        shippingEmail,
        shippingAddress,
        shippingCity,
        shippingPostal,
        shippingCountry,
        paymentType: selectedPayment,
        cardHolder: isCard ? cardHolder : undefined,
        cardNumber: isCard ? cardNumber : undefined,
        cardExpiry: isCard ? cardExpiry : undefined,
        cardCvc: isCard ? cardCvc : undefined,
        paypalEmail: selectedPayment === 'paypal' ? paypalEmail : undefined,
        contactPhone: selectedPayment === 'cod' ? contactPhone : undefined,
      });

      setConfirmedOrder(order);
      setCardNumber('');
      setCardExpiry('');
      setCardCvc('');
      setStep('confirmed');
      onOrderCompleted(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete order.');
    } finally {
      setSubmitting(false);
    }
  }

  const isCodOrder = confirmedOrder?.paymentStatus === 'Pay on Delivery';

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
              {step === 'checkout' && 'Checkout'}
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
                  <p>Add hardware from the store to start your order.</p>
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
                            <div className="mono panel-sub">{item.brandName}</div>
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
                    <button
                      type="button"
                      className="btn-primary btn-full"
                      onClick={onRequireAuth}
                    >
                      Log in to Checkout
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

              <div className="form-field">
                <span className="form-label">Choose Payment Method</span>
                <div
                  className="pay-brand-grid"
                  role="radiogroup"
                  aria-label="Payment method"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedPayment === 'mastercard'}
                    className={`pay-brand-option${
                      selectedPayment === 'mastercard' ? ' active' : ''
                    }`}
                    onClick={() => selectMethod('mastercard')}
                  >
                    <MastercardLogo />
                    <span>Mastercard</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedPayment === 'visa'}
                    className={`pay-brand-option${
                      selectedPayment === 'visa' ? ' active' : ''
                    }`}
                    onClick={() => selectMethod('visa')}
                  >
                    <VisaLogo />
                    <span>Visa</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedPayment === 'paypal'}
                    className={`pay-brand-option${
                      selectedPayment === 'paypal' ? ' active' : ''
                    }`}
                    onClick={() => selectMethod('paypal')}
                  >
                    <PayPalLogo />
                    <span>PayPal</span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={selectedPayment === 'cod'}
                    className={`pay-brand-option${
                      selectedPayment === 'cod' ? ' active' : ''
                    }`}
                    onClick={() => selectMethod('cod')}
                  >
                    <CodLogo />
                    <span>Cash on Delivery</span>
                  </button>
                </div>
              </div>

              {(selectedPayment === 'mastercard' || selectedPayment === 'visa') && (
                <div key={selectedPayment} className="payment-card-box pay-panel-anim">
                  <div className="payment-card-head">
                    <span className="payment-badge">
                      {selectedPayment === 'mastercard' ? (
                        <MastercardLogo />
                      ) : (
                        <VisaLogo />
                      )}
                      <span>
                        {selectedPayment === 'mastercard'
                          ? 'Mastercard Details'
                          : 'Visa Card Details'}
                      </span>
                    </span>

                    <div className="panel-head-actions">
                      <button
                        type="button"
                        className="fill-test-btn"
                        onClick={() => fillDemoCard(selectedPayment)}
                      >
                        Fill Demo Card
                      </button>
                      <button
                        type="button"
                        className="icon-btn-plain"
                        onClick={() => setSelectedPayment(null)}
                        aria-label="Close payment details"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="card-holder">
                      Cardholder Name
                    </label>
                    <input
                      id="card-holder"
                      className="form-input"
                      required
                      placeholder="Alex Mercer"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="card-number">
                      Card Number
                    </label>
                    <input
                      id="card-number"
                      className="form-input mono"
                      inputMode="numeric"
                      required
                      placeholder={
                        selectedPayment === 'mastercard'
                          ? '5555 5555 5555 4444'
                          : '4242 4242 4242 4242'
                      }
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
                </div>
              )}

              {selectedPayment === 'paypal' && (
                <div className="payment-card-box pay-panel-anim">
                  <div className="payment-card-head">
                    <span className="payment-badge">
                      <PayPalLogo />
                      <span>PayPal Account</span>
                    </span>
                    <button
                      type="button"
                      className="icon-btn-plain"
                      onClick={() => setSelectedPayment(null)}
                      aria-label="Close PayPal details"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="social-preset-row">
                    <button
                      type="button"
                      className="social-preset-chip"
                      onClick={() => setPaypalEmail('alex.mercer@paypal.com')}
                    >
                      alex.mercer@paypal.com
                    </button>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="paypal-email">
                      PayPal Email Address
                    </label>
                    <input
                      id="paypal-email"
                      type="email"
                      className="form-input"
                      required
                      placeholder="you@example.com"
                      value={paypalEmail}
                      onChange={(e) => setPaypalEmail(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {selectedPayment === 'cod' && (
                <div className="payment-card-box pay-panel-anim">
                  <div className="payment-card-head">
                    <span className="payment-badge">
                      <CodLogo />
                      <span>Cash on Delivery</span>
                    </span>
                    <button
                      type="button"
                      className="icon-btn-plain"
                      onClick={() => setSelectedPayment(null)}
                      aria-label="Close Cash on Delivery details"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="cod-phone">
                      Contact Phone for Delivery
                    </label>
                    <input
                      id="cod-phone"
                      type="tel"
                      className="form-input"
                      required
                      minLength={6}
                      placeholder="+1 (555) 234-5678"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                    />
                  </div>

                  <div className="cod-summary-note">
                    Pay in cash when your parcel arrives at your shipping address.
                  </div>
                </div>
              )}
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
                    ? 'Confirming Order...'
                    : selectedPayment === 'cod'
                    ? `Place Order · ${formatMoney(summary.totalCents, true)}`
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
              <h3>{isCodOrder ? 'Order Confirmed' : 'Payment Confirmed'}</h3>
              <p>
                {isCodOrder
                  ? 'Your order is confirmed. Payment will be collected upon delivery.'
                  : 'Your order has been confirmed and saved to your account.'}
              </p>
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
                  <span>{confirmedOrder.paymentMethod || 'Card'}</span>
                  <span className="mono">{confirmedOrder.paymentStatus || 'Paid'}</span>
                </div>
                <div className="order-total-row">
                  <span>{isCodOrder ? 'Due on Delivery' : 'Total Paid'}</span>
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
