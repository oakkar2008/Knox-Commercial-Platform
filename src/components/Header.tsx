import { useEffect, useRef, useState } from 'react';
import { Search, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import type { Product, User } from '../types';
import { formatPrice } from '../lib/api';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  allProducts: Product[];
  onSelectProduct: (product: Product) => void;
  onResetHome: () => void;
  user: User | null;
  onOpenAuth: () => void;
  onOpenAccount: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Header({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  allProducts,
  onSelectProduct,
  onResetHome,
  user,
  onOpenAuth,
  onOpenAccount,
  cartCount,
  onOpenCart,
}: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const desktopInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (
        desktopSearchRef.current &&
        !desktopSearchRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        event.preventDefault();
        desktopInputRef.current?.focus();
        setDropdownOpen(true);
      } else if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const quickMatches = normalizedQuery
    ? allProducts
        .filter(
          (p) =>
            p.name.toLowerCase().includes(normalizedQuery) ||
            p.brand.name.toLowerCase().includes(normalizedQuery) ||
            p.sku.toLowerCase().includes(normalizedQuery) ||
            p.category.toLowerCase().includes(normalizedQuery) ||
            p.shortDescription.toLowerCase().includes(normalizedQuery)
        )
        .slice(0, 5)
    : [];

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDropdownOpen(false);
    onSearchSubmit(searchQuery);
  }

  function renderSearchField(isMobile: boolean) {
    return (
      <div className="search-wrapper" ref={isMobile ? undefined : desktopSearchRef}>
        <form onSubmit={handleFormSubmit} className="search-box" role="search">
          <Search size={16} className="search-icon" />
          <input
            ref={isMobile ? undefined : desktopInputRef}
            type="search"
            className="search-input"
            value={searchQuery}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Search tools, brands, or SKU (e.g. keyboard, GaN, ARCUS)..."
            aria-label="Search products"
          />
          {searchQuery ? (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => {
                onSearchChange('');
                setDropdownOpen(false);
              }}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          ) : (
            !isMobile && <span className="search-kbd">/</span>
          )}
        </form>

        {!isMobile && dropdownOpen && normalizedQuery.length > 0 && (
          <div className="search-dropdown" role="listbox" aria-label="Search suggestions">
            <div className="search-dropdown-header">
              <span>Matching Hardware</span>
              <span>{quickMatches.length} previewed</span>
            </div>
            {quickMatches.length > 0 ? (
              <>
                {quickMatches.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    className="search-result-row"
                    onClick={() => {
                      setDropdownOpen(false);
                      onSelectProduct(product);
                    }}
                  >
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="search-result-thumb"
                    />
                    <div style={{ minWidth: 0 }}>
                      <div className="search-result-brand">
                        {product.brand.name} · {product.sku}
                      </div>
                      <div className="search-result-name">{product.name}</div>
                    </div>
                    <div className="search-result-price">
                      {formatPrice(product.priceCents)}
                    </div>
                  </button>
                ))}
              </>
            ) : (
              <div className="search-empty">
                No tech tools found matching &ldquo;{searchQuery}&rdquo;.
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="utility-bar">
        <div className="container utility-bar-inner">
          <div className="utility-items">
            <span>Complimentary Insured Shipping Over $250</span>
            <span className="utility-dot utility-secondary">/</span>
            <span className="utility-secondary">2-Year Direct Hardware Warranty</span>
          </div>
          <div className="utility-bar-right">Authorized Global Tech Instrument Retailer</div>
        </div>
      </div>

      <header className="site-header">
        <div className="container">
          <div className="header-main">
            <button
              type="button"
              className="brand-lockup"
              onClick={onResetHome}
              aria-label="Knox Home"
            >
              <span className="brand-monogram">K</span>
              <span className="brand-text-group">
                <span className="knox-wordmark">KNOX</span>
                <span className="brand-sublabel">Tech Tools Archive</span>
              </span>
            </button>

            <div className="desktop-search-slot">{renderSearchField(false)}</div>

            <div className="header-actions">
              <nav className="header-nav-links" aria-label="Primary">
                <a href="#catalog" className="nav-link-btn">
                  Catalog
                </a>
                <a href="#brands" className="nav-link-btn">
                  Brands
                </a>
                <a href="#standards" className="nav-link-btn">
                  Standards
                </a>
              </nav>

              {user ? (
                <button
                  type="button"
                  className="account-btn"
                  onClick={onOpenAccount}
                  aria-label="Account and Orders"
                >
                  <span className="user-initials">{getInitials(user.fullName)}</span>
                  <span className="account-label">
                    {user.fullName.split(' ')[0]}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  className="account-btn"
                  onClick={onOpenAuth}
                  aria-label="Sign in or create account"
                >
                  <UserIcon size={16} />
                  <span className="account-label">Sign In</span>
                </button>
              )}

              <button
                type="button"
                className="cart-btn"
                onClick={onOpenCart}
                aria-label={`Shopping cart with ${cartCount} items`}
              >
                <ShoppingBag size={16} />
                <span>Cart</span>
                <span className="cart-count-pill">{cartCount}</span>
              </button>
            </div>
          </div>

          <div className="mobile-search-row">{renderSearchField(true)}</div>
        </div>
      </header>
    </>
  );
}
