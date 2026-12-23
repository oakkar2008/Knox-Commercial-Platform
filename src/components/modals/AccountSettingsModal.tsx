import { useEffect, useRef, useState } from 'react';
import { Camera, Check, Link2, LogOut, Package, Trash2, Unlink, X } from 'lucide-react';
import type { Order, User } from '../../types';
import { api } from '../../api/client';
import { usePreferences } from '../../context/PreferencesContext';
import { GoogleIcon, TelegramIcon } from '../auth/ProviderIcons';
import { UserAvatar, resizeAvatarImage } from '../common/UserAvatar';

export type AccountSettingsTab = 'profile' | 'connections' | 'security' | 'orders';

interface AccountSettingsModalProps {
  open: boolean;
  initialTab?: AccountSettingsTab;
  user: User | null;
  onClose: () => void;
  onLogout: () => Promise<void> | void;
  onProfileUpdated: (user: User, toastMessage?: string) => void;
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
  const [tab, setTab] = useState<AccountSettingsTab>(initialTab);

  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');
  const [bio, setBio] = useState('');

  const [linkPrompt, setLinkPrompt] = useState<'google' | 'telegram' | null>(null);
  const [googleInput, setGoogleInput] = useState('');
  const [telegramInput, setTelegramInput] = useState('');
  const [linkingProvider, setLinkingProvider] = useState<'google' | 'telegram' | null>(null);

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
    setGoogleInput(
      user.googleEmail || (user.email.endsWith('.local') ? '' : user.email)
    );
    setTelegramInput(user.telegramUsername || '');
    setLinkPrompt(null);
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

  const requiresCurrentPassword = (user.authProvider || 'email') === 'email';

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
      onProfileUpdated(updated, 'Account profile saved.');
      setStatusMsg('Account profile saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  }

  async function handleConnectGoogle(e: React.FormEvent) {
    e.preventDefault();
    setLinkingProvider('google');
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const { user: updated } = await api.linkSocialAccount({
        provider: 'google',
        email: googleInput.trim(),
      });
      setLinkPrompt(null);
      onProfileUpdated(updated, 'Google account connected.');
      setStatusMsg('Google account connected.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not connect Google.');
    } finally {
      setLinkingProvider(null);
    }
  }

