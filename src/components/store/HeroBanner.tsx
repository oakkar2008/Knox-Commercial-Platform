import { useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import type { Product } from '../../types';
import { usePreferences } from '../../context/PreferencesContext';

interface HeroBannerProps {
  featuredProducts: Product[];
  totalCount: number;
  onInspectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onFilterDeals: () => void;
}

export function HeroBanner({
  featuredProducts,
  totalCount,
  onInspectProduct,
  onQuickAdd,
  onFilterDeals,
}: HeroBannerProps) {
  const { formatMoney } = usePreferences();
  const [index, setIndex] = useState(0);
  const total = featuredProducts.length;
  const current = featuredProducts[index] ?? featuredProducts[0] ?? null;

  function prevItem() {
    if (total === 0) return;
    setIndex((i) => (i - 1 + total) % total);
  }

  function nextItem() {
    if (total === 0) return;
    setIndex((i) => (i + 1) % total);
  }

  return (
    <section className="hero">
      <div className="container">
        <div className="banner-shell">
          <div className="banner-copy">
            <div>
              <div className="banner-kicker">{totalCount} Curated Tech Tools</div>
              <h1 className="hero-title">Workspace &amp; Bench Hardware</h1>
              <p className="hero-text">
                Aluminum keyboards, GaN power hubs, Thunderbolt docks, studio monitors,
                and precision electronics diagnostics backed by a 2-year warranty.
              </p>

              <div className="hero-buttons">
                <a href="#catalog" className="btn-primary">
                  <span>Browse Catalog</span>
                  <ArrowRight size={15} className="btn-arrow" />
                </a>
                <button type="button" className="btn-secondary" onClick={onFilterDeals}>
                  View Sale Items
                </button>
              </div>
            </div>

            <div className="banner-perks">
              <span>Free shipping $250+</span>
              <span>·</span>
              <span>30-day returns</span>
              <span>·</span>
              <span>2-year warranty</span>
            </div>
          </div>

          {current && (
            <div className="banner-showcase">
              <div
                className="banner-media"
                onClick={() => onInspectProduct(current)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onInspectProduct(current);
                  }
                }}
              >
                <img key={current.id} src={current.imageUrl} alt={current.name} />
              </div>

              <div className="banner-product-bar">
                <div className="banner-product-meta">
                  <div className="banner-product-brand">
                    {current.brand.name} · {index + 1} / {total}
                  </div>
                  <h2 className="banner-product-name">{current.name}</h2>
                </div>

                <div className="banner-product-actions">
                  <span className="banner-price">{formatMoney(current.priceCents)}</span>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => onQuickAdd(current)}
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                  {total > 1 && (
                    <div className="banner-nav">
                      <button
                        type="button"
                        className="banner-arrow-btn"
                        onClick={prevItem}
                        aria-label="Previous featured product"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        className="banner-arrow-btn"
                        onClick={nextItem}
                        aria-label="Next featured product"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
