import { useState } from 'react';
import { X } from 'lucide-react';
import type { User } from '../../types';
import { api, readGuestCart } from '../../api/client';
import { GoogleIcon, TelegramIcon } from './SocialIcons';

interface SocialAuthButtonsProps {
  mode: 'login' | 'register';
  rememberMe?: boolean;
  onAuthenticated: (user: User, isNewAccount: boolean) => void;
  onError: (message: string | null) => void;
}

export function SocialAuthButtons({
  mode,
  rememberMe = true,
  onAuthenticated,
  onError,
}: SocialAuthButtonsProps) {
  const [activeProvider, setActiveProvider] = useState<'google' | 'telegram' | null>(null);
  const [googleEmail, setGoogleEmail] = useState('');
  const [googleName, setGoogleName] = useState('');
  const [telegramHandle, setTelegramHandle] = useState('');
  const [telegramName, setTelegramName] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleGoogleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onError(null);
    setBusy(true);
    try {
      const guestCart = readGuestCart();
      const res = await api.oauthGoogle({
        email: googleEmail.trim(),
        fullName: googleName.trim(),
        rememberMe,
        guestCart,
      });
      setActiveProvider(null);
      onAuthenticated(res.user, res.isNewAccount);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleTelegramSubmit(e: React.FormEvent) {
    e.preventDefault();
    onError(null);
    setBusy(true);
    try {
      const guestCart = readGuestCart();
      const res = await api.oauthTelegram({
        telegramUsername: telegramHandle.trim().replace(/^@+/, ''),
        fullName: telegramName.trim(),
        rememberMe,
        guestCart,
      });
      setActiveProvider(null);
      onAuthenticated(res.user, res.isNewAccount);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Telegram sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  const actionVerb = mode === 'register' ? 'Sign up with' : 'Continue with';

  return (
    <div className="social-auth-block">
      <div className="social-btn-grid">
        <button
          type="button"
          aria-label={`${actionVerb} Google`}
          className={`social-provider-btn${activeProvider === 'google' ? ' active' : ''}`}
          onClick={() => {
            onError(null);
            setActiveProvider((prev) => (prev === 'google' ? null : 'google'));
          }}
        >
          <GoogleIcon size={17} />
          <span>Google</span>
        </button>

        <button
          type="button"
          aria-label={`${actionVerb} Telegram`}
          className={`social-provider-btn${activeProvider === 'telegram' ? ' active' : ''}`}
          onClick={() => {
            onError(null);
            setActiveProvider((prev) => (prev === 'telegram' ? null : 'telegram'));
          }}
        >
          <TelegramIcon size={17} />
          <span>Telegram</span>
        </button>
      </div>

      {activeProvider === 'google' && (
        <form onSubmit={handleGoogleSubmit} className="social-connect-sheet">
          <div className="social-sheet-head">
            <span className="social-sheet-title">
              <GoogleIcon size={15} />
              <span>Continue with Google</span>
            </span>
            <button
              type="button"
              className="icon-btn-plain"
              onClick={() => setActiveProvider(null)}
              aria-label="Close Google prompt"
            >
              <X size={14} />
            </button>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label" htmlFor="oauth-google-email">
                Gmail Address
              </label>
              <input
                id="oauth-google-email"
                type="email"
                className="form-input"
                required
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="name@gmail.com"
              />
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="oauth-google-name">
                Name
              </label>
              <input
                id="oauth-google-name"
                type="text"
                className="form-input"
                required
                minLength={2}
                value={googleName}
                onChange={(e) => setGoogleName(e.target.value)}
                placeholder="Your name"
              />
            </div>
          </div>

          <button type="submit" className="btn-primary btn-sm btn-full" disabled={busy}>
            {busy ? 'Signing in...' : 'Continue'}
          </button>
        </form>
      )}

      {activeProvider === 'telegram' && (
        <form onSubmit={handleTelegramSubmit} className="social-connect-sheet">
          <div className="social-sheet-head">
            <span className="social-sheet-title">
              <TelegramIcon size={15} />
              <span>Continue with Telegram</span>
            </span>
            <button
              type="button"
              className="icon-btn-plain"
              onClick={() => setActiveProvider(null)}
              aria-label="Close Telegram prompt"
            >
              <X size={14} />
            </button>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label className="form-label" htmlFor="oauth-tg-handle">
                Username
              </label>
              <div className="tg-input-wrap">
                <span className="tg-at-prefix">@</span>
                <input
                  id="oauth-tg-handle"
                  type="text"
                  className="form-input tg-input"
                  required
                  minLength={3}
                  maxLength={32}
                  value={telegramHandle}
                  onChange={(e) => setTelegramHandle(e.target.value.replace(/^@+/, ''))}
                  placeholder="username"
                />
              </div>
            </div>
            <div className="form-field">
              <label className="form-label" htmlFor="oauth-tg-name">
                Name
              </label>
              <input
                id="oauth-tg-name"
                type="text"
                className="form-input"
                required
                minLength={2}
                value={telegramName}
                onChange={(e) => setTelegramName(e.target.value)}
                placeholder="Your name"
              />
            </div>
          </div>

          <button type="submit" className="btn-primary btn-sm btn-full" disabled={busy}>
            {busy ? 'Signing in...' : 'Continue'}
          </button>
        </form>
      )}
    </div>
  );
}
