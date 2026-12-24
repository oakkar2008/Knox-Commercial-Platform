import { useCallback, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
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
  optimisticAddProduct,
  optimisticSetQuantity,
  readGuestCart,
  writeGuestCart,
} from './api/client';
import { usePreferences } from './context/PreferencesContext';
import { HomePage } from './pages/HomePage';
import {
  StorePage,
  type PriceRange,
  type QuickCollection,
} from './pages/StorePage';
import { AuthSlideOver } from './components/auth/AuthSlideOver';
import { Header } from './components/layout/Header';
import { MenuDrawer } from './components/layout/MenuDrawer';
import { Footer } from './components/layout/Footer';
import { CartDrawer } from './components/store/CartDrawer';
import { ProductModal } from './components/modals/ProductModal';
import {
  AccountSettingsModal,
  type AccountSettingsTab,
} from './components/modals/AccountSettingsModal';
import { GeneralSettingsModal } from './components/modals/GeneralSettingsModal';
import { AboutModal } from './components/modals/AboutModal';
import { AdminModal } from './components/modals/AdminModal';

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

function getInitialView(): 'home' | 'store' {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  if (
    path.startsWith('/store') ||
    params.has('stripe_session_id') ||
    params.has('stripe_cancelled')
  ) {
    return 'store';
  }
  return 'home';
}

