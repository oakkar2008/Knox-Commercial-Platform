import { useEffect } from 'react';
import { Mail, MapPin, ShieldCheck, Truck, X } from 'lucide-react';
import { KnoxMark } from '../layout/Header';

interface AboutModalProps {
  open: boolean;
  productCount: number;
  brandCount: number;
  onClose: () => void;
}

export function AboutModal({
  open,
  productCount,
  brandCount,
  onClose,
}: AboutModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="About Knox"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal modal-md">
        <div className="panel-head">
          <div className="panel-head-left">
            <KnoxMark />
            <h2 className="panel-title">About Knox</h2>
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close about dialog"
          >
            <X size={18} />
          </button>
        </div>

        <div className="panel-body panel-body-padded about-body">
          <p className="about-lead">
            Knox is an online hardware storefront focused on practical workspace gear,
            electronics repair instruments, studio audio equipment, and high-output desk
            power systems.
          </p>

          <p className="about-text">
            Instead of listing thousands of unverified listings, we stock{' '}
            <strong>{productCount}</strong> tested tools from{' '}
            <strong>{brandCount}</strong> specialist hardware makers — covering CNC
            mechanical keyboards, GaN charging stations, Thunderbolt docks, digital
            multimeters, soldering stations, and external NVMe storage.
          </p>

          <div className="about-highlights-grid">
            <div className="about-box">
              <ShieldCheck size={18} />
              <h3>2-Year Direct Warranty</h3>
              <p>
                Every tool sold on Knox carries direct hardware replacement support for
                manufacturing defects.
              </p>
            </div>

            <div className="about-box">
              <Truck size={18} />
              <h3>48-Hour Dispatch</h3>
              <p>
                In-stock items ship within two business days, with complimentary insured
                shipping on orders above $250.
              </p>
            </div>

            <div className="about-box">
              <Mail size={18} />
              <h3>Direct Support</h3>
              <p>
                Reach our team at <strong>support@knox-store.com</strong> Monday through
                Friday for order or technical assistance.
              </p>
            </div>

            <div className="about-box">
              <MapPin size={18} />
              <h3>Global Fulfillment</h3>
              <p>
                Partner inventory hubs across North America, Europe, and Southeast Asia
                with 30-day returns.
              </p>
            </div>
          </div>

          <div className="about-dev-credit">
            <span>Developer:</span> <strong>Oakkar Thet Kyaw Oo</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
