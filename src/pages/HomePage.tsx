import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Sparkles } from 'lucide-react';
import type { Product, User } from '../types';
import { api, readGuestCart } from '../api/client';
import { usePreferences } from '../context/PreferencesContext';
import { InteractiveCanvas } from '../components/common/InteractiveCanvas';
import { KnoxMark } from '../components/layout/Header';

interface HomePageProps {
  featuredProducts: Product[];
  totalProductCount: number;
  user: User | null;
  onAuthenticated: (user: User, isNewAccount: boolean) => void;
  onEnterStore: () => void;
  onInspectProductInStore: (product: Product) => void;
}

export function HomePage({
  featuredProducts,
  totalProductCount,
  user,
  onAuthenticated,
  onEnterStore,
  onInspectProductInStore,
}: HomePageProps) {
  const { interactiveEffects, formatMoney } = usePreferences();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewItems = featuredProducts.slice(0, 3);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const guestCart = readGuestCart();
      if (mode === 'register') {
        const { user: created } = await api.register({
          fullName,
          email,
          password,
          rememberMe,
          guestCart,
        });
        onAuthenticated(created, true);
      } else {
        const { user: loggedIn } = await api.login({
          email,
          password,
          rememberMe,
          guestCart,
        });
        onAuthenticated(loggedIn, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="home-portal">
      <section className="home-auth-side">
        <div className="home-top-nav">
          <button
            type="button"
            className="logo-btn"
            onClick={onEnterStore}
            aria-label="Enter Knox Store"
          >
            <KnoxMark />
            <span className="knox-wordmark">Knox</span>
          </button>

          <button type="button" className="home-skip-top" onClick={onEnterStore}>
            <span>Visit Store</span>
            <ArrowRight size={14} />
          </button>
        </div>

        <div className="home-auth-box">
          {user ? (
            <div>
              <h1 className="home-welcome-title">
                Welcome back, {user.fullName.split(' ')[0]}.
              </h1>
              <p className="home-switch-line">
                You are logged in as <strong>{user.email}</strong>. Ready to browse the
                catalog or manage your orders?
              </p>
              <button
                type="button"
                className="home-submit-btn"
                onClick={onEnterStore}
              >
                Continue to Knox Store
              </button>
            </div>
          ) : (
            <>
              <h1 className="home-welcome-title">
                {mode === 'login' ? 'Welcome! Log in here.' : 'Create your account.'}
              </h1>

              <p className="home-switch-line">
                {mode === 'login' ? (
                  <>
                    Haven&apos;t signed up?{' '}
                    <button
                      type="button"
                      className="home-inline-link"
                      onClick={() => {
                        setMode('register');
                        setError(null);
                      }}
                    >
                      Create an account
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{' '}
                    <button
                      type="button"
                      className="home-inline-link"
                      onClick={() => {
                        setMode('login');
                        setError(null);
                      }}
                    >
                      Log in
                    </button>
                  </>
                )}
              </p>

              <form onSubmit={handleSubmit} className="home-form">
                {error && <div className="alert-error">{error}</div>}

                {mode === 'register' && (
                  <div className="form-field">
                    <label className="form-label" htmlFor="home-fullname">
                      Full name *
                    </label>
                    <input
                      id="home-fullname"
                      type="text"
                      className="home-input"
                      required
                      minLength={2}
                      placeholder="Alex Mercer"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                )}

                <div className="form-field">
                  <label className="form-label" htmlFor="home-email">
                    Enter email *
                  </label>
                  <input
                    id="home-email"
                    type="email"
                    className="home-input"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="home-password">
                    Enter password *
                  </label>
                  <div className="password-wrap">
                    <input
                      id="home-password"
                      type={showPassword ? 'text' : 'password'}
                      className="home-input"
                      style={{ paddingRight: 42 }}
                      required
                      minLength={mode === 'register' ? 8 : 1}
                      autoComplete={
                        mode === 'register' ? 'new-password' : 'current-password'
                      }
                      placeholder={
                        mode === 'register' ? 'At least 8 characters' : 'Your password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="icon-btn-plain password-toggle"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div className="home-remember-row">
                  <label className="home-checkbox-label">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                    />
                    <span>Remember me</span>
                  </label>

                  {mode === 'login' && (
                    <button
                      type="button"
                      className="fill-test-btn"
                      onClick={() => {
                        setEmail('admin@knox-store.com');
                        setPassword('AdminKnox2026!');
                        setError(null);
                      }}
                    >
                      Demo admin
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="home-submit-btn"
                  disabled={submitting}
                >
                  {submitting
                    ? mode === 'login'
                      ? 'Logging in...'
                      : 'Creating account...'
                    : mode === 'login'
                    ? 'Log in'
                    : 'Create account'}
                </button>
              </form>

              <div className="home-divider">or</div>

              <button
                type="button"
                className="home-guest-btn"
                onClick={onEnterStore}
              >
                <span>Browse Commercial Store without logging in</span>
                <ArrowRight size={15} className="btn-arrow" />
              </button>
            </>
          )}
        </div>

        <div className="home-auth-foot">&copy; {new Date().getFullYear()} Knox Hardware</div>
      </section>

      <section className="home-showcase-side">
        <InteractiveCanvas enabled={interactiveEffects} />

        <div className="home-showcase-content">
          <div className="home-kicker">KNOX COMMERCIAL STORE</div>
          <h2 className="home-showcase-title">
            Workspace hardware, studio audio, and bench tools in one store.
          </h2>
          <p className="home-showcase-desc">
            Explore {totalProductCount || 42} mechanical keyboards, GaN chargers,
            Thunderbolt docks, and electronics diagnostic instruments across six
            independent hardware brands. Save your cart, track orders, or browse freely
            as a guest.
          </p>

          <div className="home-canvas-hint">
            <Sparkles size={13} />
            <span>Move or drag across the background to interact</span>
          </div>
        </div>

        {previewItems.length > 0 && (
          <div className="home-preview-deck">
            {previewItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className="home-preview-card"
                onClick={() => onInspectProductInStore(item)}
              >
                <img src={item.imageUrl} alt={item.name} />
                <div>
                  <div className="home-preview-brand">{item.brand.name}</div>
                  <div className="home-preview-name">{item.name}</div>
                  <div className="home-preview-price">
                    {formatMoney(item.priceCents)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
