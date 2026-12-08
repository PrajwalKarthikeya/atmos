import { PanelLeftClose, PanelLeftOpen, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { Link, NavLink } from 'react-router';
import { useShell } from '../../context/ShellContext';
import { MAX_SAVED_LOCATIONS, useWeather } from '../../context/WeatherContext';
import { NAV_ITEMS } from '../../utils/navigation';
import { formatCoords, formatTemp } from '../../utils/weatherCodes';
import { AtmosLogo, Badge } from '../common';
import './Sidebar.css';

/**
 * Collapsible desktop navigation rail (>= 1024px) with animated active indicator,
 * saved/favorite station quick-switcher (max 3), and live active station summary.
 */
export default function Sidebar() {
  const { unit, sidebarCollapsed, toggleSidebar } = useShell();
  const {
    activeLocation,
    savedLocations,
    favoriteIds,
    selectLocation,
    weather,
    isLoading,
    isRefreshing,
  } = useWeather();

  return (
    <aside
      className={`atmos-sidebar ${sidebarCollapsed ? 'is-collapsed' : ''}`}
      aria-label="Primary sidebar"
    >
      <div className="atmos-sidebar__top">
        <Link to="/" className="atmos-sidebar__brand" aria-label="ATMOS Home">
          <AtmosLogo
            variant={sidebarCollapsed ? 'mark' : 'full'}
            size="sm"
            showSubtitle={!sidebarCollapsed}
          />
        </Link>

        <button
          type="button"
          className="atmos-sidebar__collapse"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen size={16} aria-hidden="true" />
          ) : (
            <PanelLeftClose size={16} aria-hidden="true" />
          )}
        </button>
      </div>

      <nav className="atmos-sidebar__nav" aria-label="Sidebar routes">
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            title={sidebarCollapsed ? label : undefined}
            className={({ isActive }) =>
              `atmos-sidebar__link ${isActive ? 'is-active' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="atmos-sidebar-indicator"
                    className="atmos-sidebar__indicator"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon size={18} className="atmos-sidebar__icon" aria-hidden="true" />
                {!sidebarCollapsed && <span>{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {!sidebarCollapsed && savedLocations.length > 0 && (
        <div className="atmos-sidebar__saved" aria-label="Saved locations quick switcher">
          <div className="atmos-sidebar__saved-head">
            <span>Saved Places</span>
            <span className="tabular-nums">
              {savedLocations.length}/{MAX_SAVED_LOCATIONS}
            </span>
          </div>
          <ul className="atmos-sidebar__saved-list">
            {savedLocations.map((loc) => {
              const isCurrent = loc.id === activeLocation.id;
              const isFav = favoriteIds.includes(loc.id);
              return (
                <li key={loc.id}>
                  <button
                    type="button"
                    className={`atmos-sidebar__saved-btn ${isCurrent ? 'is-active' : ''}`}
                    onClick={() => selectLocation(loc)}
                  >
                    <span className="atmos-sidebar__saved-name">{loc.name}</span>
                    {isFav && (
                      <Star
                        size={12}
                        fill="currentColor"
                        className="atmos-sidebar__saved-star"
                        aria-label="Favorite"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {!sidebarCollapsed && (
        <div className="atmos-sidebar__footer">
          <Badge variant={weather ? 'calm' : 'neutral'} dot>
            {isLoading && !weather
              ? 'Syncing...'
              : isRefreshing
                ? 'Updating...'
                : 'Live · Open-Meteo'}
          </Badge>
          <div className="atmos-sidebar__station">
            <span className="atmos-sidebar__city">{activeLocation.name}</span>
            <span className="atmos-sidebar__temp tabular-nums">
              {formatTemp(weather?.current?.tempC, unit)}
            </span>
          </div>
          <span className="atmos-sidebar__coords tabular-nums">
            {formatCoords(activeLocation.latitude, activeLocation.longitude)}
          </span>
        </div>
      )}
    </aside>
  );
}
