import type { Brand } from '../types';
import { KnoxEmblem } from './Header';

interface FooterProps {
  brands: Brand[];
  onSelectBrand: (slug: string) => void;
}

export function Footer({ brands, onSelectBrand }: FooterProps) {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand-group">
            <KnoxEmblem />
            <span className="knox-wordmark knox-wordmark-inverse">
              Knox<span className="knox-wordmark-dot">.</span>
            </span>
            <span className="footer-tagline">Modern tech tools &amp; desk hardware</span>
          </div>

          <div className="footer-perks">
            <span>Free Shipping $250+</span>
            <span>·</span>
            <span>2-Year Warranty</span>
            <span>·</span>
            <span>30-Day Returns</span>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Knox. All rights reserved.</span>

          <div className="footer-links-inline">
            {brands.map((brand) => (
              <button
                key={brand.id}
                type="button"
                className="footer-link"
                onClick={() => onSelectBrand(brand.slug)}
              >
                {brand.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
