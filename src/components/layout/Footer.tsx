interface FooterProps {
  onGoHome: () => void;
  onOpenAbout: () => void;
  onOpenSettings: () => void;
}

export function Footer({ onGoHome, onOpenAbout, onOpenSettings }: FooterProps) {
  return (
    <footer className="footer">
      <div className="container footer-slim-row">
        <div className="footer-brand-mini">
          <span className="footer-name">Knox</span>
          <span className="footer-copy">&copy; {new Date().getFullYear()}</span>
        </div>

        <div className="footer-slim-links">
          <button type="button" className="footer-link" onClick={onGoHome}>
            Home
          </button>
          <button type="button" className="footer-link" onClick={onOpenAbout}>
            About Us
          </button>
          <button type="button" className="footer-link" onClick={onOpenSettings}>
            Settings
          </button>
        </div>
      </div>
    </footer>
  );
}
