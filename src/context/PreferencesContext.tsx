import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'THB' | 'MMK';

interface PreferencesState {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  currency: CurrencyCode;
  compactCards: boolean;
  interactiveEffects: boolean;
  emailUpdates: boolean;
  wishlistIds: number[];
  setTheme: (theme: ThemeMode) => void;
  setCurrency: (currency: CurrencyCode) => void;
  setCompactCards: (compact: boolean) => void;
  setInteractiveEffects: (enabled: boolean) => void;
  setEmailUpdates: (enabled: boolean) => void;
  toggleWishlist: (productId: number) => void;
  formatMoney: (usdCents: number, exact?: boolean) => string;
}

const PREFS_STORAGE_KEY = 'knox_prefs_v1';
const WISHLIST_STORAGE_KEY = 'knox_wishlist_v1';

const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { rate: number; symbol: string; locale: string; code: string; decimals: number }
> = {
  USD: { rate: 1, symbol: '$', locale: 'en-US', code: 'USD', decimals: 2 },
  EUR: { rate: 0.92, symbol: '€', locale: 'de-DE', code: 'EUR', decimals: 2 },
  GBP: { rate: 0.79, symbol: '£', locale: 'en-GB', code: 'GBP', decimals: 2 },
  THB: { rate: 34.5, symbol: '฿', locale: 'th-TH', code: 'THB', decimals: 0 },
  MMK: { rate: 4500, symbol: 'Ks ', locale: 'en-US', code: 'MMK', decimals: 0 },
};

const PreferencesContext = createContext<PreferencesState | null>(null);

function loadStoredPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function loadStoredWishlist(): number[] {
  try {
    const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(Number).filter((n) => n > 0) : [];
  } catch {
    return [];
  }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => loadStoredPrefs(), []);
  const [theme, setTheme] = useState<ThemeMode>(initial?.theme || 'light');
  const [currency, setCurrency] = useState<CurrencyCode>(initial?.currency || 'USD');
  const [compactCards, setCompactCards] = useState<boolean>(Boolean(initial?.compactCards));
  const [interactiveEffects, setInteractiveEffects] = useState<boolean>(
    initial?.interactiveEffects !== undefined ? Boolean(initial.interactiveEffects) : true
  );
  const [emailUpdates, setEmailUpdates] = useState<boolean>(
    initial?.emailUpdates !== undefined ? Boolean(initial.emailUpdates) : true
  );
  const [wishlistIds, setWishlistIds] = useState<number[]>(() => loadStoredWishlist());
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [resolvedTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({
          theme,
          currency,
          compactCards,
          interactiveEffects,
          emailUpdates,
        })
      );
    } catch {
      // ignore storage quota errors
    }
  }, [theme, currency, compactCards, interactiveEffects, emailUpdates]);

  const toggleWishlist = useCallback((productId: number) => {
    setWishlistIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      try {
        localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const formatMoney = useCallback(
    (usdCents: number, exact = false): string => {
      const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.USD;
      const converted = (usdCents / 100) * cfg.rate;

      if (currency === 'MMK') {
        const rounded = Math.round(converted / 100) * 100;
        return `${rounded.toLocaleString('en-US')} Ks`;
      }

      const minDigits =
        cfg.decimals === 0 ? 0 : exact || converted % 1 !== 0 ? cfg.decimals : 0;

      return new Intl.NumberFormat(cfg.locale, {
        style: 'currency',
        currency: cfg.code,
        minimumFractionDigits: minDigits,
        maximumFractionDigits: cfg.decimals,
      }).format(converted);
    },
    [currency]
  );

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      currency,
      compactCards,
      interactiveEffects,
      emailUpdates,
      wishlistIds,
      setTheme,
      setCurrency,
      setCompactCards,
      setInteractiveEffects,
      setEmailUpdates,
      toggleWishlist,
      formatMoney,
    }),
    [
      theme,
      resolvedTheme,
      currency,
      compactCards,
      interactiveEffects,
      emailUpdates,
      wishlistIds,
      toggleWishlist,
      formatMoney,
    ]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesState {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
