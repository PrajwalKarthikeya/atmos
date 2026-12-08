import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_LOCATIONS,
  fetchWeatherBundle,
  REFRESH_COOLDOWN_MS,
  searchLocations,
  WEATHER_TTL_MS,
} from '../services';
import { readStorage, writeStorage } from '../utils/storage';

const WeatherContext = createContext(null);

const ACTIVE_LOC_KEY = 'atmos_active_location_v1';
const RECENT_LOCS_KEY = 'atmos_recent_locations_v1';
const SAVED_LOCS_KEY = 'atmos_saved_locations_v1';
const FAVORITE_IDS_KEY = 'atmos_favorite_ids_v1';
const COMPARE_IDS_KEY = 'atmos_compare_ids_v1';

export const MAX_SAVED_LOCATIONS = 3;
export const MAX_COMPARE_LOCATIONS = 4;

/**
 * Centralized Weather & Multi-Location Data Layer Provider.
 * Manages active station, up to 3 saved locations, favorite pinning,
 * multi-city comparison slots, localStorage persistence, and graceful city switching.
 */
export function WeatherProvider({ children }) {
  const [activeLocation, setActiveLocation] = useState(() =>
    readStorage(ACTIVE_LOC_KEY, DEFAULT_LOCATIONS[0])
  );
  const [recentLocations, setRecentLocations] = useState(() =>
    readStorage(RECENT_LOCS_KEY, DEFAULT_LOCATIONS)
  );
  const [savedLocations, setSavedLocations] = useState(() =>
    readStorage(SAVED_LOCS_KEY, DEFAULT_LOCATIONS.slice(0, 2))
  );
  const [favoriteIds, setFavoriteIds] = useState(() =>
    readStorage(FAVORITE_IDS_KEY, [DEFAULT_LOCATIONS[0].id])
  );
  const [compareIds, setCompareIds] = useState(() =>
    readStorage(COMPARE_IDS_KEY, [DEFAULT_LOCATIONS[0].id, DEFAULT_LOCATIONS[1].id])
  );

  const [weather, setWeather] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [geoError, setGeoError] = useState('');

  const requestSeqRef = useRef(0);
  const hasWeatherRef = useRef(false);

  const loadLocationWeather = useCallback(
    async (location, { forceRefresh = false } = {}) => {
      if (!location) return;

      const seq = ++requestSeqRef.current;

      // Keep existing weather visible when switching cities or refreshing to prevent flash
      if (forceRefresh || hasWeatherRef.current) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const bundle = await fetchWeatherBundle(location, { forceRefresh });
        if (seq === requestSeqRef.current) {
          hasWeatherRef.current = true;
          setWeather(bundle);
          setCooldownUntil(bundle.fetchedAt + REFRESH_COOLDOWN_MS);
        }
      } catch (err) {
        if (seq === requestSeqRef.current && err?.name !== 'AbortError') {
          setError(err?.message || 'Failed to retrieve weather data.');
        }
      } finally {
        if (seq === requestSeqRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    loadLocationWeather(activeLocation);
  }, [activeLocation, loadLocationWeather]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== 'visible' || !weather?.fetchedAt) return;
      if (Date.now() - weather.fetchedAt >= WEATHER_TTL_MS) {
        loadLocationWeather(activeLocation, { forceRefresh: true });
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [activeLocation, weather?.fetchedAt, loadLocationWeather]);

  const selectLocation = useCallback((location) => {
    if (!location) return;
    setGeoError('');
    setActiveLocation(location);
    writeStorage(ACTIVE_LOC_KEY, location);

    setRecentLocations((prev) => {
      const filtered = prev.filter((item) => item.id !== location.id);
      const next = [location, ...filtered].slice(0, 6);
      writeStorage(RECENT_LOCS_KEY, next);
      return next;
    });
  }, []);

  const saveLocation = useCallback(
    (location) => {
      if (!location) return { ok: false, reason: 'Invalid location.' };

      if (savedLocations.some((item) => item.id === location.id)) {
        return { ok: true, reason: '' };
      }

      if (savedLocations.length >= MAX_SAVED_LOCATIONS) {
        return {
          ok: false,
          reason: `Saved locations are limited to ${MAX_SAVED_LOCATIONS}. Remove one first to save ${location.name}.`,
        };
      }

      const next = [...savedLocations, location];
      setSavedLocations(next);
      writeStorage(SAVED_LOCS_KEY, next);

      // Also keep in recent pool so compare selectors can access it cleanly
      setRecentLocations((prev) => {
        if (prev.some((item) => item.id === location.id)) return prev;
        const nextRecent = [location, ...prev].slice(0, 8);
        writeStorage(RECENT_LOCS_KEY, nextRecent);
        return nextRecent;
      });

      return { ok: true, reason: '' };
    },
    [savedLocations]
  );

  const removeSavedLocation = useCallback((locationId) => {
    setSavedLocations((prev) => {
      const next = prev.filter((item) => item.id !== locationId);
      writeStorage(SAVED_LOCS_KEY, next);
      return next;
    });
    setFavoriteIds((prev) => {
      const next = prev.filter((id) => id !== locationId);
      writeStorage(FAVORITE_IDS_KEY, next);
      return next;
    });
  }, []);

  const toggleFavorite = useCallback((location) => {
    if (!location) return { ok: false, reason: 'Invalid location.' };
    const id = location.id;

    // Ensure a favorited city is saved first (respecting MAX_SAVED_LOCATIONS)
    if (!savedLocations.some((item) => item.id === id)) {
      if (savedLocations.length >= MAX_SAVED_LOCATIONS) {
        return {
          ok: false,
          reason: `Saved locations are limited to ${MAX_SAVED_LOCATIONS}. Remove one before favoriting ${location.name}.`,
        };
      }
      const nextSaved = [...savedLocations, location];
      setSavedLocations(nextSaved);
      writeStorage(SAVED_LOCS_KEY, nextSaved);
    }

    setFavoriteIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((favId) => favId !== id)
        : [id, ...prev];
      writeStorage(FAVORITE_IDS_KEY, next);
      return next;
    });

    return { ok: true, reason: '' };
  }, [savedLocations]);

  const restoreDefaultSaved = useCallback(() => {
    const starter = DEFAULT_LOCATIONS.slice(0, 2);
    setSavedLocations(starter);
    writeStorage(SAVED_LOCS_KEY, starter);
    setFavoriteIds([starter[0].id]);
    writeStorage(FAVORITE_IDS_KEY, [starter[0].id]);
  }, []);

  const toggleCompareLocation = useCallback((location) => {
    if (!location) return;
    setRecentLocations((prev) => {
      if (prev.some((item) => item.id === location.id)) return prev;
      const next = [location, ...prev].slice(0, 8);
      writeStorage(RECENT_LOCS_KEY, next);
      return next;
    });

    setCompareIds((prev) => {
      let next;
      if (prev.includes(location.id)) {
        if (prev.length <= 2) return prev; // Keep minimum 2 cities for comparison
        next = prev.filter((id) => id !== location.id);
      } else {
        if (prev.length >= MAX_COMPARE_LOCATIONS) return prev;
        next = [...prev, location.id];
      }
      writeStorage(COMPARE_IDS_KEY, next);
      return next;
    });
  }, []);

  // Sort saved locations so favorites appear first
  const orderedSavedLocations = useMemo(() => {
    const favSet = new Set(favoriteIds);
    return [...savedLocations].sort((a, b) => {
      const aFav = favSet.has(a.id) ? 0 : 1;
      const bFav = favSet.has(b.id) ? 0 : 1;
      return aFav - bFav;
    });
  }, [savedLocations, favoriteIds]);

  // Unified station pool for comparison & pickers
  const stationPool = useMemo(() => {
    const map = new Map();
    [
      activeLocation,
      ...orderedSavedLocations,
      ...recentLocations,
      ...DEFAULT_LOCATIONS,
    ].forEach((loc) => {
      if (loc && !map.has(loc.id)) map.set(loc.id, loc);
    });
    return Array.from(map.values());
  }, [activeLocation, orderedSavedLocations, recentLocations]);

  const refreshWeather = useCallback(() => {
    if (Date.now() < cooldownUntil && weather) {
      return false;
    }
    loadLocationWeather(activeLocation, { forceRefresh: true });
    return true;
  }, [activeLocation, cooldownUntil, weather, loadLocationWeather]);

  const useMyLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable on this device.');
      return;
    }

    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        selectLocation({
          id: `gps-${latitude.toFixed(2)},${longitude.toFixed(2)}`,
          name: 'Current Location',
          region: 'Device GPS',
          country: 'Local',
          latitude,
          longitude,
          elevation: null,
          timezone: 'auto',
        });
      },
      (geoErr) => {
        setGeoError(
          geoErr?.code === 1
            ? 'Location permission was declined. Please search for a city instead.'
            : 'Unable to determine your current coordinates.'
        );
      },
      { timeout: 8000, maximumAge: 300000 }
    );
  }, [selectLocation]);

  const value = {
    activeLocation,
    recentLocations,
    savedLocations: orderedSavedLocations,
    favoriteIds,
    compareIds,
    stationPool,
    weather,
    isLoading,
    isRefreshing,
    error,
    geoError,
    clearGeoError: () => setGeoError(''),
    lastUpdated: weather?.fetchedAt || null,
    isCooldownActive: Date.now() < cooldownUntil && Boolean(weather),
    selectLocation,
    saveLocation,
    removeSavedLocation,
    toggleFavorite,
    restoreDefaultSaved,
    toggleCompareLocation,
    refreshWeather,
    useMyLocation,
    searchPlaces: searchLocations,
    getWeatherForLocation: fetchWeatherBundle,
  };

  return (
    <WeatherContext.Provider value={value}>{children}</WeatherContext.Provider>
  );
}

export function useWeather() {
  const ctx = useContext(WeatherContext);
  if (!ctx) {
    throw new Error('useWeather must be used inside a WeatherProvider');
  }
  return ctx;
}
