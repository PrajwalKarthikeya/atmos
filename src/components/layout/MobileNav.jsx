import { NavLink } from 'react-router';
import { NAV_ITEMS } from '../../utils/navigation';
import './MobileNav.css';

/**
 * Fixed bottom dock for mobile screens (< 768px) with >= 44px touch targets.
 */
export default function MobileNav() {
  return (
    <nav className="atmos-mobile-nav" aria-label="Mobile navigation">
      {NAV_ITEMS.map(({ path, shortLabel, icon: Icon }) => (
        <NavLink
          key={path}
          to={path}
          end={path === '/'}
          className={({ isActive }) =>
            `atmos-mobile-nav__item ${isActive ? 'is-active' : ''}`
          }
        >
          <Icon size={18} aria-hidden="true" />
          <span>{shortLabel}</span>
        </NavLink>
      ))}
    </nav>
  );
}
