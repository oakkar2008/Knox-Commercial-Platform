import type { Brand } from '../types';

interface BrandListProps {
  brands: Brand[];
  selectedBrand: string;
  onSelectBrand: (slug: string) => void;
}

export function BrandList({ brands, selectedBrand, onSelectBrand }: BrandListProps) {
  return (
    <section id="brands" className="section">
      <div className="container">
        <div className="section-head">
          <div>
            <div className="section-label">
              <span className="section-label-line" />
              <span>Partner Brands</span>
            </div>
            <h2 className="section-title">Shop by Brand</h2>
            <p className="section-desc">
              Pick a brand below to filter the store catalog.
            </p>
          </div>

          {selectedBrand !== 'all' && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => onSelectBrand('all')}
            >
              Show All Brands
            </button>
          )}
        </div>

        <div className="brands-grid">
          {brands.map((brand) => {
            const active = selectedBrand === brand.slug;
            return (
              <button
                key={brand.id}
                type="button"
                className={`brand-card${active ? ' active' : ''}`}
                onClick={() => onSelectBrand(active ? 'all' : brand.slug)}
              >
                <div>
                  <div className="brand-card-head">
                    <span className="brand-card-name">{brand.name}</span>
                    <span className="brand-card-count">{brand.productCount}</span>
                  </div>
                  <div className="brand-card-origin">
                    {brand.origin} · {brand.foundedYear}
                  </div>
                </div>
                <div className="brand-card-specialty">{brand.specialty}</div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
