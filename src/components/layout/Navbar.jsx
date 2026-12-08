import { MapPin, Moon, RefreshCw, Search, Sun } from 'lucide-react';
import { Link } from 'react-router';
import { useShell } from '../../context/ShellContext';
import { useWeather } from '../../context/WeatherContext';
import { ATMOSPHERE_MOODS, formatUpdatedAgo } from '../../utils/weatherCodes';
import { AtmosLogo, Button } from '../common';
import './Navbar.css';

/**
 * Top Command Bar:
 * - Mobile/tablet ATMOS mark (hidden on >= 1024px where Sidebar displays logo)
 * - Global location search trigger (Ctrl+K)
 * - Atmosphere mood selector (Auto follows live weather or manual override)
 * - Live manual Refresh trigger with rate-limit cooldown protection
 * - Unit (°C / °F) and Theme (Obsidian / Limestone) toggles
 */
export default function Navbar() {
  const {
    theme,
    toggleTheme,
    moodOverride,
    setMoodOverride,
    unit,
    toggleUnit,
    setSearchOpen,
  } = useShell();

  const {
    activeLocation,
    isRefreshing,
    lastUpdated,
    isCooldownActive,
    refreshWeather,
  } = useWeather();

  const isLight = theme === 'light';

  return (
    <header className="atmos-navbar">
      <div className="atmos-container atmos-navbar__inner">
        <div className="atmos-navbar__left">
          <Link to="/" className="atmos-navbar__brand" aria-label="ATMOS Home">
            <AtmosLogo size="sm" />
          </Link>

          <button
            type="button"
            className="atmos-search-trigger"
            onClick={() => setSearchOpen(true)}
            aria-label="Open global location search (Ctrl+K)"
          >
            <Search size={15} className="atmos-search-trigger__icon" aria-hidden="true" />
            <span className="atmos-search-trigger__label">
              <MapPin size={13} aria-hidden="true" />
              {activeLocation.name}
              {activeLocation.country ? `, ${activeLocation.country}` : ''}
            </span>
            <kbd className="atmos-search-trigger__kbd">Ctrl K</kbd>
          </button>
        </div>

        <div className="atmos-navbar__controls">
          <label className="atmos-select-wrap">
            <span className="sr-only">Atmosphere mood</span>
            <select
              className="atmos-select"
              value={moodOverride}
              onChange={(event) => setMoodOverride(event.target.value)}
              aria-label="Atmosphere mood"
            >
              {ATMOSPHERE_MOODS.map((item) => (
                <option key={item.id} value={item.id}>
                  Mood: {item.label}
                </option>
              ))}
            </select>
          </label>

          <Button
            variant="ghost"
            size="sm"
            onClick={refreshWeather}
            disabled={isRefreshing || isCooldownActive}
            title={
              isCooldownActive
                ? `Updated ${formatUpdatedAgo(lastUpdated)} (60s cooldown active)`
                : `Refresh weather (${formatUpdatedAgo(lastUpdated)})`
            }
            aria-label="Refresh live weather"
            leftIcon={
              <RefreshCw
                size={14}
                className={isRefreshing ? 'atmos-btn__spinner' : ''}
                aria-hidden="true"
              />
            }
          >
            <span className="atmos-navbar__theme-label">
              {isRefreshing ? 'Syncing' : formatUpdatedAgo(lastUpdated)}
            </span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={toggleUnit}
            aria-label={`Switch temperature unit to degrees ${unit === 'C' ? 'Fahrenheit' : 'Celsius'}`}
          >
            <span className="tabular-nums">&deg;{unit}</span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={toggleTheme}
            aria-label={`Switch to ${isLight ? 'dark obsidian' : 'light limestone'} theme`}
            leftIcon={
              isLight ? (
                <Moon size={15} aria-hidden="true" />
              ) : (
                <Sun size={15} aria-hidden="true" />
              )
            }
          >
            <span className="atmos-navbar__theme-label">
              {isLight ? 'Obsidian' : 'Limestone'}
            </span>
          </Button>
        </div>
      </div>
    </header>
  );
}
