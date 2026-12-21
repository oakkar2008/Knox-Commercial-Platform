import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import type { Product } from '../types';
import { formatPrice } from '../api/client';

interface HeroProps {
  featuredProducts: Product[];
  onInspectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  brandCount: number;
  productCount: number;
}

export function Hero({
  featuredProducts,
  onInspectProduct,
  onQuickAdd,
  brandCount,
  productCount,
}: HeroProps) {
  const [index, setIndex] = useState(0);
  const current = featuredProducts[index] ?? featuredProducts[0] ?? null;

  return (
    <section className="hero">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-card">
            <div>
              <div className="section-label">
                <span className="section-label-line" />
                <span>Knox Store</span>
              </div>
              <h1 className="hero-title">Tech tools built for daily work.</h1>
              <p className="hero-text">
                Shop mechanical keyboards, GaN power stations, Thunderbolt docks, studio
                audio gear, and precision repair tools from trusted hardware brands.
              </p>

              <div className="hero-buttons">
                <a href="#catalog" className="btn-primary">
                  <span>Shop Products</span>
                  <ArrowRight size={16} />
                </a>
                <a href="#brands" className="btn-secondary">
                  Browse Brands
                </a>
              </div>
            </div>

            <div className="hero-stats">
              <div>
                <div className="stat-value">{String(brandCount).padStart(2, '0')}</div>
                <div className="stat-label">Brands</div>
              </div>
              <div>
                <div className="stat-value">{String(productCount).padStart(2, '0')}</div>
                <div className="stat-label">Tech Tools</div>
              </div>
              <div>
                <div className="stat-value">48H</div>
                <div className="stat-label">Fast Shipping</div>
              </div>
            </div>
          </div>

          {current && (
            <div className="spotlight">
              <div className="spotlight-head">
                <span className="spotlight-label">
                  Featured · {current.brand.origin}
                </span>
                <div className="spotlight-tabs" role="tablist" aria-label="Featured items">
                  {featuredProducts.map((item, i) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={i === index}
                      className={`spotlight-tab${i === index ? ' active' : ''}`}
                      onClick={() => setIndex(i)}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="spotlight-media"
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
                <img src={current.imageUrl} alt={current.name} />
                <span className="spotlight-sku">{current.sku}</span>
              </div>

              <div className="spotlight-foot">
                <div>
                  <div className="spotlight-brand">
                    {current.brand.name} · {current.category}
                  </div>
                  <h2 className="spotlight-title">{current.name}</h2>
                </div>

                <div className="spotlight-actions">
                  <div className="spotlight-price">{formatPrice(current.priceCents)}</div>
                  <button
                    type="button"
                    className="btn-secondary btn-sm"
                    onClick={() => onInspectProduct(current)}
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={() => onQuickAdd(current)}
                  >
                    <Plus size={15} />
                    <span>Add</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
