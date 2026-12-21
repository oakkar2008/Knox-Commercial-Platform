import type { Brand } from '../types';
import { KnoxMark } from './Header';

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
            <KnoxMark />
            <span className="knox-wordmark">Knox</span>
            <span className="footer-tagline">Tech tools and desk hardware</span>
          </div>

          <div className="footer-perks">
            <span>support@knox-store.com</span>
            <span>|</span>
            <span>Free shipping over $250</span>
            <span>|</span>
            <span>2-year warranty</span>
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
