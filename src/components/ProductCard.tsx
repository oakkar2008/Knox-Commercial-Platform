import { useState } from 'react';
import { Check, Minus, Plus, Star } from 'lucide-react';
import type { Product } from '../types';
import { formatPrice } from '../api/client';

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
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const outOfStock = product.stockCount <= 0;

  async function handleAdd() {
    if (outOfStock) return;
    await onAddToCart(product, quantity);
    setAdded(true);
    setQuantity(1);
    window.setTimeout(() => setAdded(false), 1400);
  }

  return (
    <article
      className="product-card"
      style={{ animationDelay: `${Math.min(index, 7) * 40}ms` }}
    >
      <div
        className="product-photo-box"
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
        {product.badge && (
          <span className={`product-badge${product.badge === 'NEW' ? ' light' : ''}`}>
            {product.badge}
          </span>
        )}
        <span className="quick-view-pill">Quick View</span>
      </div>

      <div className="product-content">
        <div className="product-top-meta">
          <span className="product-brand">{product.brand.name}</span>
          <span className="rating-pill">
            <Star size={11} fill="#121215" stroke="#121215" />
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
            <span className="price-now">{formatPrice(product.priceCents)}</span>
            {product.compareAtCents && (
              <span className="price-old">{formatPrice(product.compareAtCents)}</span>
            )}
          </div>
          <span className="stock-tag">
            <span className="stock-dot" />
            {outOfStock ? 'Sold out' : `${product.stockCount} left`}
          </span>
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
