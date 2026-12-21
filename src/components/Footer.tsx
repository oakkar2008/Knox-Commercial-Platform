import type { Brand, CategorySummary } from '../types';

interface FooterProps {
  brands: Brand[];
  categories: CategorySummary[];
  onSelectBrand: (slug: string) => void;
  onSelectCategory: (category: string) => void;
}

export function Footer({
  brands,
  categories,
  onSelectBrand,
  onSelectCategory,
}: FooterProps) {
  return (
    <>
      <section id="standards" className="section-block">
        <div className="container">
          <div className="section-header">
            <div>
              <div className="eyebrow-tag">
                <span className="eyebrow-rule" />
                <span>The Knox Standard</span>
              </div>
              <h2 className="section-title">Built for Professionals &amp; Builders</h2>
            </div>
          </div>

          <div className="standards-grid">
            <div className="standard-card">
              <div className="standard-index">01 // AUTHENTICITY</div>
              <h3>Direct Brand Provenance</h3>
              <p>
                Every instrument on Knox is sourced directly from the engineering house
                with verified serial numbers and full factory documentation.
              </p>
            </div>
            <div className="standard-card">
              <div className="standard-index">02 // CALIBRATION</div>
              <h3>Bench-Tested Tolerance</h3>
              <p>
                Diagnostic tools, soldering stations, and studio monitors undergo strict
                quality verification prior to dispatch.
              </p>
            </div>
            <div className="standard-card">
              <div className="standard-index">03 // COVERAGE</div>
              <h3>2-Year Direct Replacement</h3>
              <p>
                Hardware faults are replaced swiftly without third-party repair queues so
                your studio or lab never stalls.
              </p>
            </div>
            <div className="standard-card">
              <div className="standard-index">04 // LOGISTICS</div>
              <h3>Global Insured Dispatch</h3>
              <p>
                Orders ship within 48 hours in high-density protective packaging with
                complimentary insured shipping above $250.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="brand-monogram" style={{ width: 30, height: 30, fontSize: 16 }}>
                  K
                </span>
                <span className="knox-wordmark" style={{ fontSize: 20 }}>
                  KNOX
                </span>
              </div>
              <p
                style={{
                  marginTop: 14,
                  fontSize: 13.5,
                  color: '#4a4a54',
                  maxWidth: '38ch',
                  lineHeight: 1.6,
                }}
              >
                Commercial storefront for precision tech tools, studio hardware, and
                engineered workstation accessories from independent global brands.
              </p>
            </div>

            <div>
              <h3 className="footer-heading">Categories</h3>
              <ul className="footer-list">
                <li>
                  <button
                    type="button"
                    className="footer-link"
                    onClick={() => onSelectCategory('All')}
                  >
                    All Tech Tools
                  </button>
                </li>
                {categories.map((cat) => (
                  <li key={cat.name}>
                    <button
                      type="button"
                      className="footer-link"
                      onClick={() => onSelectCategory(cat.name)}
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Brands</h3>
              <ul className="footer-list">
                {brands.map((brand) => (
                  <li key={brand.id}>
                    <button
                      type="button"
                      className="footer-link"
                      onClick={() => onSelectBrand(brand.slug)}
                    >
                      {brand.name} ({brand.origin.split(',')[0]})
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Client Support</h3>
              <ul className="footer-list">
                <li style={{ fontSize: 13.5, color: '#4a4a54' }}>
                  support@knox-hardware.com
                </li>
                <li style={{ fontSize: 13.5, color: '#4a4a54' }}>
                  Mon – Fri · 09:00 – 18:00 UTC
                </li>
                <li style={{ fontSize: 13.5, color: '#4a4a54' }}>
                  30-Day Hardware Return Policy
                </li>
                <li style={{ fontSize: 13.5, color: '#4a4a54' }}>
                  Enterprise Volume Inquiries
                </li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>&copy; {new Date().getFullYear()} KNOX Commercial Hardware. All rights reserved.</span>
            <span className="mono">PRECISION TOOLS · CURATED BRANDS · WORLDWIDE DISPATCH</span>
          </div>
        </div>
      </footer>
    </>
  );
}
