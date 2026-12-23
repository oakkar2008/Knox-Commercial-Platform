import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  LogIn,
  Shield,
} from 'lucide-react';
import type { Brand, Product, User } from '../types';
import { usePreferences } from '../context/PreferencesContext';
import { InteractiveCanvas } from '../components/common/InteractiveCanvas';
import { UserAvatar } from '../components/common/UserAvatar';
import { KnoxMark } from '../components/layout/Header';

interface HomePageProps {
  featuredProducts: Product[];
  brands: Brand[];
  totalProductCount: number;
  user: User | null;
  authDrawerOpen: boolean;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
  onEnterStore: () => void;
  onEnterCategory: (category: string) => void;
  onEnterBrand: (brandSlug: string) => void;
  onInspectProductInStore: (product: Product) => void;
}

const QUICK_CATEGORIES = [
  'Input & Control',
  'Diagnostic Tools',
  'Power & Docks',
  'Audio & Optics',
];

export function HomePage({
  featuredProducts,
  brands,
  totalProductCount,
  user,
  authDrawerOpen,
  onOpenAuth,
  onOpenAccount,
  onOpenAdmin,
  onEnterStore,
  onEnterCategory,
  onEnterBrand,
  onInspectProductInStore,
}: HomePageProps) {
  const { interactiveEffects, formatMoney } = usePreferences();
  const showcaseItems = featuredProducts.slice(0, 4);
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  useEffect(() => {
    if (showcaseItems.length <= 1 || authDrawerOpen) return;
    const timer = window.setInterval(() => {
      setSpotlightIdx((prev) => (prev + 1) % showcaseItems.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [showcaseItems.length, authDrawerOpen]);

  const activeSpotlight = showcaseItems[spotlightIdx] ?? showcaseItems[0] ?? null;
  const brandCount = brands.length || 6;

  return (
    <div className={`home-full-stage${authDrawerOpen ? ' is-recessed' : ''}`}>
      <InteractiveCanvas enabled={interactiveEffects} />

      <header className="home-full-header">
        <div className="container home-full-nav">
          <div className="home-nav-left">
            <button
              type="button"
              className="logo-btn home-logo-light"
              onClick={onEnterStore}
              aria-label="Enter Knox Store"
            >
              <KnoxMark />
              <span className="knox-wordmark">Knox</span>
            </button>

            <nav className="home-cat-links" aria-label="Hardware departments">
              {QUICK_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  className="home-cat-link"
                  onClick={() => onEnterCategory(category)}
                >
                  {category}
                </button>
              ))}
            </nav>
          </div>

          <div className="home-nav-actions">
            <button
              type="button"
              className="home-ghost-btn"
              onClick={onEnterStore}
            >
              <span>Visit Store</span>
              <ArrowRight size={14} className="btn-arrow" />
            </button>

            {user ? (
              <>
                {user.role === 'admin' && (
                  <button
                    type="button"
                    className="home-ghost-btn"
                    onClick={onOpenAdmin}
                  >
                    <Shield size={14} />
                    <span>Admin</span>
                  </button>
                )}
                <button
                  type="button"
                  className="home-user-pill"
                  onClick={onOpenAccount}
                >
                  <UserAvatar
                    avatarUrl={user.avatarUrl}
                    name={user.fullName}
                    size={26}
                  />
                  <span>{user.fullName.split(' ')[0]}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="home-ghost-btn home-signup-link"
                  onClick={() => onOpenAuth('register')}
                >
                  Create account
                </button>
                <button
                  type="button"
                  className="home-login-cta"
                  onClick={() => onOpenAuth('login')}
                >
                  <LogIn size={15} />
                  <span>Log in</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="container home-full-main">
        <div className="home-hero-grid">
          <div className="home-hero-copy">
            <div className="home-kicker">KNOX COMMERCIAL STORE</div>
            <h1 className="home-showcase-title">
              Workspace hardware, studio audio, and bench tools in one store.
            </h1>
            <p className="home-showcase-desc">
              Explore {totalProductCount || 42} mechanical keyboards, GaN chargers,
              Thunderbolt docks, and electronics diagnostic instruments across{' '}
              {brandCount} independent hardware brands. Save your cart, track orders,
              or browse freely as a guest.
            </p>

            <div className="home-cta-row">
              <button
                type="button"
                className="home-primary-cta"
                onClick={onEnterStore}
              >
                <span>Explore Commercial Store</span>
                <ArrowRight size={16} className="btn-arrow" />
              </button>

              {user ? (
                <button
                  type="button"
                  className="home-secondary-cta"
                  onClick={onOpenAccount}
                >
                  <span>Account &amp; Orders</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="home-secondary-cta"
                  onClick={() => onOpenAuth('login')}
                >
                  <LogIn size={15} />
                  <span>Log in / Create Account</span>
                </button>
              )}
            </div>

            <dl className="home-metrics-strip">
              <div className="home-metric-item">
                <dt>Stocked Catalog</dt>
                <dd className="mono">{totalProductCount || 42} Tools</dd>
              </div>
              <div className="home-metric-item">
                <dt>Partner Makers</dt>
                <dd className="mono">{brandCount} Brands</dd>
              </div>
              <div className="home-metric-item">
                <dt>Dispatch Threshold</dt>
                <dd className="mono">$250+ Free</dd>
              </div>
              <div className="home-metric-item">
                <dt>Coverage</dt>
                <dd className="mono">2-Year Warranty</dd>
              </div>
            </dl>
          </div>

          {activeSpotlight && (
            <div className="home-spotlight-card">
              <div className="home-spotlight-top">
                <div className="home-spotlight-meta">
                  <span className="home-spotlight-maker">
                    {activeSpotlight.brand.name} · {activeSpotlight.brand.origin}
                  </span>
                  <span className="mono home-spotlight-sku">{activeSpotlight.sku}</span>
                </div>

                {showcaseItems.length > 1 && (
                  <div className="home-spotlight-controls">
                    <div className="home-spotlight-dots" role="tablist" aria-label="Featured tools">
                      {showcaseItems.map((item, idx) => (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={idx === spotlightIdx}
                          aria-label={`Show ${item.name}`}
                          className={`home-dot-btn${idx === spotlightIdx ? ' active' : ''}`}
                          onClick={() => setSpotlightIdx(idx)}
                        >
                          0{idx + 1}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="home-spot-arrow"
                      aria-label="Previous tool"
                      onClick={() =>
                        setSpotlightIdx(
                          (prev) => (prev - 1 + showcaseItems.length) % showcaseItems.length
                        )
                      }
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <button
                      type="button"
                      className="home-spot-arrow"
                      aria-label="Next tool"
                      onClick={() =>
                        setSpotlightIdx((prev) => (prev + 1) % showcaseItems.length)
                      }
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                key={activeSpotlight.id}
                className="home-spotlight-media"
                onClick={() => onInspectProductInStore(activeSpotlight)}
              >
                <img src={activeSpotlight.imageUrl} alt={activeSpotlight.name} />
                {activeSpotlight.badge && (
                  <span className="home-spotlight-badge">{activeSpotlight.badge}</span>
                )}
              </button>

              <div className="home-spotlight-foot">
                <div className="home-spotlight-info">
                  <div className="home-spotlight-cat">{activeSpotlight.category}</div>
                  <h2 className="home-spotlight-name">{activeSpotlight.name}</h2>
                  <p className="home-spotlight-summary">
                    {activeSpotlight.shortDescription}
                  </p>
                </div>

                <div className="home-spotlight-buy">
                  <span className="mono home-spotlight-price">
                    {formatMoney(activeSpotlight.priceCents)}
                  </span>
                  <button
                    type="button"
                    className="home-spotlight-btn"
                    onClick={() => onInspectProductInStore(activeSpotlight)}
                  >
                    <span>Inspect</span>
                    <ArrowRight size={14} className="btn-arrow" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {showcaseItems.length > 0 && (
          <section className="home-deck-section" aria-label="Featured hardware">
            <div className="home-deck-head">
              <span className="home-deck-label">Featured Bench &amp; Desk Hardware</span>
              <button
                type="button"
                className="home-deck-all"
                onClick={onEnterStore}
              >
                <span>View all {totalProductCount || 42} products</span>
                <ArrowRight size={13} className="btn-arrow" />
              </button>
            </div>

            <div className="home-preview-deck">
              {showcaseItems.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  className={`home-preview-card${idx === spotlightIdx ? ' is-selected' : ''}`}
                  onMouseEnter={() => setSpotlightIdx(idx)}
                  onClick={() => onInspectProductInStore(item)}
                >
                  <img src={item.imageUrl} alt={item.name} />
                  <div className="home-preview-card-body">
                    <div className="home-preview-brand">
                      <span>{item.brand.name}</span>
                      <span className="mono">{item.sku}</span>
                    </div>
                    <div className="home-preview-name">{item.name}</div>
                    <div className="home-preview-price">
                      {formatMoney(item.priceCents)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="home-full-footer">
        <div className="container home-makers-row">
          <div className="home-makers-list" aria-label="Partner hardware brands">
            {(brands.length > 0
              ? brands
              : [
                  { slug: 'keywork', name: 'Keywork', origin: 'Tokyo' },
                  { slug: 'benchcraft', name: 'Benchcraft', origin: 'Munich' },
                  { slug: 'voltline', name: 'Voltline', origin: 'Shenzhen' },
                  { slug: 'dockhaus', name: 'Dockhaus', origin: 'Berlin' },
                  { slug: 'soundcraft', name: 'Soundcraft', origin: 'London' },
                  { slug: 'coredrive', name: 'CoreDrive', origin: 'Taipei' },
                ]
            ).map((brand) => (
              <button
                key={brand.slug}
                type="button"
                className="home-maker-chip"
                onClick={() => onEnterBrand(brand.slug)}
              >
                <strong>{brand.name}</strong>
                <span>{brand.origin}</span>
              </button>
            ))}
          </div>

          <div className="home-copy-note">
            &copy; {new Date().getFullYear()} Knox Hardware
          </div>
        </div>
      </footer>
    </div>
  );
}
