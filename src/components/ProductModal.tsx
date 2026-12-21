import { useEffect, useState } from 'react';
import { Check, Minus, Plus, ShieldCheck, Star, X } from 'lucide-react';
import type { Product } from '../types';
import { formatPrice } from '../lib/api';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => Promise<void> | void;
  onBuyNow: (product: Product, quantity: number) => Promise<void> | void;
}

export function ProductModal({
  product,
  onClose,
  onAddToCart,
  onBuyNow,
}: ProductModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    setQuantity(1);
    setAdded(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const outOfStock = product.stockCount <= 0;

  async function handleAdd() {
    if (!product || outOfStock) return;
    await onAddToCart(product, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="panel-header">
          <div>
            <span className="mono" style={{ fontSize: 11, color: '#71717c' }}>
              {product.brand.name} · {product.sku} · {product.category}
            </span>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            aria-label="Close product details"
          >
            <X size={18} />
          </button>
        </div>

        <div className="panel-scroll">
          <div className="product-modal-grid">
            <div className="product-modal-media">
              <img
                src={product.imageUrl}
                alt={product.name}
                className="product-modal-img"
              />

              <div
                style={{
                  marginTop: 20,
                  padding: '14px 16px',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e4e4e8',
                  borderRadius: 8,
                }}
              >
                <div
                  className="mono"
                  style={{
                    fontSize: 10.5,
                    letterSpacing: '0.08em',
                    color: '#71717c',
                    textTransform: 'uppercase',
                  }}
                >
                  Manufacturer Provenance
                </div>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 14,
                    marginTop: 4,
                    color: '#111114',
                  }}
                >
                  {product.brand.name} — {product.brand.origin}
                </div>
                <div style={{ fontSize: 12.5, color: '#4a4a54', marginTop: 3 }}>
                  {product.brand.tagline}
                </div>
              </div>
            </div>

            <div className="product-modal-info">
              <div>
                <h2
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-display)',
                    fontSize: 26,
                    lineHeight: 1.18,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {product.name}
                </h2>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    marginTop: 10,
                    fontSize: 13,
                    color: '#4a4a54',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Star size={14} fill="#111114" stroke="#111114" />
                    <strong style={{ color: '#111114' }}>{product.rating.toFixed(1)}</strong>
                    <span>({product.reviewCount} verified reviews)</span>
                  </span>
                  <span className="stock-indicator">
                    <span className="stock-dot" />
                    {outOfStock ? 'Out of stock' : `${product.stockCount} available`}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                <span className="mono" style={{ fontSize: 28, fontWeight: 600 }}>
                  {formatPrice(product.priceCents)}
                </span>
                {product.compareAtCents && (
                  <span
                    className="mono"
                    style={{
                      fontSize: 15,
                      color: '#71717c',
                      textDecoration: 'line-through',
                    }}
                  >
                    {formatPrice(product.compareAtCents)}
                  </span>
                )}
              </div>

              <p style={{ margin: 0, fontSize: 14, color: '#4a4a54', lineHeight: 1.65 }}>
                {product.description}
              </p>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                <div
                  className="qty-stepper"
                  style={{ width: 116, height: 46 }}
                  aria-label="Quantity selector"
                >
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1 || outOfStock}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stockCount, q + 1))
                    }
                    disabled={quantity >= product.stockCount || outOfStock}
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ flex: 1, minWidth: 160 }}
                  disabled={outOfStock}
                  onClick={handleAdd}
                >
                  {added ? (
                    <>
                      <Check size={16} />
                      <span>Added to Cart</span>
                    </>
                  ) : (
                    <span>
                      Add to Cart · {formatPrice(product.priceCents * quantity)}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  disabled={outOfStock}
                  onClick={() => onBuyNow(product, quantity)}
                >
                  Buy Now
                </button>
              </div>

              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: '#71717c',
                    marginBottom: 8,
                  }}
                >
                  Key Engineering Highlights
                </div>
                <ul className="highlights-list">
                  {product.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div
                  className="mono"
                  style={{
                    fontSize: 11,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: '#71717c',
                    marginBottom: 8,
                  }}
                >
                  Technical Specifications
                </div>
                <table className="specs-table">
                  <tbody>
                    {Object.entries(product.specs).map(([key, value]) => (
                      <tr key={key}>
                        <th>{key}</th>
                        <td>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  color: '#4a4a54',
                }}
              >
                <ShieldCheck size={16} />
                <span>
                  Factory-sealed unit inspected before dispatch. 30-day return window.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
