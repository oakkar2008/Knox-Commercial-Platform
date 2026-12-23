import { useEffect } from 'react';
import {
  Heart,
  Home,
  Info,
  LogIn,
  LogOut,
  Moon,
  Package,
  Shield,
  Sliders,
  Store,
  Sun,
  UserCog,
  X,
} from 'lucide-react';
import type { User } from '../../types';
import { usePreferences } from '../../context/PreferencesContext';
import { UserAvatar } from '../common/UserAvatar';
import { KnoxMark } from './Header';

interface MenuDrawerProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  wishlistCount: number;
  onGoHomePortal: () => void;
  onGoStore: () => void;
  onFilterWishlist: () => void;
  onOpenAccountSettings: (tab?: 'profile' | 'connections' | 'security' | 'orders') => void;
  onOpenGeneralSettings: () => void;
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
  onOpenLogin?: () => void;
  onLogout: () => void;
}

export function MenuDrawer({
  open,
  onClose,
  user,
  wishlistCount,
  onGoHomePortal,
  onGoStore,
  onFilterWishlist,
  onOpenAccountSettings,
  onOpenGeneralSettings,
  onOpenAbout,
  onOpenAdmin,
  onOpenLogin,
  onLogout,
}: MenuDrawerProps) {
  const { resolvedTheme, setTheme } = usePreferences();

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
      className="backdrop drawer-left"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="menu-drawer-box">
        <div className="panel-head">
          <div className="panel-head-left">
            <KnoxMark />
            <span className="knox-wordmark">Knox</span>
          </div>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={17} />
          </button>
        </div>

        <div className="menu-user-card">
          <UserAvatar
            avatarUrl={user?.avatarUrl}
            name={user?.fullName || 'Guest'}
            size={42}
          />
          <div className="menu-user-info">
            <div className="menu-user-name">
              {user ? user.fullName : 'Guest Visitor'}
            </div>
            <div className="menu-user-email">
              {user ? user.email : 'Not logged in'}
            </div>
          </div>
        </div>

        <nav className="menu-nav-list" aria-label="Store menu">
          <div className="menu-section-caption">Navigation</div>

          <button
            type="button"
            className="menu-item-btn"
            onClick={() => {
              onClose();
              onGoHomePortal();
            }}
          >
            <span className="menu-item-left">
              <Home size={16} />
              <span>Home Page</span>
            </span>
          </button>

          <button
            type="button"
            className="menu-item-btn"
            onClick={() => {
              onClose();
              onGoStore();
            }}
          >
            <span className="menu-item-left">
              <Store size={16} />
              <span>Commercial Store</span>
            </span>
          </button>

          <button
            type="button"
            className="menu-item-btn"
            onClick={() => {
              onClose();
              onFilterWishlist();
            }}
          >
            <span className="menu-item-left">
              <Heart size={16} />
              <span>Saved Items</span>
            </span>
            {wishlistCount > 0 && (
              <span className="menu-item-badge">{wishlistCount}</span>
            )}
          </button>

          <div className="menu-section-caption">Account &amp; Preferences</div>

          <button
            type="button"
            className="menu-item-btn"
            onClick={() => {
              onClose();
              if (user) {
                onOpenAccountSettings('profile');
              } else if (onOpenLogin) {
                onOpenLogin();
              } else {
                onGoHomePortal();
              }
            }}
          >
            <span className="menu-item-left">
              <UserCog size={16} />
              <span>Account Settings</span>
            </span>
          </button>

          {user && (
            <button
              type="button"
              className="menu-item-btn"
              onClick={() => {
                onClose();
                onOpenAccountSettings('orders');
              }}
            >
              <span className="menu-item-left">
                <Package size={16} />
                <span>My Orders</span>
              </span>
            </button>
          )}

          <button
            type="button"
            className="menu-item-btn"
            onClick={() => {
              onClose();
              onOpenGeneralSettings();
            }}
          >
            <span className="menu-item-left">
              <Sliders size={16} />
              <span>General Settings</span>
            </span>
            <span className="menu-item-badge">
              {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
            </span>
          </button>

          <button
            type="button"
            className="menu-item-btn"
            onClick={() => {
              onClose();
              onOpenAbout();
            }}
          >
            <span className="menu-item-left">
              <Info size={16} />
              <span>About Us</span>
            </span>
          </button>

          {user?.role === 'admin' && (
            <>
              <div className="menu-section-caption">Administration</div>
              <button
                type="button"
                className="menu-item-btn"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
              >
                <span className="menu-item-left">
                  <Shield size={16} />
                  <span>Admin Console</span>
                </span>
              </button>
            </>
          )}
        </nav>

        <div className="menu-foot">
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            aria-label="Toggle dark or light mode"
          >
            {resolvedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            <span>{resolvedTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          {user ? (
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => {
                onClose();
                onLogout();
              }}
            >
              <LogOut size={14} />
              <span>Log out</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary btn-sm"
              onClick={() => {
                onClose();
                if (onOpenLogin) {
                  onOpenLogin();
                } else {
                  onGoHomePortal();
                }
              }}
            >
              <LogIn size={14} />
              <span>Log in</span>
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
