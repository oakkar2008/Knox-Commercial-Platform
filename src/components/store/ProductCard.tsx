import { useState } from 'react';
import { Check, Heart, Minus, Plus, Star } from 'lucide-react';
import type { Product } from '../../types';
import { usePreferences } from '../../context/PreferencesContext';

interface ProductCardProps {
  product: Product;
  index: number;
  onInspect: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => Promise<void> | void;
}

export function ProductCard({
  product,
  index,
  onInspect,
  onAddToCart,
}: ProductCardProps) {
  const { formatMoney, wishlistIds, toggleWishlist } = usePreferences();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const outOfStock = product.stockCount <= 0;
  const saved = wishlistIds.includes(product.id);
  const discountPct =
    product.compareAtCents && product.compareAtCents > product.priceCents
      ? Math.round((1 - product.priceCents / product.compareAtCents) * 100)
      : null;

  function handleAdd() {
    if (outOfStock) return;
    setAdded(true);
    const qtyToAdd = quantity;
    setQuantity(1);
    onAddToCart(product, qtyToAdd);
    window.setTimeout(() => setAdded(false), 1200);
  }

  return (
    <article
      className="product-card"
      style={{ animationDelay: `${Math.min(index, 11) * 30}ms` }}
    >
      <div className="product-photo-box">
        <div
          className="product-photo-click"
          onClick={() => onInspect(product)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onInspect(product);
            }
          }}
        >
          <img src={product.imageUrl} alt={product.name} loading="lazy" />
        </div>

        {discountPct ? (
          <span className="product-badge">-{discountPct}%</span>
        ) : product.badge ? (
          <span className={`product-badge${product.badge === 'New' ? ' light' : ''}`}>
            {product.badge}
          </span>
        ) : null}

        <button
          type="button"
          className={`wishlist-btn${saved ? ' active' : ''}`}
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? 'Remove from saved items' : 'Save item'}
        >
          <Heart size={14} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-content">
        <div className="product-top-meta">
          <span className="product-brand">{product.brand.name}</span>
          <span className="rating-pill">
            <Star size={11} fill="currentColor" stroke="currentColor" />
            <span className="rating-score">{product.rating.toFixed(1)}</span>
          </span>
        </div>

        <button
          type="button"
          className="product-name-btn"
          onClick={() => onInspect(product)}
        >
          {product.name}
        </button>

        <p className="product-summary">{product.shortDescription}</p>

        <div className="product-price-row">
          <div className="price-group">
            <span className="price-now">{formatMoney(product.priceCents)}</span>
            {product.compareAtCents && (
              <span className="price-old">{formatMoney(product.compareAtCents)}</span>
            )}
          </div>
          {outOfStock ? (
            <span className="stock-tag sold-out">Sold out</span>
          ) : product.stockCount <= 3 ? (
            <span className="stock-tag">Low stock</span>
          ) : null}
        </div>

        <div className="card-buy-row">
          <div className="qty-box" aria-label={`Quantity for ${product.name}`}>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1 || outOfStock}
              aria-label="Decrease quantity"
            >
              <Minus size={12} />
            </button>
            <span>{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(product.stockCount, q + 1))}
              disabled={quantity >= product.stockCount || outOfStock}
              aria-label="Increase quantity"
            >
              <Plus size={12} />
            </button>
          </div>

          <button
            type="button"
            className={`add-btn${added ? ' added' : ''}`}
            disabled={outOfStock}
            onClick={handleAdd}
          >
            {added ? (
              <>
                <Check size={14} />
                <span>Added</span>
              </>
            ) : (
              <span>{outOfStock ? 'Sold Out' : 'Add to Cart'}</span>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
