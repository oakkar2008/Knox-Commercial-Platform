import { useEffect } from 'react';
import { Monitor, Moon, Sun, X } from 'lucide-react';
import {
  usePreferences,
  type CurrencyCode,
  type ThemeMode,
} from '../../context/PreferencesContext';

interface GeneralSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

const THEMES: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
];

const CURRENCIES: { code: CurrencyCode; label: string }[] = [
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
  { code: 'THB', label: 'THB (฿) — Thai Baht' },
  { code: 'MMK', label: 'MMK (Ks) — Myanmar Kyat' },
];

export function GeneralSettingsModal({ open, onClose }: GeneralSettingsModalProps) {
  const {
    theme,
    currency,
    compactCards,
    interactiveEffects,
    emailUpdates,
    setTheme,
    setCurrency,
    setCompactCards,
    setInteractiveEffects,
    setEmailUpdates,
  } = usePreferences();

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="General settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-sm">
        <div className="panel-head">
          <div>
            <div className="panel-sub">Preferences</div>
            <h2 className="panel-title">General Settings</h2>
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        <div className="panel-body panel-body-padded settings-form-stack">
          <div className="form-field">
            <span className="form-label">Appearance</span>
            <div className="theme-choice-grid">
              {THEMES.map((item) => {
                const Icon = item.icon;
                const active = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`theme-choice-btn${active ? ' active' : ''}`}
                    onClick={() => setTheme(item.id)}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="pref-currency">
              Display Currency
            </label>
            <select
              id="pref-currency"
              className="form-input"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="toggle-list">
            <label className="toggle-row">
              <div>
                <div className="toggle-title">Compact Product Grid</div>
                <div className="toggle-desc">Show denser cards to browse more items at once</div>
              </div>
              <input
                type="checkbox"
                checked={compactCards}
                onChange={(e) => setCompactCards(e.target.checked)}
              />
            </label>

            <label className="toggle-row">
              <div>
                <div className="toggle-title">Interactive Background Effects</div>
                <div className="toggle-desc">Enable live pointer trails on the Home page</div>
              </div>
              <input
                type="checkbox"
                checked={interactiveEffects}
                onChange={(e) => setInteractiveEffects(e.target.checked)}
              />
            </label>

            <label className="toggle-row">
              <div>
                <div className="toggle-title">Order Dispatch Notifications</div>
                <div className="toggle-desc">Receive shipping updates on placed orders</div>
              </div>
              <input
                type="checkbox"
                checked={emailUpdates}
                onChange={(e) => setEmailUpdates(e.target.checked)}
              />
            </label>
          </div>

          <button type="button" className="btn-primary btn-full" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
