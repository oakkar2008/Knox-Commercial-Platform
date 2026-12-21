import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import type { Product } from '../types';
import { formatPrice } from '../lib/api';

interface HeroSectionProps {
  featuredProducts: Product[];
  onInspectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  brandCount: number;
  productCount: number;
}

export function HeroSection({
  featuredProducts,
  onInspectProduct,
  onQuickAdd,
  brandCount,
  productCount,
}: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const spotlight = featuredProducts[activeIndex] ?? featuredProducts[0] ?? null;

  return (
    <section className="hero-section">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-copy-panel">
            <div>
              <div className="eyebrow-tag">
                <span className="eyebrow-rule" />
                <span>Knox Commercial Archive // 2026</span>
              </div>
              <h1 className="hero-title">
                Precision tech tools engineered to endure.
              </h1>
              <p className="hero-description">
                Knox curates calibrated instruments, machined input devices, GaN power
                systems, and studio hardware from six independent engineering brands.
                Every unit ships verified, serialized, and ready for real work.
              </p>

              <div className="hero-cta-row">
                <a href="#catalog" className="btn-primary">
                  <span>Explore Catalog</span>
                  <ArrowRight size={16} />
                </a>
                <a href="#brands" className="btn-secondary">
                  Browse Brands
                </a>
              </div>
            </div>

            <div className="hero-metrics">
              <div>
                <div className="metric-value">{String(brandCount).padStart(2, '0')}</div>
                <div className="metric-label">Curated Brands</div>
              </div>
              <div>
                <div className="metric-value">{String(productCount).padStart(2, '0')}</div>
                <div className="metric-label">Precision Tools</div>
              </div>
              <div>
                <div className="metric-value">48H</div>
                <div className="metric-label">Insured Dispatch</div>
              </div>
            </div>
          </div>

          {spotlight && (
            <div className="hero-spotlight">
              <div className="spotlight-topbar">
                <span className="spotlight-label">
                  Flagship Selection · {spotlight.brand.origin}
                </span>
                <div className="spotlight-tabs" role="tablist" aria-label="Featured tools">
                  {featuredProducts.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeIndex}
                      className={`spotlight-tab-btn${idx === activeIndex ? ' active' : ''}`}
                      onClick={() => setActiveIndex(idx)}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </button>
                  ))}
                </div>
              </div>

              <div
                className="spotlight-media"
                onClick={() => onInspectProduct(spotlight)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onInspectProduct(spotlight);
                  }
                }}
              >
                <img src={spotlight.imageUrl} alt={spotlight.name} />
                <span className="spotlight-sku-tag">{spotlight.sku}</span>
              </div>

              <div className="spotlight-footer">
                <div>
                  <div className="spotlight-brand">
                    {spotlight.brand.name} · {spotlight.category}
                  </div>
                  <h2 className="spotlight-name">{spotlight.name}</h2>
                </div>

                <div className="spotlight-actions">
                  <div className="spotlight-price">
                    {formatPrice(spotlight.priceCents)}
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ height: 40, padding: '0 14px', fontSize: 13 }}
                    onClick={() => onInspectProduct(spotlight)}
                  >
                    Specs
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ height: 40, padding: '0 14px', fontSize: 13 }}
                    onClick={() => onQuickAdd(spotlight)}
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
