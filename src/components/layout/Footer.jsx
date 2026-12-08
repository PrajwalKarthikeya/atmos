import { AtmosLogo } from '../common';
import './Footer.css';

/**
 * Application footer with mandatory Open-Meteo, RainViewer, and OpenStreetMap attributions.
 */
export default function Footer() {
  return (
    <footer className="atmos-footer">
      <div className="atmos-container atmos-footer__inner">
        <div className="atmos-footer__brand">
          <AtmosLogo size="sm" />
          <p className="atmos-footer__tagline">
            Atmospheric intelligence for everyday decisions.
          </p>
        </div>

        <p className="atmos-footer__meta">
          Weather by{' '}
          <a
            href="https://open-meteo.com/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'underline', color: 'var(--text-secondary)' }}
          >
            Open-Meteo.com
          </a>{' '}
          (CC BY 4.0) &middot; Radar by{' '}
          <a
            href="https://www.rainviewer.com/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ textDecoration: 'underline', color: 'var(--text-secondary)' }}
          >
            RainViewer
          </a>{' '}
          &middot; Map data &copy; OpenStreetMap contributors.
        </p>
      </div>
    </footer>
  );
}
