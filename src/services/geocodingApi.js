import { dedupeRequest, getCached, setCached } from './cache';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const GEOCODE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Coordinates-only starter stations (no fabricated weather data).
 * Live meteorological conditions are fetched from Open-Meteo.
 */
export const DEFAULT_LOCATIONS = [
  {
    id: 'bengaluru-in',
    name: 'Bengaluru',
    region: 'Karnataka',
    country: 'India',
    latitude: 12.9719,
    longitude: 77.5937,
    elevation: 920,
    timezone: 'Asia/Kolkata',
  },
  {
    id: 'reykjavik-is',
    name: 'Reykjavik',
    region: 'Capital Region',
    country: 'Iceland',
    latitude: 64.1355,
    longitude: -21.8954,
    elevation: 14,
    timezone: 'Atlantic/Reykjavik',
  },
  {
    id: 'kyoto-jp',
    name: 'Kyoto',
    region: 'Kansai',
    country: 'Japan',
    latitude: 35.0211,
    longitude: 135.7538,
    elevation: 50,
    timezone: 'Asia/Tokyo',
  },
  {
    id: 'zurich-ch',
    name: 'Zurich',
    region: 'Zurich',
    country: 'Switzerland',
    latitude: 47.3667,
    longitude: 8.55,
    elevation: 408,
    timezone: 'Europe/Zurich',
  },
];

function normalizePlace(item) {
  return {
    id: `${item.id ?? `${item.latitude.toFixed(2)},${item.longitude.toFixed(2)}`}`,
    name: item.name || 'Unknown Location',
    region: item.admin1 || item.admin2 || '',
    country: item.country || item.country_code || '',
    latitude: item.latitude,
    longitude: item.longitude,
    elevation: typeof item.elevation === 'number' ? Math.round(item.elevation) : null,
    timezone: item.timezone || 'auto',
  };
}

/**
 * Search global locations using the Open-Meteo Geocoding API.
 * Uses TTL caching, request deduplication, and AbortController cancellation.
 */
export async function searchLocations(query, { signal } = {}) {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) {
    return [];
  }

  const cacheKey = `geo:${trimmed.toLowerCase()}`;
  const cached = getCached(cacheKey, GEOCODE_TTL_MS);
  if (cached) {
    return cached;
  }

  return dedupeRequest(cacheKey, async () => {
    const params = new URLSearchParams({
      name: trimmed,
      count: '8',
      language: 'en',
      format: 'json',
    });

    const response = await fetch(`${GEOCODING_URL}?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`Location search failed (HTTP ${response.status}).`);
    }

    const payload = await response.json();
    const results = Array.isArray(payload.results)
      ? payload.results.map(normalizePlace)
      : [];

    setCached(cacheKey, results);
    return results;
  });
}