  async function handleConnectTelegram(e: React.FormEvent) {
    e.preventDefault();
    setLinkingProvider('telegram');
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const cleanHandle = telegramInput.trim().replace(/^@+/, '');
      const { user: updated } = await api.linkSocialAccount({
        provider: 'telegram',
        telegramUsername: cleanHandle,
      });
      setLinkPrompt(null);
      onProfileUpdated(updated, `Telegram @${cleanHandle} connected.`);
      setStatusMsg(`Telegram @${cleanHandle} connected.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not connect Telegram.');
    } finally {
      setLinkingProvider(null);
    }
  }

  async function handleDisconnectProvider(provider: 'google' | 'telegram') {
    setLinkingProvider(provider);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const { user: updated } = await api.unlinkSocialAccount(provider);
      const label = provider === 'google' ? 'Google' : 'Telegram';
      onProfileUpdated(updated, `${label} disconnected.`);
      setStatusMsg(`${label} disconnected from your account.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not disconnect account.');
    } finally {
      setLinkingProvider(null);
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
      onProfileUpdated({ ...user!, authProvider: 'email' }, 'Password updated.');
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
              aria-selected={tab === 'connections'}
              className={`tab-btn${tab === 'connections' ? ' active' : ''}`}
              onClick={() => {
                setTab('connections');
                setStatusMsg(null);
                setErrorMsg(null);
              }}
            >
              Connected Accounts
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

          {tab === 'connections' && (
            <div className="connections-stack">
              <p className="connections-intro">
                Link your Google or Telegram account to log in with one click while
                keeping your saved cart and order history under a single Knox profile.
              </p>

              <div className="connection-card">
                <div className="connection-row">
                  <div className="connection-left">
                    <span className="connection-icon-box">
                      <GoogleIcon size={20} />
                    </span>
                    <div>
                      <div className="connection-title-line">
                        <strong>Google</strong>
                        {user.googleLinked ? (
                          <span className="conn-status-pill linked">
                            <Check size={11} />
                            <span>Connected</span>
                          </span>
                        ) : (
                          <span className="conn-status-pill">Not linked</span>
                        )}
                      </div>
                      <div className="connection-sub">
                        {user.googleLinked
                          ? `Signed in via ${user.googleEmail || user.email}`
                          : 'Connect a Gmail address for one-click Google login.'}
                      </div>
                    </div>
                  </div>

                  {user.googleLinked ? (
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      disabled={linkingProvider === 'google'}
                      onClick={() => handleDisconnectProvider('google')}
                    >
                      <Unlink size={13} />
                      <span>
                        {linkingProvider === 'google' ? 'Removing...' : 'Disconnect'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => {
                        setErrorMsg(null);
                        setLinkPrompt((p) => (p === 'google' ? null : 'google'));
                      }}
                    >
                      <Link2 size={13} />
                      <span>Connect Google</span>
                    </button>
                  )}
                </div>

                {linkPrompt === 'google' && !user.googleLinked && (
                  <form onSubmit={handleConnectGoogle} className="connection-inline-form">
                    <input
                      type="email"
                      className="form-input"
                      required
                      value={googleInput}
                      onChange={(e) => setGoogleInput(e.target.value)}
                      placeholder="your.name@gmail.com"
                      aria-label="Google email address"
                    />
                    <button
                      type="submit"
                      className="btn-primary btn-sm"
                      disabled={linkingProvider === 'google'}
                    >
                      {linkingProvider === 'google' ? 'Linking...' : 'Link Account'}
                    </button>
                  </form>
                )}
              </div>

              <div className="connection-card">
                <div className="connection-row">
                  <div className="connection-left">
                    <span className="connection-icon-box">
                      <TelegramIcon size={20} />
                    </span>
                    <div>
                      <div className="connection-title-line">
                        <strong>Telegram</strong>
                        {user.telegramLinked ? (
                          <span className="conn-status-pill linked">
                            <Check size={11} />
                            <span>Connected</span>
                          </span>
                        ) : (
                          <span className="conn-status-pill">Not linked</span>
                        )}
                      </div>
                      <div className="connection-sub">
                        {user.telegramLinked
                          ? `Linked to @${user.telegramUsername}`
                          : 'Connect your Telegram @username for instant login.'}
                      </div>
                    </div>
                  </div>

                  {user.telegramLinked ? (
                    <button
                      type="button"
                      className="btn-secondary btn-sm"
                      disabled={linkingProvider === 'telegram'}
                      onClick={() => handleDisconnectProvider('telegram')}
                    >
                      <Unlink size={13} />
                      <span>
                        {linkingProvider === 'telegram' ? 'Removing...' : 'Disconnect'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      onClick={() => {
                        setErrorMsg(null);
                        setLinkPrompt((p) => (p === 'telegram' ? null : 'telegram'));
                      }}
                    >
                      <Link2 size={13} />
                      <span>Connect Telegram</span>
                    </button>
                  )}
                </div>

                {linkPrompt === 'telegram' && !user.telegramLinked && (
                  <form
                    onSubmit={handleConnectTelegram}
                    className="connection-inline-form"
                  >
                    <div className="tg-input-wrap" style={{ flex: 1 }}>
                      <span className="tg-at-prefix">@</span>
                      <input
                        type="text"
                        className="form-input tg-input"
                        required
                        minLength={3}
                        maxLength={32}
                        value={telegramInput}
                        onChange={(e) =>
                          setTelegramInput(e.target.value.replace(/^@+/, ''))
                        }
                        placeholder="telegram_username"
                        aria-label="Telegram username"
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn-primary btn-sm"
                      disabled={linkingProvider === 'telegram'}
                    >
                      {linkingProvider === 'telegram' ? 'Linking...' : 'Link Handle'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {tab === 'security' && (
            <form onSubmit={handlePasswordUpdate} className="settings-form-stack">
              {requiresCurrentPassword ? (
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
              ) : (
                <div className="alert-info">
                  You signed in with {user.authProvider}. Set a password below if you
                  also want to log in directly with your email address.
                </div>
              )}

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
                  {saving
                    ? 'Updating...'
                    : requiresCurrentPassword
                    ? 'Update Password'
                    : 'Set Password'}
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