export function App() {
  const { wishlistIds } = usePreferences();
  const [view, setView] = useState<'home' | 'store'>(getInitialView);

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
  const [collection, setCollection] = useState<QuickCollection>('all');
  const [sortBy, setSortBy] = useState('featured');

  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartResponse>(EMPTY_CART);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<AccountSettingsTab>('profile');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const anyOverlayOpen =
    menuOpen ||
    Boolean(activeProduct) ||
    cartOpen ||
    authOpen ||
    accountOpen ||
    settingsOpen ||
    aboutOpen ||
    adminOpen;

  useEffect(() => {
    if (!anyOverlayOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [anyOverlayOpen]);

  const navigateTo = useCallback((nextView: 'home' | 'store') => {
    setView(nextView);
    const targetPath = nextView === 'store' ? '/store' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    function onPopState() {
      setView(window.location.pathname.toLowerCase().startsWith('/store') ? 'store' : 'home');
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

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

  const refreshAllCatalog = useCallback(async () => {
    try {
      const [brandsRes, fullRes] = await Promise.all([
        api.getBrands(),
        api.getProducts(),
      ]);
      setBrands(brandsRes.brands);
      setAllProducts(fullRes.products);
      await loadFilteredProducts();
    } catch {
      // ignore
    }
  }, [loadFilteredProducts]);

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
          setAccountTab('orders');
          setAccountOpen(true);
          showToast(`Stripe payment confirmed (${order.orderNumber}).`);
        })
        .catch(() => {})
        .finally(() => {
          window.history.replaceState({}, '', '/store');
        });
    } else if (cancelled) {
      showToast('Stripe checkout was cancelled.');
      window.history.replaceState({}, '', '/store');
    }
  }, [user, refreshAllCatalog, showToast]);

  const openAuthDrawer = useCallback((mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    setAuthOpen(true);
  }, []);

  const handleAddToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (user) {
        setCart((prev) => optimisticAddProduct(prev, product, quantity));
        showToast(`Added ${quantity} × ${product.name}`);
        api
          .addToCart(product.id, quantity)
          .then((serverCart) => setCart(serverCart))
          .catch((err) => {
            api.getCart().then(setCart).catch(() => {});
            showToast(err instanceof Error ? err.message : 'Could not add item.');
          });
      } else {
        const current = readGuestCart();
        const found = current.find((item) => item.productId === product.id);
        const updated = found
          ? current.map((item) =>
              item.productId === product.id
                ? {
                    ...item,
                    quantity: Math.min(product.stockCount, item.quantity + quantity),
                  }
                : item
            )
          : [
              ...current,
              {
                productId: product.id,
                quantity: Math.min(product.stockCount, quantity),
              },
            ];

        writeGuestCart(updated);
        setCart(buildGuestCart(updated, allProducts));
        showToast(`Added ${quantity} × ${product.name}`);
      }
    },
    [user, allProducts, showToast]
  );

  const handleUpdateQty = useCallback(
    (productId: number, quantity: number) => {
      if (user) {
        setCart((prev) => optimisticSetQuantity(prev, productId, quantity));
        api
          .updateCartItem(productId, quantity)
          .then((serverCart) => setCart(serverCart))
          .catch((err) => {
            api.getCart().then(setCart).catch(() => {});
            showToast(err instanceof Error ? err.message : 'Could not update cart.');
          });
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
    (productId: number) => {
      if (user) {
        setCart((prev) => optimisticSetQuantity(prev, productId, 0));
        api
          .removeCartItem(productId)
          .then((serverCart) => setCart(serverCart))
          .catch(() => {
            api.getCart().then(setCart).catch(() => {});
          });
      } else {
        const updated = readGuestCart().filter((item) => item.productId !== productId);
        writeGuestCart(updated);
        setCart(buildGuestCart(updated, allProducts));
      }
    },
    [user, allProducts]
  );

  const handleClearCart = useCallback(() => {
    if (user) {
      setCart(EMPTY_CART);
      api
        .clearCart()
        .then((serverCart) => setCart(serverCart))
        .catch(() => {
          api.getCart().then(setCart).catch(() => {});
        });
    } else {
      clearGuestCart();
      setCart(EMPTY_CART);
    }
  }, [user]);

  const handleBuyNow = useCallback(
    (product: Product, quantity: number) => {
      handleAddToCart(product, quantity);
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
      navigateTo('store');
      try {
        setCart(await api.getCart());
      } catch {
        // ignore
      }
      showToast(
        isNewAccount
          ? `Welcome to Knox, ${signedInUser.fullName.split(' ')[0]}.`
          : `Logged in as ${signedInUser.fullName}.`
      );
    },
    [navigateTo, showToast]
  );

  const handleLogout = useCallback(async () => {
    await api.logout();
    setUser(null);
    setAccountOpen(false);
    setAdminOpen(false);
    setCart(EMPTY_CART);
    showToast('Logged out.');
  }, [showToast]);

  const handleOrderDone = useCallback(
    async (_order: Order) => {
      setCart(EMPTY_CART);
      try {
        const [fullRes] = await Promise.all([
          api.getProducts(),
          loadFilteredProducts(),
        ]);
        setAllProducts(fullRes.products);
      } catch {
        // ignore
      }
      showToast('Order confirmed.');
    },
    [loadFilteredProducts, showToast]
  );

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setDebouncedQuery('');
    setSelectedCategory('All');
    setSelectedBrand('all');
    setPriceRange('all');
    setCollection('all');
    setSortBy('featured');
  }, []);

  const scrollToCatalog = useCallback(() => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <div>
      {view === 'home' ? (
        <HomePage
          user={user}
          authDrawerOpen={authOpen}
          onOpenAuth={openAuthDrawer}
          onOpenAccount={() => {
            setAccountTab('profile');
            setAccountOpen(true);
          }}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenAbout={() => setAboutOpen(true)}
          onEnterStore={() => navigateTo('store')}
          onEnterCategory={(category) => {
            resetFilters();
            setSelectedCategory(category);
            navigateTo('store');
          }}
        />
      ) : (
        <>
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
            onOpenMenu={() => setMenuOpen(true)}
            user={user}
            onGoToLoginPage={() => openAuthDrawer('login')}
            onOpenAccount={() => {
              setAccountTab('profile');
              setAccountOpen(true);
            }}
            onOpenAdmin={() => setAdminOpen(true)}
            cartCount={cart.summary.totalItems}
            onOpenCart={() => setCartOpen(true)}
          />

          <StorePage
            brands={brands}
            allProducts={allProducts}
            products={products}
            categories={categories}
            loading={loading}
            searchQuery={debouncedQuery}
            selectedCategory={selectedCategory}
            selectedBrand={selectedBrand}
            priceRange={priceRange}
            collection={collection}
            sortBy={sortBy}
            onSelectCategory={setSelectedCategory}
            onSelectBrand={setSelectedBrand}
            onSelectPriceRange={setPriceRange}
            onSelectCollection={setCollection}
            onSortChange={setSortBy}
            onResetFilters={resetFilters}
            onInspectProduct={setActiveProduct}
            onAddToCart={handleAddToCart}
          />

          <Footer onOpenAbout={() => setAboutOpen(true)} />
        </>
      )}

      <MenuDrawer
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        user={user}
        wishlistCount={wishlistIds.length}
        onGoHomePortal={() => navigateTo('home')}
        onGoStore={() => navigateTo('store')}
        onFilterWishlist={() => {
          navigateTo('store');
          setCollection('wishlist');
        }}
        onOpenAccountSettings={(tab = 'profile') => {
          setAccountTab(tab);
          setAccountOpen(true);
        }}
        onOpenGeneralSettings={() => setSettingsOpen(true)}
        onOpenAbout={() => setAboutOpen(true)}
        onOpenAdmin={() => setAdminOpen(true)}
        onOpenLogin={() => openAuthDrawer('login')}
        onLogout={handleLogout}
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
          openAuthDrawer('login');
        }}
        onOrderCompleted={handleOrderDone}
        onOpenAccountOrders={() => {
          setAccountTab('orders');
          setAccountOpen(true);
        }}
      />

      <AuthSlideOver
        open={authOpen}
        initialMode={authMode}
        showGuestAction={view === 'home'}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={handleAuthSuccess}
        onBrowseAsGuest={() => {
          setAuthOpen(false);
          if (view !== 'store') navigateTo('store');
        }}
      />

      <AccountSettingsModal
        open={accountOpen}
        initialTab={accountTab}
        user={user}
        onClose={() => setAccountOpen(false)}
        onLogout={handleLogout}
        onProfileUpdated={(updated, toastMessage) => {
          setUser(updated);
          showToast(toastMessage || 'Account updated.');
        }}
      />

      <GeneralSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />

      <AboutModal
        open={aboutOpen}
        productCount={allProducts.length || 42}
        brandCount={brands.length || 6}
        onClose={() => setAboutOpen(false)}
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
