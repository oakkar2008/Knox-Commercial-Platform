import { useEffect, useState } from 'react';
import { Check, Heart, Minus, Plus, ShieldCheck, Star, X } from 'lucide-react';
import type { Product } from '../../types';
import { usePreferences } from '../../context/PreferencesContext';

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
  const { formatMoney, wishlistIds, toggleWishlist } = usePreferences();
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
  const saved = wishlistIds.includes(product.id);

  async function handleAdd() {
    if (!product || outOfStock) return;
    await onAddToCart(product, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);
  }

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal">
        <div className="panel-head">
          <span className="mono panel-sub">
            {product.brand.name} · {product.sku} · {product.category}
          </span>
          <div className="panel-head-actions">
            <button
              type="button"
              className="close-btn"
              onClick={() => toggleWishlist(product.id)}
              aria-label={saved ? 'Remove from saved' : 'Save product'}
            >
              <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              className="close-btn"
              onClick={onClose}
              aria-label="Close product details"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="panel-body">
          <div className="detail-grid">
            <div className="detail-media">
              <img src={product.imageUrl} alt={product.name} className="detail-img" />

              <div className="brand-info-box">
                <div className="sub-heading">Brand</div>
                <div className="brand-info-title">
                  {product.brand.name} ({product.brand.origin})
                </div>
                <div className="brand-info-sub">{product.brand.tagline}</div>
              </div>
            </div>

            <div className="detail-info">
              <div>
                <h2 className="detail-title">{product.name}</h2>
                <div className="detail-meta">
                  <span className="rating-pill">
                    <Star size={14} fill="currentColor" stroke="currentColor" />
                    <span className="rating-score">{product.rating.toFixed(1)}</span>
                    <span>({product.reviewCount} reviews)</span>
                  </span>
                  <span className="stock-tag">
                    <span className="stock-dot" />
                    {outOfStock ? 'Out of stock' : `${product.stockCount} available`}
                  </span>
                </div>
              </div>

              <div className="detail-price-row">
                <span className="mono detail-price">
                  {formatMoney(product.priceCents)}
                </span>
                {product.compareAtCents && (
                  <span className="price-old">
                    {formatMoney(product.compareAtCents)}
                  </span>
                )}
              </div>

              <p className="detail-desc">{product.description}</p>

              <div className="detail-actions">
                <div className="qty-box qty-box-lg" aria-label="Quantity selector">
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
                      Add to Cart · {formatMoney(product.priceCents * quantity)}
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
                <div className="sub-heading">Highlights</div>
                <ul className="highlights">
                  {product.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="sub-heading">Specifications</div>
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

              <div className="warranty-note">
                <ShieldCheck size={16} />
                <span>Ships factory sealed with a 30-day return window.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
