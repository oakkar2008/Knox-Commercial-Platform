import type { Brand } from '../types';

interface BrandsStripProps {
  brands: Brand[];
  selectedBrand: string;
  onSelectBrand: (brandSlug: string) => void;
}

export function BrandsStrip({
  brands,
  selectedBrand,
  onSelectBrand,
}: BrandsStripProps) {
  return (
    <section id="brands" className="section-block">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="eyebrow-tag">
              <span className="eyebrow-rule" />
              <span>Authorized Hardware Houses</span>
            </div>
            <h2 className="section-title">Shop by Brand</h2>
            <p className="section-subtitle">
              Select a manufacturer to filter the Knox catalog by engineering house.
            </p>
          </div>

          {selectedBrand !== 'all' && (
            <button
              type="button"
              className="btn-secondary"
              style={{ height: 38, padding: '0 14px', fontSize: 13 }}
              onClick={() => onSelectBrand('all')}
            >
              Show All Brands
            </button>
          )}
        </div>

        <div className="brands-grid">
          {brands.map((brand) => {
            const isActive = selectedBrand === brand.slug;
            return (
              <button
                key={brand.id}
                type="button"
                className={`brand-card${isActive ? ' active' : ''}`}
                onClick={() => onSelectBrand(isActive ? 'all' : brand.slug)}
              >
                <div>
                  <div className="brand-card-top">
                    <span className="brand-card-name">{brand.name}</span>
                    <span className="brand-card-count">{brand.productCount}</span>
                  </div>
                  <div className="brand-card-origin">
                    {brand.origin} · Est. {brand.foundedYear}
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
