import { Outlet } from 'react-router';
import AtmosphericBackdrop from '../weather/AtmosphericBackdrop';
import Footer from './Footer';
import LocationSearchModal from './LocationSearchModal';
import MobileNav from './MobileNav';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

/**
 * Shared responsive shell wrapping every routed page in ATMOS:
 * - Desktop (>= 1024px): Collapsible Sidebar + Top Command Bar + Main Workspace
 * - Tablet/Mobile (< 1024px): Top Command Bar + Main Workspace + Bottom Mobile Dock
 */
export default function AppLayout() {
  return (
    <div className="atmos-shell-frame">
      <AtmosphericBackdrop />
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <Sidebar />

      <div className="atmos-shell-body" style={{ position: 'relative', zIndex: 1 }}>
        <Navbar />

        <main id="main-content" className="atmos-main">
          <div className="atmos-container">
            <Outlet />
          </div>
        </main>

        <Footer />
      </div>

      <MobileNav />
      <LocationSearchModal />
    </div>
  );
}
