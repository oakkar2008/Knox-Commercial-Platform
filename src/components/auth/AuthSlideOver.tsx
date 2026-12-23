import { useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, X } from 'lucide-react';
import type { User } from '../../types';
import { api, readGuestCart } from '../../api/client';
import { KnoxMark } from '../layout/Header';
import { SocialAuthButtons } from './SocialAuthButtons';

interface AuthSlideOverProps {
  open: boolean;
  initialMode?: 'login' | 'register';
  showGuestAction?: boolean;
  onClose: () => void;
  onAuthenticated: (user: User, isNewAccount: boolean) => void;
  onBrowseAsGuest: () => void;
}

export function AuthSlideOver({
  open,
  initialMode = 'login',
  showGuestAction = true,
  onClose,
  onAuthenticated,
  onBrowseAsGuest,
}: AuthSlideOverProps) {
  const [rendered, setRendered] = useState(open);
  const [entered, setEntered] = useState(false);

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
      setRendered(true);
      const frame = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setEntered(true));
      });
      return () => window.cancelAnimationFrame(frame);
    }

    setEntered(false);
    const timer = window.setTimeout(() => setRendered(false), 300);
    return () => window.clearTimeout(timer);
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!rendered) return null;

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
        setPassword('');
        onAuthenticated(created, true);
      } else {
        const { user: loggedIn } = await api.login({
          email,
          password,
          rememberMe,
          guestCart,
        });
        setPassword('');
        onAuthenticated(loggedIn, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className={`slideover-backdrop${entered ? ' is-open' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'login' ? 'Log in to Knox' : 'Create Knox account'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className={`auth-slideover-panel${entered ? ' is-open' : ''}`}>
        <div className="auth-slideover-top">
          <div className="logo-btn">
            <KnoxMark />
            <span className="knox-wordmark">Knox</span>
          </div>

          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close login drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="auth-slideover-body">
          <div className="auth-slideover-intro">
            <h2 className="home-welcome-title">
              {mode === 'login' ? 'Welcome! Log in here.' : 'Create your account.'}
            </h2>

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
          </div>

          {error && (
            <div className="alert-error" style={{ marginBottom: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="home-form">
            {mode === 'register' && (
              <div className="form-field">
                <label className="form-label" htmlFor="drawer-fullname">
                  Full name *
                </label>
                <input
                  id="drawer-fullname"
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
              <label className="form-label" htmlFor="drawer-email">
                Enter email *
              </label>
              <input
                id="drawer-email"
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
              <label className="form-label" htmlFor="drawer-password">
                Enter password *
              </label>
              <div className="password-wrap">
                <input
                  id="drawer-password"
                  type={showPassword ? 'text' : 'password'}
                  className="home-input"
                  style={{ paddingRight: 42 }}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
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

            <button type="submit" className="home-submit-btn" disabled={submitting}>
              {submitting
                ? mode === 'login'
                  ? 'Logging in...'
                  : 'Creating account...'
                : mode === 'login'
                ? 'Log in'
                : 'Create account'}
            </button>
          </form>

          <div className="home-divider">or continue with</div>

          <SocialAuthButtons
            mode={mode}
            rememberMe={rememberMe}
            onAuthenticated={onAuthenticated}
            onError={setError}
          />

          {showGuestAction && (
            <div className="auth-slideover-guest">
              <button
                type="button"
                className="home-guest-btn"
                onClick={onBrowseAsGuest}
              >
                <span>Browse Commercial Store without logging in</span>
                <ArrowRight size={15} className="btn-arrow" />
              </button>
            </div>
          )}
        </div>

        <div className="auth-slideover-foot">
          <span>You can also link Google or Telegram later in Account Settings.</span>
        </div>
      </aside>
    </div>
  );
}
