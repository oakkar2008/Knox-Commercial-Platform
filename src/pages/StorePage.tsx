import { useEffect, useMemo, useState } from 'react';
import { Heart, LayoutGrid, Rows3, SlidersHorizontal, Sparkles, Tag } from 'lucide-react';
import type { Brand, CategorySummary, Product } from '../types';
import { usePreferences } from '../context/PreferencesContext';
import { HeroBanner } from '../components/store/HeroBanner';
import { ProductCard } from '../components/store/ProductCard';

export type PriceRange = 'all' | 'under100' | '100to250' | 'over250';
export type QuickCollection = 'all' | 'sale' | 'new' | 'wishlist';

const PRICE_RANGES: { id: PriceRange; label: string }[] = [
  { id: 'all', label: 'Any Price' },
  { id: 'under100', label: 'Under $100' },
  { id: '100to250', label: '$100 - $250' },
  { id: 'over250', label: '$250+' },
];

const PAGE_STEP = 16;

interface StorePageProps {
  brands: Brand[];
  allProducts: Product[];
  products: Product[];
  categories: CategorySummary[];
  loading: boolean;
  searchQuery: string;
  selectedCategory: string;
  selectedBrand: string;
  priceRange: PriceRange;
  collection: QuickCollection;
  sortBy: string;
  onSelectCategory: (cat: string) => void;
  onSelectBrand: (slug: string) => void;
  onSelectPriceRange: (range: PriceRange) => void;
  onSelectCollection: (col: QuickCollection) => void;
  onSortChange: (sort: string) => void;
  onResetFilters: () => void;
  onInspectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => Promise<void> | void;
}

