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
  buildGuestCart,
  clearGuestCart,
  readGuestCart,
  writeGuestCart,
} from './api/client';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { BrandList } from './components/BrandList';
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
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [sortBy, setSortBy] = useState('featured');

  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartResponse>(EMPTY_CART);

  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [accountOpen, setAccountOpen] = useState(false);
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
      // keep existing catalog on transient error
    }
  }, [debouncedQuery, selectedCategory, selectedBrand, sortBy]);

  useEffect(() => {
    loadFilteredProducts();
  }, [loadFilteredProducts]);

  const featuredProducts = useMemo(() => {
    const list = allProducts.filter((p) => p.featured);
    return list.length > 0 ? list : allProducts.slice(0, 3);
  }, [allProducts]);

  const activeBrand = useMemo(
    () => brands.find((b) => b.slug === selectedBrand) ?? null,
    [brands, selectedBrand]
  );

  const handleAddToCart = useCallback(
    async (product: Product, quantity = 1) => {
      if (user) {
        try {
          setCart(await api.addToCart(product.id, quantity));
          showToast(`Added ${quantity} × ${product.name} to cart.`);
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
        showToast(`Added ${quantity} × ${product.name} to cart.`);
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

  const handleLogout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setAccountOpen(false);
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
      showToast('Order placed successfully.');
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
    setSortBy('featured');
  }, []);

  const hasFilters =
    Boolean(debouncedQuery) || selectedCategory !== 'All' || selectedBrand !== 'all';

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
        cartCount={cart.summary.totalItems}
        onOpenCart={() => setCartOpen(true)}
      />

      <main>
        <Hero
          featuredProducts={featuredProducts}
          onInspectProduct={setActiveProduct}
          onQuickAdd={(product) => handleAddToCart(product, 1)}
          brandCount={brands.length || 6}
          productCount={allProducts.length || 12}
        />

        <BrandList
          brands={brands}
          selectedBrand={selectedBrand}
          onSelectBrand={(slug) => {
            setSelectedBrand(slug);
            scrollToCatalog();
          }}
        />

        <section id="catalog" className="section section-grey">
          <div className="container">
            <div className="section-head">
              <div>
                <div className="section-label">
                  <span className="section-label-line" />
                  <span>Catalog</span>
                </div>
                <h2 className="section-title">All Tech Tools</h2>
                <p className="section-desc">
                  Showing <strong className="mono">{products.length}</strong>{' '}
                  {products.length === 1 ? 'product' : 'products'}.
                </p>
              </div>
            </div>

            <div className="toolbar">
              <div className="category-tabs" role="tablist" aria-label="Categories">
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'All'}
                  className={`tab-btn${selectedCategory === 'All' ? ' active' : ''}`}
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
                    className={`tab-btn${selectedCategory === cat.name ? ' active' : ''}`}
                    onClick={() => setSelectedCategory(cat.name)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <div className="toolbar-selects">
                <select
                  className="select-input"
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
                  className="select-input"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  aria-label="Sort products"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Highest Rated</option>
                  <option value="newest">Newest</option>
                </select>
              </div>
            </div>

            {activeBrand && (
              <div className="brand-banner">
                <div>
                  <div className="mono brand-banner-meta">
                    {activeBrand.origin} · Est. {activeBrand.foundedYear}
                  </div>
                  <div className="brand-banner-name">{activeBrand.name}</div>
                  <div className="brand-banner-tagline">{activeBrand.tagline}</div>
                </div>
                <button
                  type="button"
                  className="btn-secondary btn-sm"
                  onClick={() => setSelectedBrand('all')}
                >
                  Clear Brand
                </button>
              </div>
            )}

            {hasFilters && (
              <div className="active-filters">
                <div>
                  Filters:
                  {debouncedQuery && (
                    <strong className="active-filter-tag">
                      Search: &ldquo;{debouncedQuery}&rdquo;
                    </strong>
                  )}
                  {selectedCategory !== 'All' && (
                    <strong className="active-filter-tag">
                      Category: {selectedCategory}
                    </strong>
                  )}
                  {activeBrand && (
                    <strong className="active-filter-tag">
                      Brand: {activeBrand.name}
                    </strong>
                  )}
                </div>
                <button type="button" className="reset-link" onClick={resetFilters}>
                  Reset Filters
                </button>
              </div>
            )}

            {loading ? (
              <div className="empty-box">
                <div className="mono">Loading products...</div>
              </div>
            ) : products.length === 0 ? (
              <div className="empty-box">
                <h3>No matching products</h3>
                <p>Try a different search keyword or reset your filters.</p>
                <button type="button" className="btn-primary" onClick={resetFilters}>
                  View All Products
                </button>
              </div>
            ) : (
              <div className="products-grid">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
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

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
