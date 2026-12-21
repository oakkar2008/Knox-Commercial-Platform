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
      <section id="about" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="section-label">
                <span className="section-label-line" />
                <span>Why Knox</span>
              </div>
              <h2 className="section-title">Built for Everyday Reliability</h2>
            </div>
          </div>

          <div className="info-grid">
            <div className="info-card">
              <div className="info-card-num">01</div>
              <h3>Authentic Brands</h3>
              <p>
                Every item comes directly from partner hardware makers with factory
                packaging and serial tracking.
              </p>
            </div>
            <div className="info-card">
              <div className="info-card-num">02</div>
              <h3>Quality Checked</h3>
              <p>
                Diagnostic gear, power hubs, and input tools are checked for build
                quality before shipping out.
              </p>
            </div>
            <div className="info-card">
              <div className="info-card-num">03</div>
              <h3>2-Year Warranty</h3>
              <p>
                Direct replacement coverage if a hardware defect shows up during normal
                daily use.
              </p>
            </div>
            <div className="info-card">
              <div className="info-card-num">04</div>
              <h3>Fast Delivery</h3>
              <p>
                Orders ship within 48 hours with free shipping included on orders over
                $250.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="footer-brand-row">
                <span className="logo-mark logo-mark-sm">K</span>
                <span className="knox-logo knox-logo-sm">KNOX</span>
              </div>
              <p className="footer-about">
                Online storefront for tech tools, keyboards, power hubs, audio hardware,
                and bench instruments.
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
                    All Products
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
                      {brand.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="footer-heading">Support</h3>
              <ul className="footer-list">
                <li className="footer-text">support@knox-store.com</li>
                <li className="footer-text">Mon - Fri, 9:00 AM - 6:00 PM</li>
                <li className="footer-text">30-Day Return Policy</li>
                <li className="footer-text">2-Year Warranty Coverage</li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>&copy; {new Date().getFullYear()} Knox. All rights reserved.</span>
            <span className="mono">KNOX TECH TOOLS STORE</span>
          </div>
        </div>
      </footer>
    </>
  );
}
