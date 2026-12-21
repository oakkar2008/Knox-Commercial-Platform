import { useState } from 'react';
import { Check, Minus, Plus, Star } from 'lucide-react';
import type { Product } from '../types';
import { formatPrice } from '../lib/api';

interface ProductCardProps {
  product: Product;
  onInspect: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => Promise<void> | void;
}

export function ProductCard({
  product,
  onInspect,
  onAddToCart,
}: ProductCardProps) {
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const outOfStock = product.stockCount <= 0;

  async function handleAdd() {
    if (outOfStock) return;
    await onAddToCart(product, quantity);
    setJustAdded(true);
    setQuantity(1);
    window.setTimeout(() => setJustAdded(false), 1400);
  }

  return (
    <article className="product-card">
      <div
        className="product-image-wrap"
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
          <span
            className={`product-badge${
              product.badge === 'NEW' ? ' subtle' : ''
            }`}
          >
            {product.badge}
          </span>
        )}
      </div>

      <div className="product-body">
        <div className="product-meta-row">
          <span className="product-brand-tag">{product.brand.name}</span>
          <span className="product-sku">{product.sku}</span>
        </div>

        <button
          type="button"
          className="product-title-btn"
          onClick={() => onInspect(product)}
        >
          {product.name}
        </button>

        <p className="product-short-desc">{product.shortDescription}</p>

        <div className="product-rating-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Star size={12} fill="#111114" stroke="#111114" />
            <strong style={{ color: '#111114' }}>{product.rating.toFixed(1)}</strong>
            <span>({product.reviewCount})</span>
          </span>
          <span className="stock-indicator">
            <span className="stock-dot" />
            {outOfStock ? 'Out of stock' : `${product.stockCount} in stock`}
          </span>
        </div>

        <div className="product-price-row">
          <span className="price-current">{formatPrice(product.priceCents)}</span>
          {product.compareAtCents && (
            <span className="price-compare">
              {formatPrice(product.compareAtCents)}
            </span>
          )}
        </div>

        <div className="product-card-controls">
          <div className="qty-stepper" aria-label={`Quantity for ${product.name}`}>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1 || outOfStock}
              aria-label="Decrease quantity"
            >
              <Minus size={13} />
            </button>
            <span>{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(product.stockCount, q + 1))}
              disabled={quantity >= product.stockCount || outOfStock}
              aria-label="Increase quantity"
            >
              <Plus size={13} />
            </button>
          </div>

          <button
            type="button"
            className={`add-cart-btn${justAdded ? ' added' : ''}`}
            disabled={outOfStock}
            onClick={handleAdd}
          >
            {justAdded ? (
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
