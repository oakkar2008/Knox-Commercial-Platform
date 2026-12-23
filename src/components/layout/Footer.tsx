interface FooterProps {
  onOpenAbout: () => void;
  variant?: 'default' | 'dark';
}

export function Footer({ onOpenAbout, variant = 'default' }: FooterProps) {
  return (
    <footer className={`footer${variant === 'dark' ? ' footer-home-dark' : ''}`}>
      <div className="container footer-three-col">
        <div className="footer-left">
          &copy; {new Date().getFullYear()} Knox Hardware. All rights reserved.
        </div>

        <div className="footer-center">
          <button type="button" className="footer-about-btn" onClick={onOpenAbout}>
            About Us
          </button>
        </div>

        <div className="footer-right">
          Developer: <strong className="footer-dev-name">Oakkar Thet Kyaw Oo</strong>
        </div>
      </div>
    </footer>
  );
}
