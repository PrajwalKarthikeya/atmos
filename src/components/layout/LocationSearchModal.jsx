import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Clock,
  LocateFixed,
  MapPin,
  Search,
  Star,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useShell } from '../../context/ShellContext';
import { MAX_SAVED_LOCATIONS, useWeather } from '../../context/WeatherContext';
import { useDebounce } from '../../hooks/useDebounce';
import { formatCoords } from '../../utils/weatherCodes';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  InputField,
  SkeletonBlock,
} from '../common';
import './LocationSearchModal.css';

/**
 * Global Location Search Modal powered by Open-Meteo Geocoding API.
 * Supports debounced live search, GPS geolocation, and Save/Favorite pinning (max 3 saved).
 */
export default function LocationSearchModal() {
  const { searchOpen, setSearchOpen } = useShell();
  const {
    activeLocation,
    recentLocations,
    savedLocations,
    favoriteIds,
    selectLocation,
    saveLocation,
    removeSavedLocation,
    toggleFavorite,
    searchPlaces,
    useMyLocation,
    geoError,
    clearGeoError,
  } = useWeather();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [saveNotice, setSaveNotice] = useState('');

  const debouncedQuery = useDebounce(query, 350);
  const modalRef = useRef(null);

  useEffect(() => {
    if (!searchOpen) {
      setQuery('');
      setResults([]);
      setSearchError('');
      setSaveNotice('');
      clearGeoError();
      return;
    }

    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setSearchOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);
    const timer = setTimeout(() => {
      modalRef.current?.querySelector('input')?.focus();
    }, 40);

    return () => {
      window.removeEventListener('keydown', handleEscape);
      clearTimeout(timer);
    };
  }, [searchOpen, setSearchOpen, clearGeoError]);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!searchOpen || trimmed.length < 2) {
      setResults([]);
      setIsSearching(false);
      setSearchError('');
      return undefined;
    }

    let cancelled = false;
    setIsSearching(true);
    setSearchError('');

    searchPlaces(trimmed)
      .then((places) => {
        if (!cancelled) {
          setResults(places);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setSearchError(err?.message || 'Unable to search locations right now.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsSearching(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, searchOpen, searchPlaces]);

  const handleChoose = (loc) => {
    selectLocation(loc);
    setSearchOpen(false);
  };

  const handleUseMyLocation = () => {
    useMyLocation();
    setSearchOpen(false);
  };

  const handleToggleSave = (loc) => {
    setSaveNotice('');
    const isSaved = savedLocations.some((s) => s.id === loc.id);
    if (isSaved) {
      removeSavedLocation(loc.id);
    } else {
      const res = saveLocation(loc);
      if (!res.ok) setSaveNotice(res.reason);
    }
  };

  const handleToggleFav = (loc) => {
    setSaveNotice('');
    const res = toggleFavorite(loc);
    if (!res.ok) setSaveNotice(res.reason);
  };

  const showLiveResults = debouncedQuery.trim().length >= 2;
  const listToDisplay = showLiveResults ? results : recentLocations;

  return (
    <AnimatePresence>
      {searchOpen && (
        <motion.div
          className="atmos-search-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => setSearchOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Global location search"
        >
          <motion.div
            ref={modalRef}
            className="atmos-search-dialog"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="atmos-search-dialog__header">
              <div className="atmos-search-dialog__title-row">
                <Badge variant="calm" dot>
                  Live Geocoding
                </Badge>
                <span className="atmos-search-dialog__hint tabular-nums">
                  Saved: {savedLocations.length}/{MAX_SAVED_LOCATIONS}
                </span>
              </div>
              <button
                type="button"
                className="atmos-search-dialog__close"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <InputField
              label="Search any city worldwide"
              hideLabel
              placeholder="Search any city (e.g., Tokyo, London, Mumbai, New York)..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onClear={() => setQuery('')}
              leftIcon={<Search size={16} aria-hidden="true" />}
              helperText={
                query.trim().length === 1
                  ? 'Type at least 2 characters to search globally.'
                  : undefined
              }
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2)' }}>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<LocateFixed size={14} aria-hidden="true" />}
                onClick={handleUseMyLocation}
              >
                Use My Location
              </Button>
              {(geoError || saveNotice) && (
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--status-caution)' }}>
                  {geoError || saveNotice}
                </span>
              )}
            </div>

            <div className="atmos-search-results">
              <span className="atmos-search-section-label">
                {showLiveResults ? (
                  'Global Search Results'
                ) : (
                  <>
                    <Clock size={12} aria-hidden="true" /> Recent &amp; Starter Stations
                  </>
                )}
              </span>

              {isSearching && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <SkeletonBlock width="100%" height="3.25rem" radius="var(--radius-md)" />
                  <SkeletonBlock width="100%" height="3.25rem" radius="var(--radius-md)" />
                </div>
              )}

              {!isSearching && searchError && (
                <ErrorState
                  title="Location search unavailable"
                  description={searchError}
                />
              )}

              {!isSearching && !searchError && showLiveResults && listToDisplay.length === 0 && (
                <EmptyState
                  title="No matching locations found"
                  description={`No places matched "${debouncedQuery.trim()}". Check spelling or try a nearby major city.`}
                />
              )}

              {!isSearching && !searchError && listToDisplay.length > 0 && (
                <ul className="atmos-search-list">
                  {listToDisplay.map((loc) => {
                    const isSelected = loc.id === activeLocation.id;
                    const isSaved = savedLocations.some((s) => s.id === loc.id);
                    const isFav = favoriteIds.includes(loc.id);

                    return (
                      <li key={loc.id} className="atmos-search-row">
                        <button
                          type="button"
                          className={`atmos-search-option ${
                            isSelected ? 'is-selected' : ''
                          }`}
                          onClick={() => handleChoose(loc)}
                        >
                          <div className="atmos-search-option__main">
                            <MapPin
                              size={16}
                              className="atmos-search-option__pin"
                              aria-hidden="true"
                            />
                            <div>
                              <div className="atmos-search-option__name">
                                {loc.name}
                                {loc.country ? `, ${loc.country}` : ''}
                              </div>
                              <div className="atmos-search-option__meta">
                                {loc.region ? `${loc.region} · ` : ''}
                                <span className="tabular-nums">
                                  {formatCoords(loc.latitude, loc.longitude)}
                                </span>
                              </div>
                            </div>
                          </div>
                          {typeof loc.elevation === 'number' && (
                            <span className="atmos-search-option__cond tabular-nums">
                              {loc.elevation} m
                            </span>
                          )}
                        </button>

                        <div className="atmos-search-row__actions">
                          <button
                            type="button"
                            className={`atmos-search-icon-btn ${isSaved ? 'is-active' : ''}`}
                            onClick={() => handleToggleSave(loc)}
                            aria-label={isSaved ? `Remove ${loc.name} from saved` : `Save ${loc.name}`}
                            title={isSaved ? 'Saved' : 'Save location'}
                          >
                            {isSaved ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                          </button>
                          <button
                            type="button"
                            className={`atmos-search-icon-btn ${isFav ? 'is-active' : ''}`}
                            onClick={() => handleToggleFav(loc)}
                            aria-label={isFav ? `Unfavorite ${loc.name}` : `Favorite ${loc.name}`}
                            title={isFav ? 'Favorite' : 'Mark favorite'}
                          >
                            <Star size={15} fill={isFav ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
