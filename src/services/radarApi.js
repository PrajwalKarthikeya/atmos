import { dedupeRequest, getCached, setCached } from './cache';

const RAINVIEWER_API = 'https://api.rainviewer.com/public/weather-maps.json';
const RADAR_TTL_MS = 5 * 60 * 1000; // 5 minutes

function formatUnixClock(unixSeconds) {
  if (typeof unixSeconds !== 'number') return '—';
  const date = new Date(unixSeconds * 1000);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Fetch available past ~2h precipitation radar frames from RainViewer's free API.
 * Free tier uses Universal Blue (color=2) and max zoom level 7.
 */
export async function fetchRainViewerFrames() {
  const cacheKey = 'radar:rainviewer';
  const cached = getCached(cacheKey, RADAR_TTL_MS);
  if (cached) {
    return cached;
  }

  return dedupeRequest(cacheKey, async () => {
    const response = await fetch(RAINVIEWER_API);
    if (!response.ok) {
      throw new Error(`RainViewer radar metadata failed (HTTP ${response.status}).`);
    }

    const payload = await response.json();
    const host = payload?.host || 'https://tilecache.rainviewer.com';
    const past = Array.isArray(payload?.radar?.past) ? payload.radar.past : [];

    const frames = past.map((frame, index) => ({
      id: `${frame.time}-${index}`,
      time: frame.time,
      label: formatUnixClock(frame.time),
      // Scheme 2 = Universal Blue (supported on free tier), 256px tiles, smooth=1, snow=1
      tileUrl: `${host}${frame.path}/256/{z}/{x}/{y}/2/1_1.png`,
    }));

    const result = {
      generated: payload?.generated || Date.now(),
      frames,
    };

    setCached(cacheKey, result);
    return result;
  });
}
