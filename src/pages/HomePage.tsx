import { ArrowRight, LogIn, Shield } from 'lucide-react';
import type { User } from '../types';
import { usePreferences } from '../context/PreferencesContext';
import { InteractiveCanvas } from '../components/common/InteractiveCanvas';
import { UserAvatar } from '../components/common/UserAvatar';
import { Footer } from '../components/layout/Footer';
import { KnoxMark } from '../components/layout/Header';

interface HomePageProps {
  user: User | null;
  authDrawerOpen: boolean;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
  onOpenAbout: () => void;
  onEnterStore: () => void;
  onEnterCategory: (category: string) => void;
}

const DEPARTMENTS = [
  'Input & Control',
  'Diagnostic Tools',
  'Power & Docks',
  'Audio & Optics',
];

export function HomePage({
  user,
  authDrawerOpen,
  onOpenAuth,
  onOpenAccount,
  onOpenAdmin,
  onOpenAbout,
  onEnterStore,
  onEnterCategory,
}: HomePageProps) {
  const { interactiveEffects } = usePreferences();

  return (
    <div className={`home-full-stage${authDrawerOpen ? ' is-recessed' : ''}`}>
      <InteractiveCanvas enabled={interactiveEffects} />

      <header className="home-full-header">
        <div className="container home-full-nav">
          <button
            type="button"
            className="logo-btn home-logo-light"
            onClick={onEnterStore}
            aria-label="Knox Store"
          >
            <KnoxMark />
            <span className="knox-wordmark">Knox</span>
          </button>

          <div className="home-nav-actions">
            {user ? (
              <>
                {user.role === 'admin' && (
                  <button
                    type="button"
                    className="home-ghost-btn"
                    onClick={onOpenAdmin}
                  >
                    <Shield size={14} />
                    <span>Admin</span>
                  </button>
                )}
                <button
                  type="button"
                  className="home-user-pill"
                  onClick={onOpenAccount}
                >
                  <UserAvatar
                    avatarUrl={user.avatarUrl}
                    name={user.fullName}
                    size={26}
                  />
                  <span>{user.fullName.split(' ')[0]}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="home-login-cta"
                onClick={() => onOpenAuth('login')}
              >
                <LogIn size={15} />
                <span>Log in</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container home-intro-center">
        <div className="home-intro-box">
          <div className="home-kicker">KNOX HARDWARE</div>
          <h1 className="home-intro-title">
            Tools built for the desk and the workbench.
          </h1>
          <p className="home-intro-desc">
            Mechanical keyboards, desktop GaN power, studio audio, and precision
            electronics instruments.
          </p>

          <div className="home-intro-actions">
            <button
              type="button"
              className="home-primary-cta"
              onClick={onEnterStore}
            >
              <span>Enter Store</span>
              <ArrowRight size={16} className="btn-arrow" />
            </button>
          </div>

          <div className="home-dept-row" aria-label="Product departments">
            {DEPARTMENTS.map((dept) => (
              <button
                key={dept}
                type="button"
                className="home-dept-pill"
                onClick={() => onEnterCategory(dept)}
              >
                {dept}
              </button>
            ))}
          </div>
        </div>
      </main>

      <Footer variant="dark" onOpenAbout={onOpenAbout} />
    </div>
  );
}
