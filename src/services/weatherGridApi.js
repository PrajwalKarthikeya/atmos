import { dedupeRequest, getCached, setCached } from './cache';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GRID_TTL_MS = 10 * 60 * 1000; // 10 minutes

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function buildGridCoordinates(centerLat, centerLon) {
  const latOffsets = [-6, -3, 0, 3, 6];
  const lonOffsets = [-8, -4, 0, 4, 8];
  const coords = [];

  for (const dLat of latOffsets) {
    for (const dLon of lonOffsets) {
      coords.push({
        latitude: Number(clamp(centerLat + dLat, -82, 82).toFixed(2)),
        longitude: Number((((centerLon + dLon + 540) % 360) - 180).toFixed(2)),
      });
    }
  }

  return coords;
}

/**
 * Fetch live regional Temperature, Cloud Cover, and Wind vectors across a 5x5 grid
 * around (latitude, longitude) using Open-Meteo's batch multi-location endpoint.
 */
export async function fetchRegionalWeatherGrid({ latitude, longitude }) {
  const latKey = Math.round(latitude);
  const lonKey = Math.round(longitude);
  const cacheKey = `wxgrid:${latKey},${lonKey}`;

  const cached = getCached(cacheKey, GRID_TTL_MS);
  if (cached) {
    return cached;
  }

  return dedupeRequest(cacheKey, async () => {
    const coords = buildGridCoordinates(latitude, longitude);
    const params = new URLSearchParams({
      latitude: coords.map((c) => c.latitude).join(','),
      longitude: coords.map((c) => c.longitude).join(','),
      current: 'temperature_2m,cloud_cover,wind_speed_10m,wind_direction_10m',
    });

    const response = await fetch(`${FORECAST_URL}?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`Regional grid request failed (HTTP ${response.status}).`);
    }

    const raw = await response.json();
    const list = Array.isArray(raw) ? raw : [raw];

    const points = list.map((item, idx) => {
      const c = item?.current || {};
      return {
        latitude: coords[idx]?.latitude ?? item.latitude,
        longitude: coords[idx]?.longitude ?? item.longitude,
        tempC: typeof c.temperature_2m === 'number' ? c.temperature_2m : null,
        cloudCoverPct: typeof c.cloud_cover === 'number' ? c.cloud_cover : 0,
        windKmh: typeof c.wind_speed_10m === 'number' ? c.wind_speed_10m : 0,
        windDeg: typeof c.wind_direction_10m === 'number' ? c.wind_direction_10m : 0,
      };
    });

    const geoJson = {
      type: 'FeatureCollection',
      features: points.map((pt) => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [pt.longitude, pt.latitude],
        },
        properties: {
          tempC: pt.tempC ?? 0,
          // Normalized 0..1 thermal weight (-15C -> 0, 40C -> 1) for MapLibre heatmap
          tempWeight: clamp(((pt.tempC ?? 15) + 15) / 55, 0.05, 1),
          cloudCoverPct: pt.cloudCoverPct,
          cloudWeight: clamp((pt.cloudCoverPct || 0) / 100, 0, 1),
          windKmh: pt.windKmh,
          windDeg: pt.windDeg,
        },
      })),
    };

    const bundle = {
      fetchedAt: Date.now(),
      points,
      geoJson,
    };

    setCached(cacheKey, bundle);
    return bundle;
  });
}
