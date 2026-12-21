import { useEffect, useRef, useState } from 'react';
import { Search, Shield, ShoppingBag, User as UserIcon, X } from 'lucide-react';
import type { Product, User } from '../types';
import { formatPrice } from '../api/client';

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
  onOpenAdmin: () => void;
  cartCount: number;
  onOpenCart: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function KnoxEmblem() {
  return (
    <span className="logo-emblem" aria-hidden="true">
      <svg width="17" height="17" viewBox="0 0 64 64" fill="none">
        <path
          d="M15 12h8v17.5L40 12h10L32.8 30.8 51 52H40.6L23 32.5V52h-8V12z"
          fill="#ffffff"
        />
        <circle cx="49" cy="14" r="4" fill="#9ca3af" />
      </svg>
    </span>
  );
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
  onOpenAdmin,
  cartCount,
  onOpenCart,
}: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        inputRef.current?.focus();
        setDropdownOpen(true);
      } else if (e.key === 'Escape') {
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

  const query = searchQuery.trim().toLowerCase();
  const suggestions = query
    ? allProducts
        .filter(
          (p) =>
            p.name.toLowerCase().includes(query) ||
            p.brand.name.toLowerCase().includes(query) ||
            p.sku.toLowerCase().includes(query) ||
            p.category.toLowerCase().includes(query) ||
            p.shortDescription.toLowerCase().includes(query)
        )
        .slice(0, 5)
    : [];

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setDropdownOpen(false);
    onSearchSubmit(searchQuery);
  }

  function renderSearch(isMobile: boolean) {
    return (
      <div className="search-wrap" ref={isMobile ? undefined : searchBoxRef}>
        <form onSubmit={handleSubmit} className="search-box" role="search">
          <Search size={15} className="search-icon" />
          <input
            ref={isMobile ? undefined : inputRef}
            type="search"
            className="search-input"
            value={searchQuery}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Search keyboards, chargers, docks, brands..."
            aria-label="Search products"
          />
          {searchQuery ? (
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
          ) : (
            !isMobile && <span className="search-shortcut">/</span>
          )}
        </form>

        {!isMobile && dropdownOpen && query.length > 0 && (
          <div className="search-dropdown" role="listbox" aria-label="Search suggestions">
            <div className="search-dropdown-head">
              <span>Quick Results</span>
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
                  <div className="search-item-price">{formatPrice(product.priceCents)}</div>
                </button>
              ))
            ) : (
              <div className="search-empty">No products found for &ldquo;{searchQuery}&rdquo;.</div>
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
          <button type="button" className="logo-btn" onClick={onResetHome} aria-label="Knox Home">
            <KnoxEmblem />
            <span className="knox-wordmark">
              Knox<span className="knox-wordmark-dot">.</span>
            </span>
          </button>

          <div className="desktop-search">{renderSearch(false)}</div>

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
                className="account-btn"
                onClick={onOpenAccount}
                aria-label="Account and orders"
              >
                <span className="avatar-circle">{getInitials(user.fullName)}</span>
                <span className="account-text">{user.fullName.split(' ')[0]}</span>
              </button>
            ) : (
              <button
                type="button"
                className="account-btn"
                onClick={onOpenAuth}
                aria-label="Sign in"
              >
                <UserIcon size={15} />
                <span className="account-text">Sign In</span>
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

        <div className="mobile-search">{renderSearch(true)}</div>
      </div>
    </header>
  );
}
