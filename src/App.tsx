import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  Brand,
  CartResponse,
  CategorySummary,
  Order,
  Product,
  User,
} from './types';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  api,
  buildGuestCartResponse,
  clearGuestCart,
  readGuestCart,
  writeGuestCart,
} from './lib/api';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { BrandsStrip } from './components/BrandsStrip';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { AccountModal } from './components/AccountModal';
import { Footer } from './components/Footer';

const EMPTY_CART: CartResponse = {
  items: [],
  summary: {
    totalItems: 0,
    subtotalCents: 0,
    shippingCents: 0,
    freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
    taxCents: 0,
    totalCents: 0,
  },
};

export function App() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [sortBy, setSortBy] = useState('featured');

  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartResponse>(EMPTY_CART);

  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [accountOpen, setAccountOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((current) => (current === message ? null : current));
    }, 2800);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Initial load: brands, full catalog for instant search, and user session
  useEffect(() => {
    let active = true;
    Promise.all([api.getBrands(), api.getProducts(), api.getMe()])
      .then(([brandsRes, productsRes, meRes]) => {
        if (!active) return;
        setBrands(brandsRes.brands);
        setAllProducts(productsRes.products);
        setProducts(productsRes.products);
        setCategories(productsRes.categories);
        setUser(meRes.user);
        setLoadingCatalog(false);

        if (meRes.user) {
          api
            .getCart()
            .then((cartRes) => {
              if (active) setCart(cartRes);
            })
            .catch(() => {});
        } else {
          const guestEntries = readGuestCart();
          setCart(buildGuestCartResponse(guestEntries, productsRes.products));
        }
      })
      .catch(() => {
        if (active) setLoadingCatalog(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Filtered product fetch from backend API
  const fetchFilteredProducts = useCallback(async () => {
    try {
      const res = await api.getProducts({
        q: debouncedQuery || undefined,
        category: selectedCategory,
        brand: selectedBrand,
        sort: sortBy,
      });
      setProducts(res.products);
      setCategories(res.categories);
    } catch {
      // keep previous list if transient failure
    }
  }, [debouncedQuery, selectedCategory, selectedBrand, sortBy]);

  useEffect(() => {
    fetchFilteredProducts();
  }, [fetchFilteredProducts]);

  const featuredProducts = useMemo(() => {
    const featured = allProducts.filter((p) => p.featured);
    return featured.length > 0 ? featured : allProducts.slice(0, 3);
  }, [allProducts]);

  const activeBrandObj = useMemo(
    () => brands.find((b) => b.slug === selectedBrand) ?? null,
    [brands, selectedBrand]
  );

  const handleAddToCart = useCallback(
    async (product: Product, quantity = 1) => {
      if (user) {
        try {
          const updated = await api.addToCart(product.id, quantity);
          setCart(updated);
          showToast(`Added ${quantity} × ${product.name} to cart.`);
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Unable to add item.');
        }
      } else {
        const current = readGuestCart();
        const existing = current.find((item) => item.productId === product.id);
        const nextEntries = existing
          ? current.map((item) =>
              item.productId === product.id
                ? {
                    ...item,
                    quantity: Math.min(product.stockCount, item.quantity + quantity),
                  }
                : item
            )
          : [...current, { productId: product.id, quantity: Math.min(product.stockCount, quantity) }];
        writeGuestCart(nextEntries);
        setCart(buildGuestCartResponse(nextEntries, allProducts));
        showToast(`Added ${quantity} × ${product.name} to cart.`);
      }
    },
    [user, allProducts, showToast]
  );

  const handleUpdateCartQuantity = useCallback(
    async (productId: number, quantity: number) => {
      if (user) {
        try {
          const updated = await api.updateCartItem(productId, quantity);
          setCart(updated);
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Unable to update cart.');
        }
      } else {
        const current = readGuestCart();
        const nextEntries =
          quantity <= 0
            ? current.filter((item) => item.productId !== productId)
            : current.map((item) =>
                item.productId === productId ? { ...item, quantity } : item
              );
        writeGuestCart(nextEntries);
        setCart(buildGuestCartResponse(nextEntries, allProducts));
      }
    },
    [user, allProducts, showToast]
  );

  const handleRemoveCartItem = useCallback(
    async (productId: number) => {
      if (user) {
        try {
          const updated = await api.removeCartItem(productId);
          setCart(updated);
        } catch {
          // ignore
        }
      } else {
        const nextEntries = readGuestCart().filter((item) => item.productId !== productId);
        writeGuestCart(nextEntries);
        setCart(buildGuestCartResponse(nextEntries, allProducts));
      }
    },
    [user, allProducts]
  );

  const handleClearCart = useCallback(async () => {
    if (user) {
      try {
        const updated = await api.clearCart();
        setCart(updated);
      } catch {
        // ignore
      }
    } else {
      clearGuestCart();
      setCart(EMPTY_CART);
    }
  }, [user]);

  const handleBuyNow = useCallback(
    async (product: Product, quantity: number) => {
      await handleAddToCart(product, quantity);
      setInspectedProduct(null);
      setCartOpen(true);
    },
    [handleAddToCart]
  );

  const handleAuthenticated = useCallback(
    async (authenticatedUser: User, isNewAccount: boolean) => {
      setUser(authenticatedUser);
      clearGuestCart();
      setAuthOpen(false);
      try {
        const syncedCart = await api.getCart();
        setCart(syncedCart);
      } catch {
        // ignore
      }
      showToast(
        isNewAccount
          ? `Welcome to Knox, ${authenticatedUser.fullName.split(' ')[0]}.`
          : `Signed in as ${authenticatedUser.fullName}.`
      );
    },
    [showToast]
  );

  const handleLogout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setAccountOpen(false);
    setCart(EMPTY_CART);
    showToast('You have been signed out.');
  }, [showToast]);

  const handleOrderCompleted = useCallback(
    async (_order: Order) => {
      setCart(EMPTY_CART);
      // Refresh catalog stock counts after order placement
      try {
        const [fullRes] = await Promise.all([api.getProducts(), fetchFilteredProducts()]);
        setAllProducts(fullRes.products);
      } catch {
        // ignore
      }
      showToast('Order confirmed and saved to your Knox account.');
    },
    [fetchFilteredProducts, showToast]
  );

  const scrollToCatalog = useCallback(() => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedCategory('All');
    setSelectedBrand('all');
    setSortBy('featured');
  }, []);

  const hasActiveFilters =
    Boolean(debouncedQuery) || selectedCategory !== 'All' || selectedBrand !== 'all';

  return (
    <div>
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={() => scrollToCatalog()}
        allProducts={allProducts}
        onSelectProduct={(product) => setInspectedProduct(product)}
        onResetHome={() => {
          handleResetFilters();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        onOpenAuth={() => {
          setAuthInitialMode('login');
          setAuthOpen(true);
        }}
        onOpenAccount={() => setAccountOpen(true)}
        cartCount={cart.summary.totalItems}
        onOpenCart={() => setCartOpen(true)}
      />

      <main>
        <HeroSection
          featuredProducts={featuredProducts}
          onInspectProduct={(product) => setInspectedProduct(product)}
          onQuickAdd={(product) => handleAddToCart(product, 1)}
          brandCount={brands.length || 6}
          productCount={allProducts.length || 12}
        />

        <BrandsStrip
          brands={brands}
          selectedBrand={selectedBrand}
          onSelectBrand={(slug) => {
            setSelectedBrand(slug);
            scrollToCatalog();
          }}
        />

        <section id="catalog" className="section-block bg-canvas">
          <div className="container">
            <div className="section-header">
              <div>
                <div className="eyebrow-tag">
                  <span className="eyebrow-rule" />
                  <span>Full Hardware Index</span>
                </div>
                <h2 className="section-title">Tech Tools &amp; Instruments</h2>
                <p className="section-subtitle">
                  Showing <strong className="mono">{products.length}</strong> curated{' '}
                  {products.length === 1 ? 'product' : 'products'} across verified global
                  brands.
                </p>
              </div>
            </div>

            <div className="catalog-toolbar">
              <div className="category-pills" role="tablist" aria-label="Product categories">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'All'}
                  className={`filter-pill${selectedCategory === 'All' ? ' active' : ''}`}
                  onClick={() => setSelectedCategory('All')}
                >
                  All Tools
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat.name}
                    className={`filter-pill${selectedCategory === cat.name ? ' active' : ''}`}
                    onClick={() => setSelectedCategory(cat.name)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <div className="catalog-right-controls">
                <select
                  className="control-select"
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  aria-label="Filter by brand"
                >
                  <option value="all">All Brands</option>
                  {brands.map((brand) => (
                    <option key={brand.id} value={brand.slug}>
                      {brand.name}
                    </option>
                  ))}
                </select>

                <select
                  className="control-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort products"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                  <option value="newest">Newest Arrivals</option>
                </select>
              </div>
            </div>

            {activeBrandObj && (
              <div className="active-brand-banner">
                <div>
                  <div className="mono" style={{ fontSize: 11, color: '#71717c' }}>
                    CURATED BRAND · {activeBrandObj.origin} · EST.{' '}
                    {activeBrandObj.foundedYear}
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--font-brand)',
                      fontSize: 20,
                      fontWeight: 800,
                      letterSpacing: '0.08em',
                      marginTop: 2,
                    }}
                  >
                    {activeBrandObj.name}
                  </div>
                  <div style={{ fontSize: 13.5, color: '#4a4a54', marginTop: 2 }}>
                    {activeBrandObj.tagline}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ height: 36, padding: '0 14px', fontSize: 12.5 }}
                  onClick={() => setSelectedBrand('all')}
                >
                  Clear Brand Filter
                </button>
              </div>
            )}

            {hasActiveFilters && (
              <div className="active-filters-bar">
                <div>
                  Active filters:
                  {debouncedQuery && (
                    <strong style={{ marginLeft: 8 }}>
                      Search: &ldquo;{debouncedQuery}&rdquo;
                    </strong>
                  )}
                  {selectedCategory !== 'All' && (
                    <strong style={{ marginLeft: 8 }}>
                      Category: {selectedCategory}
                    </strong>
                  )}
                  {activeBrandObj && (
                    <strong style={{ marginLeft: 8 }}>
                      Brand: {activeBrandObj.name}
                    </strong>
                  )}
                </div>
                <button
                  type="button"
                  className="footer-link"
                  style={{ fontWeight: 600, color: '#111114' }}
                  onClick={handleResetFilters}
                >
                  Reset All Filters
                </button>
              </div>
            )}

            {loadingCatalog ? (
              <div className="empty-catalog">
                <div className="mono" style={{ fontSize: 13, color: '#71717c' }}>
                  Loading Knox catalog...
                </div>
              </div>
            ) : products.length === 0 ? (
              <div className="empty-catalog">
                <h3
                  style={{
                    margin: '0 0 8px',
                    fontFamily: 'var(--font-display)',
                    fontSize: 20,
                  }}
                >
                  No matching tech tools found
                </h3>
                <p style={{ margin: '0 0 18px', fontSize: 14, color: '#71717c' }}>
                  Try adjusting your search keywords, brand, or category filter.
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleResetFilters}
                >
                  View Entire Catalog
                </button>
              </div>
            ) : (
              <div className="products-grid">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onInspect={(p) => setInspectedProduct(p)}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <Footer
        brands={brands}
        categories={categories}
        onSelectBrand={(slug) => {
          setSelectedBrand(slug);
          scrollToCatalog();
        }}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          scrollToCatalog();
        }}
      />

      <ProductModal
        product={inspectedProduct}
        onClose={() => setInspectedProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        user={user}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        onRequireAuth={() => {
          setCartOpen(false);
          setAuthInitialMode('register');
          setAuthOpen(true);
        }}
        onOrderCompleted={handleOrderCompleted}
        onOpenAccountOrders={() => setAccountOpen(true)}
      />

      <AuthModal
        open={authOpen}
        initialMode={authInitialMode}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <AccountModal
        open={accountOpen}
        user={user}
        onClose={() => setAccountOpen(false)}
        onLogout={handleLogout}
        onProfileUpdated={(updated) => setUser(updated)}
      />

      {toast && (
        <div className="toast-bar" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
