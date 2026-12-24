import { useEffect, useMemo, useRef, useState } from 'react';
import { LogIn, Menu, Search, Shield, ShoppingBag, X } from 'lucide-react';
import type { Product, User } from '../../types';
import { usePreferences } from '../../context/PreferencesContext';
import { Avatar } from '../common/Avatar';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  allProducts: Product[];
  onSelectProduct: (product: Product) => void;
  onResetHome: () => void;
  onOpenMenu: () => void;
  user: User | null;
  onGoToLoginPage: () => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function KnoxMark() {
  return (
    <span className="logo-mark" aria-hidden="true">
      <svg width="15" height="15" viewBox="0 0 64 64" fill="none">
        <path
          d="M17 14h7.5v15L39 14h9.5L33 30.8 49.5 50H40L24.5 31.8V50H17V14z"
          fill="#ffffff"
        />
      </svg>
    </span>
  );
}

function rankProduct(product: Product, q: string): number {
  const name = product.name.toLowerCase();
  const brand = product.brand.name.toLowerCase();
  const sku = product.sku.toLowerCase();
  const category = product.category.toLowerCase();

  if (name.startsWith(q) || brand.startsWith(q)) return 4;

  const words = `${name} ${brand}`.split(/[\s/-]+/);
  if (words.some((w) => w.startsWith(q)) || sku.startsWith(q)) return 3;

  if (name.includes(q) || brand.includes(q) || sku.includes(q) || category.includes(q)) {
    return 2;
  }

  if (q.length >= 2 && product.shortDescription.toLowerCase().includes(q)) {
    return 1;
  }

  return 0;
}

export function Header({
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  allProducts,
  onSelectProduct,
  onResetHome,
  onOpenMenu,
  user,
  onGoToLoginPage,
  onOpenAccount,
  onOpenAdmin,
  cartCount,
  onOpenCart,
}: HeaderProps) {
  const { formatMoney } = usePreferences();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsidePointer(e: PointerEvent) {
      const target = e.target as Node;
      const inDesktop = desktopSearchRef.current?.contains(target) ?? false;
      const inMobile = mobileSearchRef.current?.contains(target) ?? false;
      if (!inDesktop && !inMobile) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setDropdownOpen(false);
    }

    document.addEventListener('pointerdown', handleOutsidePointer);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const query = searchQuery.trim().toLowerCase();

  const suggestions = useMemo(() => {
    if (!query) return [];
    return allProducts
      .map((product) => ({ product, score: rankProduct(product, query) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((entry) => entry.product);
  }, [allProducts, query]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDropdownOpen(false);
    onSearchSubmit(searchQuery);
  }

  function renderSearch(containerRef: React.RefObject<HTMLDivElement | null>) {
    return (
      <div className="search-wrap" ref={containerRef}>
        <form onSubmit={handleSubmit} className="search-box" role="search">
          <Search size={15} className="search-icon" />
          <input
            type="search"
            className="search-input"
            value={searchQuery}
            autoComplete="off"
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Search products or brands..."
            aria-label="Search products"
          />
          {searchQuery && (
            <button
              type="button"
              className="icon-btn-plain"
              onClick={() => {
                onSearchChange('');
                setDropdownOpen(false);
              }}
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </form>

        {dropdownOpen && query.length > 0 && (
          <div className="search-dropdown" role="listbox" aria-label="Search suggestions">
            <div className="search-dropdown-head">
              <span>Products</span>
              <span>{suggestions.length} found</span>
            </div>
            {suggestions.length > 0 ? (
              suggestions.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  className="search-item"
                  onClick={() => {
                    setDropdownOpen(false);
                    onSelectProduct(product);
                  }}
                >
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="search-item-img"
                  />
                  <div className="search-item-info">
                    <div className="search-item-meta">{product.brand.name}</div>
                    <div className="search-item-name">{product.name}</div>
                  </div>
                  <div className="search-item-price">{formatMoney(product.priceCents)}</div>
                </button>
              ))
            ) : (
              <div className="search-empty">
                No match for &ldquo;{searchQuery}&rdquo;.
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <header className="header">
      <div className="container">
        <div className="header-row">
          <div className="header-left">
            <button
              type="button"
              className="menu-trigger-btn"
              onClick={onOpenMenu}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>

            <button
              type="button"
              className="logo-btn"
              onClick={onResetHome}
              aria-label="Knox Store"
            >
              <KnoxMark />
              <span className="knox-wordmark">Knox</span>
            </button>
          </div>

          <div className="desktop-search">{renderSearch(desktopSearchRef)}</div>

          <div className="header-actions">
            {user?.role === 'admin' && (
              <button
                type="button"
                className="admin-nav-btn"
                onClick={onOpenAdmin}
                aria-label="Open admin dashboard"
              >
                <Shield size={14} />
                <span className="account-text">Admin</span>
              </button>
            )}

            {user ? (
              <button
                type="button"
                className="profile-trigger-btn"
                onClick={onOpenAccount}
                aria-label="Account profile and settings"
              >
                <Avatar
                  avatarUrl={user.avatarUrl}
                  name={user.fullName}
                  size={27}
                />
                <span className="account-text">{user.fullName.split(' ')[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                className="login-btn"
                onClick={onGoToLoginPage}
                aria-label="Log in"
              >
                <LogIn size={15} />
                <span className="account-text">Log in</span>
              </button>
            )}

            <button
              type="button"
              className="cart-btn"
              onClick={onOpenCart}
              aria-label={`Cart with ${cartCount} items`}
            >
              <ShoppingBag size={15} />
              <span>Cart</span>
              <span key={cartCount} className="cart-badge cart-badge-pop">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        <div className="mobile-search">{renderSearch(mobileSearchRef)}</div>
      </div>
    </header>
  );
}