export function StorePage({
  brands,
  allProducts,
  products,
  categories,
  loading,
  searchQuery,
  selectedCategory,
  selectedBrand,
  priceRange,
  collection,
  sortBy,
  onSelectCategory,
  onSelectBrand,
  onSelectPriceRange,
  onSelectCollection,
  onSortChange,
  onResetFilters,
  onInspectProduct,
  onAddToCart,
}: StorePageProps) {
  const { compactCards, setCompactCards, wishlistIds } = usePreferences();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_STEP);

  useEffect(() => {
    setVisibleLimit(PAGE_STEP);
  }, [searchQuery, selectedCategory, selectedBrand, priceRange, collection, sortBy]);

  const featuredProducts = useMemo(() => {
    const list = allProducts.filter((p) => p.featured);
    return list.length > 0 ? list : allProducts.slice(0, 4);
  }, [allProducts]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (collection === 'sale' && !(p.compareAtCents && p.compareAtCents > p.priceCents)) {
        return false;
      }
      if (collection === 'new' && p.badge !== 'New') {
        return false;
      }
      if (collection === 'wishlist' && !wishlistIds.includes(p.id)) {
        return false;
      }

      if (priceRange !== 'all') {
        const dollars = p.priceCents / 100;
        if (priceRange === 'under100' && dollars >= 100) return false;
        if (priceRange === '100to250' && (dollars < 100 || dollars > 250)) return false;
        if (priceRange === 'over250' && dollars <= 250) return false;
      }

      return true;
    });
  }, [products, collection, priceRange, wishlistIds]);

  const displayedProducts = useMemo(
    () => filteredProducts.slice(0, visibleLimit),
    [filteredProducts, visibleLimit]
  );

  const activeBrand = useMemo(
    () => brands.find((b) => b.slug === selectedBrand) ?? null,
    [brands, selectedBrand]
  );

  const activeFilterCount =
    (selectedBrand !== 'all' ? 1 : 0) +
    (priceRange !== 'all' ? 1 : 0) +
    (collection !== 'all' ? 1 : 0);

  const hasAnyFilter =
    Boolean(searchQuery.trim()) ||
    selectedCategory !== 'All' ||
    selectedBrand !== 'all' ||
    priceRange !== 'all' ||
    collection !== 'all';

  return (
    <main>
      <HeroBanner
        featuredProducts={featuredProducts}
        totalCount={allProducts.length || 42}
        onInspectProduct={onInspectProduct}
        onQuickAdd={(product) => onAddToCart(product, 1)}
        onFilterDeals={() => {
          onSelectCollection('sale');
          document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <section id="catalog" className="catalog-section">
        <div className="container">
          <div className="collection-strip">
            <div className="collection-pills">
              <button
                type="button"
                className={`collection-chip${collection === 'all' ? ' active' : ''}`}
                onClick={() => onSelectCollection('all')}
              >
                <span>All Hardware</span>
                <span className="chip-num">{allProducts.length}</span>
              </button>

              <button
                type="button"
                className={`collection-chip${collection === 'sale' ? ' active' : ''}`}
                onClick={() =>
                  onSelectCollection(collection === 'sale' ? 'all' : 'sale')
                }
              >
                <Tag size={13} />
                <span>On Sale</span>
              </button>

              <button
                type="button"
                className={`collection-chip${collection === 'new' ? ' active' : ''}`}
                onClick={() =>
                  onSelectCollection(collection === 'new' ? 'all' : 'new')
                }
              >
                <Sparkles size={13} />
                <span>New Arrivals</span>
              </button>

              <button
                type="button"
                className={`collection-chip${collection === 'wishlist' ? ' active' : ''}`}
                onClick={() =>
                  onSelectCollection(collection === 'wishlist' ? 'all' : 'wishlist')
                }
              >
                <Heart size={13} />
                <span>Saved</span>
                {wishlistIds.length > 0 && (
                  <span className="chip-num">{wishlistIds.length}</span>
                )}
              </button>
            </div>

            <div className="density-toggle" role="group" aria-label="Grid density">
              <button
                type="button"
                className={`density-btn${!compactCards ? ' active' : ''}`}
                onClick={() => setCompactCards(false)}
                aria-label="Standard grid"
                title="Standard 4-column grid"
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                className={`density-btn${compactCards ? ' active' : ''}`}
                onClick={() => setCompactCards(true)}
                aria-label="Compact grid"
                title="Compact 5-column grid"
              >
                <Rows3 size={15} />
              </button>
            </div>
          </div>

          <div className="catalog-controls-bar">
            <div className="category-tabs" role="tablist" aria-label="Categories">
              <button
                type="button"
                role="tab"
                aria-selected={selectedCategory === 'All'}
                className={`tab-btn${selectedCategory === 'All' ? ' active' : ''}`}
                onClick={() => onSelectCategory('All')}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat.name}
                  className={`tab-btn${selectedCategory === cat.name ? ' active' : ''}`}
                  onClick={() => onSelectCategory(cat.name)}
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
                onChange={(e) => onSortChange(e.target.value)}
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
                      onClick={() => onSelectBrand('all')}
                    >
                      All Brands
                    </button>
                    {brands.map((brand) => (
                      <button
                        key={brand.id}
                        type="button"
                        className={`brand-pill${
                          selectedBrand === brand.slug ? ' active' : ''
                        }`}
                        onClick={() =>
                          onSelectBrand(
                            selectedBrand === brand.slug ? 'all' : brand.slug
                          )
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
                        className={`brand-pill${
                          priceRange === range.id ? ' active' : ''
                        }`}
                        onClick={() => onSelectPriceRange(range.id)}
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
                Showing <strong>{filteredProducts.length}</strong> matching items
                {searchQuery.trim() && (
                  <strong className="active-filter-tag">
                    &ldquo;{searchQuery.trim()}&rdquo;
                  </strong>
                )}
                {selectedCategory !== 'All' && (
                  <strong className="active-filter-tag">· {selectedCategory}</strong>
                )}
                {activeBrand && (
                  <strong className="active-filter-tag">· {activeBrand.name}</strong>
                )}
                {priceRange !== 'all' && (
                  <strong className="active-filter-tag">
                    · {PRICE_RANGES.find((r) => r.id === priceRange)?.label}
                  </strong>
                )}
                {collection !== 'all' && (
                  <strong className="active-filter-tag">
                    · {collection.toUpperCase()}
                  </strong>
                )}
              </div>
              <button type="button" className="reset-link" onClick={onResetFilters}>
                Clear all
              </button>
            </div>
          )}

          {loading ? (
            <div className="empty-box">
              <div>Loading catalog...</div>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="empty-box">
              <h3>
                {collection === 'wishlist'
                  ? 'No saved items yet'
                  : 'No products match your filter'}
              </h3>
              <p>
                {collection === 'wishlist'
                  ? 'Tap the heart icon on any product card to save tools for later.'
                  : 'Try clearing a filter or searching another keyword.'}
              </p>
              <button type="button" className="btn-primary" onClick={onResetFilters}>
                Show All Products
              </button>
            </div>
          ) : (
            <>
              <div
                className={`products-grid${compactCards ? ' products-grid-compact' : ''}`}
              >
                {displayedProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                    onInspect={onInspectProduct}
                    onAddToCart={onAddToCart}
                  />
                ))}
              </div>

              {filteredProducts.length > visibleLimit && (
                <div className="load-more-bar">
                  <div className="load-more-meta">
                    Showing {displayedProducts.length} of {filteredProducts.length}{' '}
                    products
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setVisibleLimit((prev) => prev + PAGE_STEP)}
                  >
                    Load More Products (
                    {Math.min(PAGE_STEP, filteredProducts.length - visibleLimit)} more)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
