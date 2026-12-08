/**
 * Utilities for translating Open-Meteo WMO weather codes, coordinates,
 * wind directions, daylight progress, and missing values safely.
 */

export const ATMOSPHERE_MOODS = [
  { id: 'auto', label: 'Auto (Live Weather)' },
  { id: 'clear', label: 'Clear Horizon' },
  { id: 'twilight', label: 'Dusk Amber' },
  { id: 'overcast', label: 'Mineral Mist' },
  { id: 'rain', label: 'Rainy Slate' },
  { id: 'storm', label: 'Storm Watch' },
];

const WMO_TABLE = {
  0: { label: 'Clear Sky', mood: 'clear', group: 'clear' },
  1: { label: 'Mainly Clear', mood: 'clear', group: 'clear' },
  2: { label: 'Partly Cloudy', mood: 'twilight', group: 'partly' },
  3: { label: 'Overcast', mood: 'overcast', group: 'cloudy' },
  45: { label: 'Fog', mood: 'overcast', group: 'fog' },
  48: { label: 'Depositing Rime Fog', mood: 'overcast', group: 'fog' },
  51: { label: 'Light Drizzle', mood: 'rain', group: 'rain' },
  53: { label: 'Moderate Drizzle', mood: 'rain', group: 'rain' },
  55: { label: 'Dense Drizzle', mood: 'rain', group: 'rain' },
  56: { label: 'Light Freezing Drizzle', mood: 'rain', group: 'snow' },
  57: { label: 'Dense Freezing Drizzle', mood: 'rain', group: 'snow' },
  61: { label: 'Slight Rain', mood: 'rain', group: 'rain' },
  63: { label: 'Moderate Rain', mood: 'rain', group: 'rain' },
  65: { label: 'Heavy Rain', mood: 'storm', group: 'rain' },
  66: { label: 'Light Freezing Rain', mood: 'rain', group: 'snow' },
  67: { label: 'Heavy Freezing Rain', mood: 'storm', group: 'snow' },
  71: { label: 'Slight Snowfall', mood: 'overcast', group: 'snow' },
  73: { label: 'Moderate Snowfall', mood: 'overcast', group: 'snow' },
  75: { label: 'Heavy Snowfall', mood: 'storm', group: 'snow' },
  77: { label: 'Snow Grains', mood: 'overcast', group: 'snow' },
  80: { label: 'Slight Rain Showers', mood: 'rain', group: 'rain' },
  81: { label: 'Moderate Rain Showers', mood: 'rain', group: 'rain' },
  82: { label: 'Violent Rain Showers', mood: 'storm', group: 'storm' },
  85: { label: 'Slight Snow Showers', mood: 'overcast', group: 'snow' },
  86: { label: 'Heavy Snow Showers', mood: 'storm', group: 'snow' },
  95: { label: 'Thunderstorm', mood: 'storm', group: 'storm' },
  96: { label: 'Thunderstorm with Slight Hail', mood: 'storm', group: 'storm' },
  99: { label: 'Thunderstorm with Heavy Hail', mood: 'storm', group: 'storm' },
};

/**
 * Resolve an Open-Meteo WMO code + isDay flag into label, mood, and icon group.
 */
export function describeWeatherCode(code, isDay = 1) {
  const entry = WMO_TABLE[code] || {
    label: 'Variable Conditions',
    mood: 'overcast',
    group: 'cloudy',
  };

  // Clear nighttime adopts twilight mood for a calmer nocturnal atmosphere
  const resolvedMood = !isDay && entry.mood === 'clear' ? 'twilight' : entry.mood;

  return {
    ...entry,
    mood: resolvedMood,
  };
}

/**
 * Convert numeric temperature in Celsius to formatted °C or °F string.
 */
export function formatTemp(tempC, unit = 'C') {
  if (typeof tempC !== 'number' || Number.isNaN(tempC)) return '—';
  const value = unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
  return `${value}°`;
}

/**
 * Convert wind bearing in degrees (0-360) to 8-point compass direction.
 */
export function degreesToCompass(deg) {
  if (typeof deg !== 'number' || Number.isNaN(deg)) return '—';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(((deg % 360) / 45)) % 8;
  return dirs[(index + 8) % 8];
}

