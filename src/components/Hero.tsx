import { useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import type { Product } from '../types';
import { formatPrice } from '../api/client';

interface HeroProps {
  featuredProducts: Product[];
  onInspectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onQuickTopic: (keyword: string) => void;
  onOpenFilters: () => void;
}

const QUICK_TOPICS = [
  { label: 'Keyboards', query: 'keyboard' },
  { label: 'GaN Power', query: 'GaN' },
  { label: 'Soldering', query: 'soldering' },
  { label: 'Headphones', query: 'headphones' },
  { label: 'Thunderbolt', query: 'thunderbolt' },
];

export function Hero({
  featuredProducts,
  onInspectProduct,
  onQuickAdd,
  onQuickTopic,
  onOpenFilters,
}: HeroProps) {
  const [index, setIndex] = useState(0);
  const current = featuredProducts[index] ?? featuredProducts[0] ?? null;

  return (
    <section className="hero">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-left">
            <span className="hero-pill">
              <span className="hero-pill-dot" />
              <span>2026 Hardware Lineup · Free Shipping $250+</span>
            </span>

            <h1 className="hero-title">
              Precision tools for{' '}
              <span className="hero-title-italic">modern</span> builders.
            </h1>

            <p className="hero-text">
              Engineered keyboards, GaN power gear, studio audio, and diagnostic tools
              from six independent tech brands.
            </p>

            <div className="hero-buttons">
              <a href="#catalog" className="btn-primary">
                <span>Explore Store</span>
                <ArrowRight size={16} className="btn-arrow" />
              </a>
              <button type="button" className="btn-secondary" onClick={onOpenFilters}>
                Filter by Brand
              </button>
            </div>

            <div className="hero-quick-tags">
              <span className="quick-tag-label">Popular:</span>
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic.label}
                  type="button"
                  className="quick-chip"
                  onClick={() => onQuickTopic(topic.query)}
                >
                  {topic.label}
                </button>
              ))}
            </div>
          </div>

          {current && (
            <div className="stage-card">
              <div
                className="stage-media"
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
                <span className="stage-float-tag">{current.brand.name}</span>
                <span className="stage-float-price">
                  {formatPrice(current.priceCents)}
                </span>
              </div>

              <div className="stage-info-row">
                <div>
                  <h2 className="stage-title">{current.name}</h2>
                  <div className="stage-sub">{current.shortDescription}</div>
                </div>
                <button
                  type="button"
                  className="stage-add-btn"
                  onClick={() => onQuickAdd(current)}
                >
                  <Plus size={15} />
                  <span>Add</span>
                </button>
              </div>

              <div className="stage-thumbs" role="tablist" aria-label="Featured tools">
                {featuredProducts.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    className={`stage-thumb-btn${i === index ? ' active' : ''}`}
                    onClick={() => setIndex(i)}
                  >
                    <img src={item.imageUrl} alt={item.name} />
                    <span className="stage-thumb-name">{item.brand.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
