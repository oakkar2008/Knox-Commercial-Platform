import { useEffect, useRef, useState } from 'react';
import { Camera, LogOut, Package, Trash2, X } from 'lucide-react';
import type { Order, User } from '../../types';
import { api } from '../../api/client';
import { usePreferences } from '../../context/PreferencesContext';
import { UserAvatar, resizeAvatarImage } from '../common/UserAvatar';

interface AccountSettingsModalProps {
  open: boolean;
  initialTab?: 'profile' | 'security' | 'orders';
  user: User | null;
  onClose: () => void;
  onLogout: () => Promise<void> | void;
  onProfileUpdated: (user: User) => void;
}

export function AccountSettingsModal({
  open,
  initialTab = 'profile',
  user,
  onClose,
  onLogout,
  onProfileUpdated,
}: AccountSettingsModalProps) {
  const { formatMoney } = usePreferences();
  const [tab, setTab] = useState<'profile' | 'security' | 'orders'>(initialTab);

  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [bio, setBio] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open || !user) return;
    setFullName(user.fullName || '');
    setAvatarUrl(user.avatarUrl || null);
    setPhone(user.phone || '');
    setAddressLine(user.addressLine || '');
    setCity(user.city || '');
    setPostalCode(user.postalCode || '');
    setCountry(user.country || 'United States');
    setBio(user.bio || '');
    setStatusMsg(null);
    setErrorMsg(null);

    setLoadingOrders(true);
    api
      .getOrders()
      .then((res) => setOrders(res.orders))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user?.id]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !user) return null;

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const dataUrl = await resizeAvatarImage(file);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load image.');
    } finally {
      e.target.value = '';
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const { user: updated } = await api.updateProfile({
        fullName: fullName.trim(),
        avatarUrl,
        phone: phone.trim(),
        addressLine: addressLine.trim(),
        city: city.trim(),
        postalCode: postalCode.trim(),
        country: country.trim(),
        bio: bio.trim(),
      });
      onProfileUpdated(updated);
      setStatusMsg('Account profile saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setStatusMsg('Password updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not change password.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Account settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-md">
        <div className="panel-head">
          <div>
            <div className="panel-sub">{user.email}</div>
            <h2 className="panel-title">Account Settings</h2>
          </div>

          <div className="panel-head-actions">
            <button type="button" className="btn-secondary btn-sm" onClick={onLogout}>
              <LogOut size={14} />
              <span>Log out</span>
            </button>
            <button
              type="button"
              className="close-btn"
              onClick={onClose}
              aria-label="Close account settings"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="admin-toolbar">
          <div className="admin-tab-group" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'profile'}
              className={`tab-btn${tab === 'profile' ? ' active' : ''}`}
              onClick={() => {
                setTab('profile');
                setStatusMsg(null);
                setErrorMsg(null);
              }}
            >
              Profile &amp; Address
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'security'}
              className={`tab-btn${tab === 'security' ? ' active' : ''}`}
              onClick={() => {
                setTab('security');
                setStatusMsg(null);
                setErrorMsg(null);
              }}
            >
              Password
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'orders'}
              className={`tab-btn${tab === 'orders' ? ' active' : ''}`}
              onClick={() => {
                setTab('orders');
                setStatusMsg(null);
                setErrorMsg(null);
              }}
            >
              Orders ({orders.length})
            </button>
          </div>
        </div>

        <div className="panel-body panel-body-padded">
          {errorMsg && (
            <div className="alert-error" style={{ marginBottom: 14 }}>
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="alert-info" style={{ marginBottom: 14 }}>
              {statusMsg}
            </div>
          )}

          {tab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="settings-form-stack">
              <div className="avatar-editor-row">
                <UserAvatar avatarUrl={avatarUrl} name={fullName} size={64} />
                <div className="avatar-editor-actions">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handlePhotoUpload}
                  />
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera size={14} />
                    <span>Upload Photo</span>
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      onClick={() => setAvatarUrl(null)}
                    >
                      <Trash2 size={14} />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label className="form-label" htmlFor="acc-name">
                    Full Name
                  </label>
                  <input
                    id="acc-name"
                    className="form-input"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="acc-phone">
                    Phone Number
                  </label>
                  <input
                    id="acc-phone"
                    type="tel"
                    className="form-input"
                    placeholder="+1 (555) 234-5678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="acc-address">
                  Default Shipping Address
                </label>
                <input
                  id="acc-address"
                  className="form-input"
                  placeholder="Street address, apartment, or suite"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                />
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label className="form-label" htmlFor="acc-city">
                    City
                  </label>
                  <input
                    id="acc-city"
                    className="form-input"
                    placeholder="San Francisco"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="acc-postal">
                    Postal Code
                  </label>
                  <input
                    id="acc-postal"
                    className="form-input"
                    placeholder="94103"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="acc-country">
                  Country
                </label>
                <input
                  id="acc-country"
                  className="form-input"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="acc-bio">
                  Delivery Notes / Bio
                </label>
                <textarea
                  id="acc-bio"
                  className="form-input form-textarea"
                  placeholder="Optional delivery instructions or workspace notes"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <div>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          )}

          {tab === 'security' && (
            <form onSubmit={handlePasswordUpdate} className="settings-form-stack">
              <div className="form-field">
                <label className="form-label" htmlFor="sec-current">
                  Current Password
                </label>
                <input
                  id="sec-current"
                  type="password"
                  className="form-input"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="sec-new">
                  New Password
                </label>
                <input
                  id="sec-new"
                  type="password"
                  className="form-input"
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          )}

          {tab === 'orders' && (
            <div>
              {loadingOrders ? (
                <div className="profile-status">Loading orders...</div>
              ) : orders.length === 0 ? (
                <div className="orders-empty">
                  <Package size={28} strokeWidth={1.5} className="cart-empty-icon" />
                  <div className="cart-empty-title">No orders placed yet</div>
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
                        <span className="mono">
                          {formatMoney(order.totalCents, true)}
                        </span>
                        <span className="order-status">{order.status}</span>
                      </div>
                    </div>

                    <div className="order-body">
                      {order.items.map((item) => (
                        <div
                          key={`${order.id}-${item.productId}-${item.productSku}`}
                          className="order-item-row"
                        >
                          <img
                            src={item.productImage}
                            alt={item.productName}
                            className="order-item-img"
                          />
                          <div>
                            <div className="cart-row-name">{item.productName}</div>
                            <div className="mono panel-sub">
                              Qty {item.quantity} × {formatMoney(item.unitPriceCents)}
                            </div>
                          </div>
                          <div className="mono">
                            {formatMoney(item.unitPriceCents * item.quantity)}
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
          )}
        </div>
      </div>
    </div>
  );
}