/**
 * Format latitude/longitude neatly (e.g., "12.97° N, 77.59° E").
 */
export function formatCoords(lat, lon) {
  if (typeof lat !== 'number' || typeof lon !== 'number') return '—';
  const latStr = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lonStr}`;
}

/**
 * Extract "HH:MM" from an ISO local timestamp string returned by Open-Meteo
 * (e.g., "2026-11-30T06:45" -> "06:45") without shifting timezones in the browser.
 */
export function extractClockTime(isoString) {
  if (typeof isoString !== 'string' || !isoString.includes('T')) return '—';
  return isoString.split('T')[1].slice(0, 5);
}

/**
 * Format an ISO date string ("2026-11-30") into a short weekday label ("Mon").
 */
export function formatWeekday(dateStr, index = 0) {
  if (index === 0) return 'Today';
  if (typeof dateStr !== 'string') return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return utcDate.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
}

/**
 * Format an ISO date string ("2026-11-30") into "Nov 30".
 */
export function formatShortDate(dateStr) {
  if (typeof dateStr !== 'string') return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return utcDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Compute 0..1 daylight progress using Open-Meteo city-local ISO strings.
 */
export function computeDaylightProgress(currentIso, sunriseIso, sunsetIso) {
  const toMinutes = (iso) => {
    if (typeof iso !== 'string' || !iso.includes('T')) return null;
    const [hh, mm] = iso.split('T')[1].slice(0, 5).split(':').map(Number);
    return Number.isFinite(hh) && Number.isFinite(mm) ? hh * 60 + mm : null;
  };

  const nowM = toMinutes(currentIso);
  const riseM = toMinutes(sunriseIso);
  const setM = toMinutes(sunsetIso);

  if (nowM === null || riseM === null || setM === null || setM <= riseM) {
    return 0.5;
  }

  return Math.min(1, Math.max(0, (nowM - riseM) / (setM - riseM)));
}

/**
 * Compute formatted daylight span (e.g., "11h 25m") from sunrise/sunset ISO strings.
 */
export function computeDaylightDuration(sunriseIso, sunsetIso) {
  const toMinutes = (iso) => {
    if (typeof iso !== 'string' || !iso.includes('T')) return null;
    const [hh, mm] = iso.split('T')[1].slice(0, 5).split(':').map(Number);
    return Number.isFinite(hh) && Number.isFinite(mm) ? hh * 60 + mm : null;
  };

  const riseM = toMinutes(sunriseIso);
  const setM = toMinutes(sunsetIso);
  if (riseM === null || setM === null || setM <= riseM) return '—';

  const total = setM - riseM;
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  return `${hours}h ${String(mins).padStart(2, '0')}m`;
}

/**
 * Categorize UV index value into readable level + semantic status variant.
 */
export function classifyUvIndex(uv) {
  if (typeof uv !== 'number' || Number.isNaN(uv)) {
    return { label: 'N/A', variant: 'neutral', ratio: 0 };
  }
  const clamped = Math.min(11, Math.max(0, uv));
  if (uv < 3) return { label: 'Low', variant: 'calm', ratio: clamped / 11 };
  if (uv < 6) return { label: 'Moderate', variant: 'solar', ratio: clamped / 11 };
  if (uv < 8) return { label: 'High', variant: 'caution', ratio: clamped / 11 };
  return { label: 'Very High', variant: 'alert', ratio: clamped / 11 };
}

/**
 * Safe numeric formatting helper for potentially null/missing API fields.
 */
export function safeMetric(value, suffix = '', digits = 0) {
  if (typeof value !== 'number' || Number.isNaN(value)) return 'N/A';
  const formatted = digits > 0 ? value.toFixed(digits) : Math.round(value);
  return `${formatted}${suffix}`;
}

/**
 * Human-readable relative time label ("Just now", "3m ago").
 */
export function formatUpdatedAgo(timestampMs) {
  if (!timestampMs) return 'Not fetched yet';
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 30) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return `${Math.floor(diffSec / 3600)}h ago`;
}
