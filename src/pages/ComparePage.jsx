import { useEffect, useState } from 'react';
import { BookmarkPlus, MapPin, RotateCcw, Search } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router';
import {
  Badge,
  Button,
  EmptyState,
  InputField,
  SkeletonBlock,
  SurfaceCard,
} from '../components/common';
import { LocationCard, MultiCityComparison } from '../components/locations';
import { useShell } from '../context/ShellContext';
import { MAX_SAVED_LOCATIONS, useWeather } from '../context/WeatherContext';
import { useDebounce } from '../hooks/useDebounce';
import { formatCoords } from '../utils/weatherCodes';

/**
 * Multi-Location Management & Comparison Page (/compare).
 * - Global inline city search + Save up to 3 locations + Favorite pinning
 * - Rich live LocationCards with one-click switching & forecast jump
 * - 2-to-4 City Comparison Studio (Temperature, Rainfall, Humidity, Wind)
 */
export default function ComparePage() {
  const { unit, setSearchOpen } = useShell();
  const {
    activeLocation,
    savedLocations,
    favoriteIds,
    compareIds,
    stationPool,
    selectLocation,
    saveLocation,
    removeSavedLocation,
    toggleFavorite,
    restoreDefaultSaved,
    toggleCompareLocation,
    searchPlaces,
    getWeatherForLocation,
  } = useWeather();

  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [notice, setNotice] = useState('');

  const debouncedQuery = useDebounce(query, 350);

  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return undefined;
    }

    let cancelled = false;
    setSearching(true);
    searchPlaces(trimmed)
      .then((places) => {
        if (!cancelled) setResults(places.slice(0, 5));
      })
      .catch(() => {
        if (!cancelled) setResults([]);
      })
      .finally(() => {
        if (!cancelled) setSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, searchPlaces]);

  const handleSave = (loc) => {
    setNotice('');
    const res = saveLocation(loc);
    if (!res.ok) {
      setNotice(res.reason);
    } else {
      setQuery('');
      setResults([]);
    }
  };

  const handleFavorite = (loc) => {
    setNotice('');
    const res = toggleFavorite(loc);
    if (!res.ok) setNotice(res.reason);
  };

  const handleOpenForecast = (loc) => {
    selectLocation(loc);
    navigate(`/forecast?city=${encodeURIComponent(loc.id)}`);
  };

  return (
    <motion.div
      className="atmos-section"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
    >
      <div className="atmos-section-header">
        <div>
          <span className="atmos-eyebrow">Global Stations</span>
          <h1>Saved Locations &amp; Comparison</h1>
        </div>
        <Badge variant="solar" className="tabular-nums">
          Saved {savedLocations.length} / {MAX_SAVED_LOCATIONS}
        </Badge>
      </div>

      {/* Inline Global City Search to add/switch locations */}
      <SurfaceCard variant="default" padding="md">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <InputField
            label="Add or switch global city"
            placeholder="Search any city worldwide to save (up to 3) or compare..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onClear={() => setQuery('')}
            leftIcon={<Search size={16} aria-hidden="true" />}
          />

          {notice && <Badge variant="caution">{notice}</Badge>}

          {searching && (
            <SkeletonBlock width="100%" height="2.75rem" radius="var(--radius-md)" />
          )}

          {!searching && results.length > 0 && (
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
              }}
            >
              {results.map((loc) => {
                const alreadySaved = savedLocations.some((s) => s.id === loc.id);
                return (
                  <li
                    key={loc.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-3)',
                      borderRadius: 'var(--radius-md)',
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: 'var(--surface-elevated)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                      <MapPin size={15} style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
                      <div>
                        <strong style={{ fontSize: 'var(--text-sm)' }}>
                          {loc.name}
                          {loc.country ? `, ${loc.country}` : ''}
                        </strong>
                        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
                          {loc.region ? `${loc.region} · ` : ''}
                          {formatCoords(loc.latitude, loc.longitude)}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          selectLocation(loc);
                          setQuery('');
                          setResults([]);
                        }}
                      >
                        Switch
                      </Button>
                      <Button
                        size="sm"
                        variant={alreadySaved ? 'secondary' : 'primary'}
                        disabled={alreadySaved}
                        leftIcon={<BookmarkPlus size={14} aria-hidden="true" />}
                        onClick={() => handleSave(loc)}
                      >
                        {alreadySaved ? 'Saved' : 'Save'}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </SurfaceCard>

      {/* Saved & Favorite Location Cards (Max 3) */}
      {savedLocations.length === 0 ? (
        <EmptyState
          title="No saved locations"
          description="Save up to 3 cities using the search bar above or restore the starter locations."
          action={
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <Button
                size="sm"
                variant="primary"
                leftIcon={<RotateCcw size={14} aria-hidden="true" />}
                onClick={restoreDefaultSaved}
              >
                Restore Starter Places
              </Button>
              <Button
                size="sm"
                variant="secondary"
                leftIcon={<Search size={14} aria-hidden="true" />}
                onClick={() => setSearchOpen(true)}
              >
                Open Global Search
              </Button>
            </div>
          }
        />
      ) : (
        <div className="atmos-grid-3">
          {savedLocations.map((loc) => (
            <LocationCard
              key={loc.id}
              location={loc}
              unit={unit}
              isActive={loc.id === activeLocation.id}
              isFavorite={favoriteIds.includes(loc.id)}
              isCompared={compareIds.includes(loc.id)}
              getWeatherForLocation={getWeatherForLocation}
              onSelect={selectLocation}
              onToggleFavorite={handleFavorite}
              onToggleCompare={toggleCompareLocation}
              onOpenForecast={handleOpenForecast}
              onRemove={removeSavedLocation}
            />
          ))}
        </div>
      )}

      {/* Multi-City Comparison (2-4 Cities) */}
      <MultiCityComparison
        stationPool={stationPool}
        compareIds={compareIds}
        onToggleCompare={toggleCompareLocation}
        getWeatherForLocation={getWeatherForLocation}
        unit={unit}
      />
    </motion.div>
  );
}
