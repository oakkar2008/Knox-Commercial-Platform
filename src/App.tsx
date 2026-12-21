import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, SlidersHorizontal } from 'lucide-react';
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
  buildGuestCart,
  clearGuestCart,
  readGuestCart,
  writeGuestCart,
} from './api/client';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { ProductCard } from './components/ProductCard';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { AccountModal } from './components/AccountModal';
import { AdminModal } from './components/AdminModal';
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

type PriceRange = 'all' | 'under150' | '150to250' | 'over250';

const PRICE_RANGES: { id: PriceRange; label: string }[] = [
  { id: 'all', label: 'Any Price' },
  { id: 'under150', label: 'Under $150' },
  { id: '150to250', label: '$150 - $250' },
  { id: 'over250', label: '$250+' },
];

export function App() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [priceRange, setPriceRange] = useState<PriceRange>('all');
  const [sortBy, setSortBy] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartResponse>(EMPTY_CART);

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedQuery(searchQuery.trim()), 180);
    return () => window.clearTimeout(id);
  }, [searchQuery]);

  useEffect(() => {
    let mounted = true;
    Promise.all([api.getBrands(), api.getProducts(), api.getMe()])
      .then(([brandsRes, productsRes, meRes]) => {
        if (!mounted) return;
        setBrands(brandsRes.brands);
        setAllProducts(productsRes.products);
        setProducts(productsRes.products);
        setCategories(productsRes.categories);
        setUser(meRes.user);
        setLoading(false);

        if (meRes.user) {
          api
            .getCart()
            .then((cartRes) => {
              if (mounted) setCart(cartRes);
            })
            .catch(() => {});
        } else {
          setCart(buildGuestCart(readGuestCart(), productsRes.products));
        }
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const loadFilteredProducts = useCallback(async () => {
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
      // keep existing list on transient error
    }
  }, [debouncedQuery, selectedCategory, selectedBrand, sortBy]);

  useEffect(() => {
    loadFilteredProducts();
  }, [loadFilteredProducts]);

  const visibleProducts = useMemo(() => {
    if (priceRange === 'all') return products;
    return products.filter((p) => {
      const dollars = p.priceCents / 100;
      if (priceRange === 'under150') return dollars < 150;
      if (priceRange === '150to250') return dollars >= 150 && dollars <= 250;
      return dollars > 250;
    });
  }, [products, priceRange]);

  const featuredProducts = useMemo(() => {
    const list = allProducts.filter((p) => p.featured);
    return list.length > 0 ? list : allProducts.slice(0, 3);
  }, [allProducts]);

  const activeBrand = useMemo(
    () => brands.find((b) => b.slug === selectedBrand) ?? null,
    [brands, selectedBrand]
  );

  const activeFilterCount =
    (selectedBrand !== 'all' ? 1 : 0) + (priceRange !== 'all' ? 1 : 0);

  const handleAddToCart = useCallback(
    async (product: Product, quantity = 1) => {
      if (user) {
        try {
          setCart(await api.addToCart(product.id, quantity));
          showToast(`Added ${quantity} × ${product.name}`);
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Could not add item.');
        }
      } else {
        const current = readGuestCart();
        const found = current.find((item) => item.productId === product.id);
        const updated = found
          ? current.map((item) =>
              item.productId === product.id
                ? { ...item, quantity: Math.min(product.stockCount, item.quantity + quantity) }
                : item
            )
          : [...current, { productId: product.id, quantity: Math.min(product.stockCount, quantity) }];

        writeGuestCart(updated);
        setCart(buildGuestCart(updated, allProducts));
        showToast(`Added ${quantity} × ${product.name}`);
      }
    },
    [user, allProducts, showToast]
  );

  const handleUpdateQty = useCallback(
    async (productId: number, quantity: number) => {
      if (user) {
        try {
          setCart(await api.updateCartItem(productId, quantity));
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Could not update cart.');
        }
      } else {
        const current = readGuestCart();
        const updated =
          quantity <= 0
            ? current.filter((item) => item.productId !== productId)
            : current.map((item) =>
                item.productId === productId ? { ...item, quantity } : item
              );
        writeGuestCart(updated);
        setCart(buildGuestCart(updated, allProducts));
      }
    },
    [user, allProducts, showToast]
  );

  const handleRemoveItem = useCallback(
    async (productId: number) => {
      if (user) {
        try {
          setCart(await api.removeCartItem(productId));
        } catch {
          // ignore
        }
      } else {
        const updated = readGuestCart().filter((item) => item.productId !== productId);
        writeGuestCart(updated);
        setCart(buildGuestCart(updated, allProducts));
      }
    },
    [user, allProducts]
  );

  const handleClearCart = useCallback(async () => {
    if (user) {
      try {
        setCart(await api.clearCart());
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
      setActiveProduct(null);
      setCartOpen(true);
    },
    [handleAddToCart]
  );

  const handleAuthSuccess = useCallback(
    async (signedInUser: User, isNewAccount: boolean) => {
      setUser(signedInUser);
      clearGuestCart();
      setAuthOpen(false);
      try {
        setCart(await api.getCart());
      } catch {
        // ignore
      }
      showToast(
        isNewAccount
          ? `Welcome to Knox, ${signedInUser.fullName.split(' ')[0]}.`
          : `Signed in as ${signedInUser.fullName}.`
      );
    },
    [showToast]
  );

  const refreshAllCatalog = useCallback(async () => {
    try {
      const [brandsRes, fullRes] = await Promise.all([api.getBrands(), api.getProducts()]);
      setBrands(brandsRes.brands);
      setAllProducts(fullRes.products);
      await loadFilteredProducts();
    } catch {
      // ignore
    }
  }, [loadFilteredProducts]);

  // Handle redirect back from hosted Stripe Checkout when STRIPE_SECRET_KEY is enabled
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('stripe_session_id');
    const cancelled = params.get('stripe_cancelled');

    if (sessionId && user) {
      api
        .confirmStripeSession(sessionId)
        .then(({ order }) => {
          setCart(EMPTY_CART);
          refreshAllCatalog();
          setAccountOpen(true);
          showToast(`Stripe payment confirmed (${order.orderNumber}).`);
        })
        .catch(() => {})
        .finally(() => {
          window.history.replaceState({}, '', window.location.pathname);
        });
    } else if (cancelled) {
      showToast('Stripe checkout was cancelled.');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [user, refreshAllCatalog, showToast]);

  const handleLogout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setAccountOpen(false);
    setAdminOpen(false);
    setCart(EMPTY_CART);
    showToast('Signed out.');
  }, [showToast]);

  const handleOrderDone = useCallback(
    async (_order: Order) => {
      setCart(EMPTY_CART);
      try {
        const [fullRes] = await Promise.all([api.getProducts(), loadFilteredProducts()]);
        setAllProducts(fullRes.products);
      } catch {
        // ignore
      }
      showToast('Order confirmed.');
    },
    [loadFilteredProducts, showToast]
  );

  const scrollToCatalog = useCallback(() => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedCategory('All');
    setSelectedBrand('all');
    setPriceRange('all');
    setSortBy('featured');
  }, []);

  const hasAnyFilter =
    Boolean(debouncedQuery) ||
    selectedCategory !== 'All' ||
    selectedBrand !== 'all' ||
    priceRange !== 'all';

  return (
    <div>
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={scrollToCatalog}
        allProducts={allProducts}
        onSelectProduct={setActiveProduct}
        onResetHome={() => {
          resetFilters();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        user={user}
        onOpenAuth={() => {
          setAuthMode('login');
          setAuthOpen(true);
        }}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        cartCount={cart.summary.totalItems}
        onOpenCart={() => setCartOpen(true)}
      />

      <main>
        <Hero
          featuredProducts={featuredProducts}
          onInspectProduct={setActiveProduct}
          onQuickAdd={(product) => handleAddToCart(product, 1)}
          onQuickTopic={(keyword) => {
            setSearchQuery(keyword);
            setDebouncedQuery(keyword);
            scrollToCatalog();
          }}
          onOpenFilters={() => {
            setFiltersOpen(true);
            scrollToCatalog();
          }}
        />

        <section id="catalog" className="catalog-section">
          <div className="container">
            <div className="catalog-top-bar">
              <div className="catalog-heading-group">
                <h2 className="catalog-title">Tech Tools</h2>
                <span className="catalog-count">
                  {visibleProducts.length} {visibleProducts.length === 1 ? 'item' : 'items'}
                </span>
              </div>
            </div>

            <div className="catalog-controls-bar">
              <div className="category-tabs" role="tablist" aria-label="Categories">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'All'}
                  className={`tab-btn${selectedCategory === 'All' ? ' active' : ''}`}
                  onClick={() => setSelectedCategory('All')}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === cat.name}
                    className={`tab-btn${selectedCategory === cat.name ? ' active' : ''}`}
                    onClick={() => setSelectedCategory(cat.name)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <div className="controls-right">
                <button
                  type="button"
                  className={`filter-toggle-btn${filtersOpen ? ' open' : ''}`}
                  aria-expanded={filtersOpen}
                  onClick={() => setFiltersOpen((v) => !v)}
                >
                  <SlidersHorizontal size={14} />
                  <span>Brands &amp; Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="filter-count-dot">{activeFilterCount}</span>
                  )}
                </button>

                <select
                  className="select-input"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort products"
                >
                  <option value="featured">Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Rated</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
            </div>

            <div className={`collapsible-wrap${filtersOpen ? ' open' : ''}`}>
              <div className="collapsible-inner">
                <div className="filter-drawer-card">
                  <div className="filter-group-row">
                    <span className="filter-group-label">Brand</span>
                    <div className="pill-list">
                      <button
                        type="button"
                        className={`brand-pill${selectedBrand === 'all' ? ' active' : ''}`}
                        onClick={() => setSelectedBrand('all')}
                      >
                        All Brands
                      </button>
                      {brands.map((brand) => (
                        <button
                          key={brand.id}
                          type="button"
                          className={`brand-pill${selectedBrand === brand.slug ? ' active' : ''}`}
                          onClick={() =>
                            setSelectedBrand(selectedBrand === brand.slug ? 'all' : brand.slug)
                          }
                        >
                          <span>{brand.name}</span>
                          <span className="brand-pill-count">{brand.productCount}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="filter-group-row">
                    <span className="filter-group-label">Price</span>
                    <div className="pill-list">
                      {PRICE_RANGES.map((range) => (
                        <button
                          key={range.id}
                          type="button"
                          className={`brand-pill${priceRange === range.id ? ' active' : ''}`}
                          onClick={() => setPriceRange(range.id)}
                        >
                          {range.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {hasAnyFilter && (
              <div className="active-filters">
                <div>
                  Active:
                  {debouncedQuery && (
                    <strong className="active-filter-tag">
                      &ldquo;{debouncedQuery}&rdquo;
                    </strong>
                  )}
                  {selectedCategory !== 'All' && (
                    <strong className="active-filter-tag">{selectedCategory}</strong>
                  )}
                  {activeBrand && (
                    <strong className="active-filter-tag">{activeBrand.name}</strong>
                  )}
                  {priceRange !== 'all' && (
                    <strong className="active-filter-tag">
                      {PRICE_RANGES.find((r) => r.id === priceRange)?.label}
                    </strong>
                  )}
                </div>
                <button type="button" className="reset-link" onClick={resetFilters}>
                  Clear all
                </button>
              </div>
            )}

            {loading ? (
              <div className="empty-box">
                <div className="mono">Loading products...</div>
              </div>
            ) : visibleProducts.length === 0 ? (
              <div className="empty-box">
                <h3>No products match your filter</h3>
                <p>Try clearing a filter or searching another keyword.</p>
                <button type="button" className="btn-primary" onClick={resetFilters}>
                  Show All Products
                </button>
              </div>
            ) : (
              <div className="products-grid">
                {visibleProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    onInspect={setActiveProduct}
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
        onSelectBrand={(slug) => {
          setSelectedBrand(slug);
          setFiltersOpen(true);
          scrollToCatalog();
        }}
      />

      <ProductModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        user={user}
        onUpdateQuantity={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onRequireAuth={() => {
          setCartOpen(false);
          setAuthMode('register');
          setAuthOpen(true);
        }}
        onOrderCompleted={handleOrderDone}
        onOpenAccountOrders={() => setAccountOpen(true)}
      />

      <AuthModal
        open={authOpen}
        initialMode={authMode}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={handleAuthSuccess}
      />

      <AccountModal
        open={accountOpen}
        user={user}
        onClose={() => setAccountOpen(false)}
        onLogout={handleLogout}
        onProfileUpdated={setUser}
      />

      <AdminModal
        open={adminOpen}
        brands={brands}
        onClose={() => setAdminOpen(false)}
        onCatalogChanged={() => {
          refreshAllCatalog();
          showToast('Store catalog updated.');
        }}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={15} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
