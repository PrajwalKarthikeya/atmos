import {
  computeDaylightDuration,
  computeDaylightProgress,
  degreesToCompass,
  describeWeatherCode,
  extractClockTime,
  formatShortDate,
  formatWeekday,
  safeMetric,
} from '../utils/weatherCodes';
import { dedupeRequest, getCached, setCached } from './cache';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

export const WEATHER_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const REFRESH_COOLDOWN_MS = 60 * 1000; // 60 seconds

function makeLocationKey(latitude, longitude) {
  return `wx:${Number(latitude).toFixed(3)},${Number(longitude).toFixed(3)}`;
}

function classifyAqi(usAqi) {
  if (typeof usAqi !== 'number' || Number.isNaN(usAqi)) return 'Unavailable';
  const rounded = Math.round(usAqi);
  if (rounded <= 50) return `${rounded} · Good`;
  if (rounded <= 100) return `${rounded} · Moderate`;
  if (rounded <= 150) return `${rounded} · Sensitive`;
  return `${rounded} · Unhealthy`;
}

function buildNarrative(current, todayMaxPrecip, weatherDesc) {
  const parts = [`${weatherDesc.label} right now.`];
  if (typeof current.wind_speed_10m === 'number') {
    parts.push(`Winds at ${Math.round(current.wind_speed_10m)} km/h from ${degreesToCompass(current.wind_direction_10m)}.`);
  }
  if (typeof todayMaxPrecip === 'number') {
    parts.push(`Peak precipitation probability today is ${Math.round(todayMaxPrecip)}%.`);
  }
  return parts.join(' ');
}

function buildBriefing(current, todayMaxPrecip, currentUv) {
  const precip = typeof todayMaxPrecip === 'number' ? todayMaxPrecip : 0;
  const wind = typeof current.wind_speed_10m === 'number' ? current.wind_speed_10m : 0;
  const uv = typeof currentUv === 'number' ? currentUv : 0;

  if (precip >= 60 || wind >= 40) {
    return {
      readiness: 'Caution',
      window: 'Check Hourly Breaks',
      note: 'Elevated rain chance or strong gusts; plan around drier hourly windows.',
    };
  }
  if (uv >= 7) {
    return {
      readiness: 'Favorable',
      window: 'Morning / Late Afternoon',
      note: 'High midday UV exposure; sun protection advised between 11:00 and 15:30.',
    };
  }
  if (precip <= 25 && wind < 25) {
    return {
      readiness: 'Optimal',
      window: 'Daylight Hours',
      note: 'Calm winds and low precipitation risk support outdoor plans.',
    };
  }
  return {
    readiness: 'Favorable',
    window: 'Midday Window',
    note: 'Mild outdoor conditions with manageable breeze or passing clouds.',
  };
}

/**
 * Transform raw Open-Meteo forecast + optional air-quality JSON
 * into a resilient, UI-ready ATMOS weather bundle.
 */
function normalizeWeatherBundle(forecast, airQuality, fetchedAt) {
  const current = forecast?.current || {};
  const hourlyRaw = forecast?.hourly || {};
  const dailyRaw = forecast?.daily || {};

  const weatherDesc = describeWeatherCode(current.weather_code, current.is_day);

  // Normalize all 14 days of hourly entries and group by city-local YYYY-MM-DD
  const hourlyTimes = Array.isArray(hourlyRaw.time) ? hourlyRaw.time : [];
  const currentHourPrefix =
    typeof current.time === 'string' ? current.time.slice(0, 13) : '';
  let startIdx = hourlyTimes.findIndex((t) => t.startsWith(currentHourPrefix));
  if (startIdx < 0) startIdx = 0;

  const hourlyByDate = {};
  const allHourly = hourlyTimes.map((isoTime, idx) => {
    const code = hourlyRaw.weather_code?.[idx];
    const hourNum = Number(extractClockTime(isoTime).slice(0, 2));
    const isHourDay = Number.isFinite(hourNum) ? hourNum >= 6 && hourNum < 19 : true;
    const desc = describeWeatherCode(code, isHourDay ? 1 : 0);

    const point = {
      isoTime,
      date: isoTime.slice(0, 10),
      time: extractClockTime(isoTime),
      tempC:
        typeof hourlyRaw.temperature_2m?.[idx] === 'number'
          ? hourlyRaw.temperature_2m[idx]
          : null,
      feelsLikeC:
        typeof hourlyRaw.apparent_temperature?.[idx] === 'number'
          ? hourlyRaw.apparent_temperature[idx]
          : null,
      precipPct:
        typeof hourlyRaw.precipitation_probability?.[idx] === 'number'
          ? hourlyRaw.precipitation_probability[idx]
          : 0,
      precipMm:
        typeof hourlyRaw.precipitation?.[idx] === 'number'
          ? Number(hourlyRaw.precipitation[idx].toFixed(1))
          : 0,
      windKmh:
        typeof hourlyRaw.wind_speed_10m?.[idx] === 'number'
          ? Math.round(hourlyRaw.wind_speed_10m[idx])
          : null,
      humidityPct:
        typeof hourlyRaw.relative_humidity_2m?.[idx] === 'number'
          ? Math.round(hourlyRaw.relative_humidity_2m[idx])
          : null,
      weatherGroup: desc.group,
      condition: desc.label,
      isDay: isHourDay,
    };

    if (!hourlyByDate[point.date]) {
      hourlyByDate[point.date] = [];
    }
    hourlyByDate[point.date].push(point);
    return point;
  });

  const hourly = allHourly.slice(startIdx, startIdx + 24);

  const dailyTimes = Array.isArray(dailyRaw.time) ? dailyRaw.time : [];
  const daily = dailyTimes.map((dateStr, idx) => {
    const code = dailyRaw.weather_code?.[idx];
    const desc = describeWeatherCode(code, 1);
    const precipPct =
      typeof dailyRaw.precipitation_probability_max?.[idx] === 'number'
        ? dailyRaw.precipitation_probability_max[idx]
        : null;
    const windMax = dailyRaw.wind_speed_10m_max?.[idx];
    const precipSum = dailyRaw.precipitation_sum?.[idx];
    const uvMax = dailyRaw.uv_index_max?.[idx];
    const daySunrise = dailyRaw.sunrise?.[idx];
    const daySunset = dailyRaw.sunset?.[idx];

    const summaryNarrative = `${desc.label} expected with peak precipitation chance of ${safeMetric(precipPct, '%')} (${safeMetric(precipSum, ' mm', 1)} total) and gusts/winds up to ${safeMetric(windMax, ' km/h')}.`;

    return {
      date: dateStr,
      shortDate: formatShortDate(dateStr),
      day: formatWeekday(dateStr, idx),
      summary: desc.label,
      weatherGroup: desc.group,
      highC:
        typeof dailyRaw.temperature_2m_max?.[idx] === 'number'
          ? dailyRaw.temperature_2m_max[idx]
          : null,
      lowC:
        typeof dailyRaw.temperature_2m_min?.[idx] === 'number'
          ? dailyRaw.temperature_2m_min[idx]
          : null,
      precipPct,
      precipSum: typeof precipSum === 'number' ? Number(precipSum.toFixed(1)) : null,
      windMax: typeof windMax === 'number' ? Math.round(windMax) : null,
      uvMax: typeof uvMax === 'number' ? Number(uvMax.toFixed(1)) : null,
      sunrise: extractClockTime(daySunrise),
      sunset: extractClockTime(daySunset),
      daylightDuration: computeDaylightDuration(daySunrise, daySunset),
      summaryNarrative,
      detail: `Max wind ${safeMetric(windMax, ' km/h')}, precipitation ${safeMetric(precipSum, ' mm', 1)}.`,
    };
  });

  const currentVisibilityM = hourlyRaw.visibility?.[startIdx];
  const currentDewPointC = hourlyRaw.dew_point_2m?.[startIdx];
  const currentUv = hourlyRaw.uv_index?.[startIdx];
  const aqiCurrent = airQuality?.current || null;

  const sunriseIso = dailyRaw.sunrise?.[0];
  const sunsetIso = dailyRaw.sunset?.[0];
  const todayMaxPrecip = daily[0]?.precipPct ?? null;

  return {
    fetchedAt,
    timezone: forecast?.timezone || 'UTC',
    timezoneAbbr: forecast?.timezone_abbreviation || '',
    elevation: typeof forecast?.elevation === 'number' ? Math.round(forecast.elevation) : null,
    mood: weatherDesc.mood,
    current: {
      time: extractClockTime(current.time),
      weatherCode: typeof current.weather_code === 'number' ? current.weather_code : null,
      weatherGroup: weatherDesc.group,
      tempC: typeof current.temperature_2m === 'number' ? current.temperature_2m : null,
      feelsLikeC:
        typeof current.apparent_temperature === 'number'
          ? current.apparent_temperature
          : null,
      precipMm:
        typeof current.precipitation === 'number'
          ? Number(current.precipitation.toFixed(1))
          : null,
      todayPrecipSum:
        typeof dailyRaw.precipitation_sum?.[0] === 'number'
          ? Number(dailyRaw.precipitation_sum[0].toFixed(1))
          : null,
      todayMaxPrecipPct: todayMaxPrecip,
      highC: daily[0]?.highC ?? null,
      lowC: daily[0]?.lowC ?? null,
      condition: weatherDesc.label,
      isDay: current.is_day === 1,
      narrative: buildNarrative(current, todayMaxPrecip, weatherDesc),
    },
    solar: {
      sunrise: extractClockTime(sunriseIso),
      sunset: extractClockTime(sunsetIso),
      duration: computeDaylightDuration(sunriseIso, sunsetIso),
      daylightProgress: computeDaylightProgress(current.time, sunriseIso, sunsetIso),
    },
    telemetry: {
      windKmh: typeof current.wind_speed_10m === 'number' ? Math.round(current.wind_speed_10m) : null,
      windDeg: typeof current.wind_direction_10m === 'number' ? Math.round(current.wind_direction_10m) : null,
      windDir: degreesToCompass(current.wind_direction_10m),
      gustKmh: typeof current.wind_gusts_10m === 'number' ? Math.round(current.wind_gusts_10m) : null,
      pressureHpa:
        typeof current.surface_pressure === 'number'
          ? Math.round(current.surface_pressure)
          : null,
      cloudCoverPct:
        typeof current.cloud_cover === 'number' ? Math.round(current.cloud_cover) : null,
      humidityPct:
        typeof current.relative_humidity_2m === 'number'
          ? Math.round(current.relative_humidity_2m)
          : null,
      dewPointC: typeof currentDewPointC === 'number' ? currentDewPointC : null,
      uvIndex: typeof currentUv === 'number' ? Number(currentUv.toFixed(1)) : null,
      visibilityKm:
        typeof currentVisibilityM === 'number'
          ? Number((currentVisibilityM / 1000).toFixed(1))
          : null,
      aqiLabel: classifyAqi(aqiCurrent?.us_aqi),
      pm25: typeof aqiCurrent?.pm2_5 === 'number' ? Number(aqiCurrent.pm2_5.toFixed(1)) : null,
      aqiAvailable: Boolean(aqiCurrent && typeof aqiCurrent.us_aqi === 'number'),
    },
    briefing: buildBriefing(current, todayMaxPrecip, currentUv),
    hourly,
    hourlyByDate,
    daily,
  };
}

/**
 * Fetch current, 24h hourly, 14-day daily, and air quality data for coordinates.
 * Respects TTL cache (10 min), deduplicates concurrent calls, and enforces 60s refresh cooldown.
 */
export async function fetchWeatherBundle(
  { latitude, longitude },
  { signal, forceRefresh = false } = {}
) {
  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    throw new Error('Valid latitude and longitude coordinates are required.');
  }

  const key = makeLocationKey(latitude, longitude);
  const cached = getCached(key, WEATHER_TTL_MS);

  if (cached && !forceRefresh) {
    return cached;
  }

  if (cached && forceRefresh) {
    const elapsed = Date.now() - (cached.fetchedAt || 0);
    if (elapsed < REFRESH_COOLDOWN_MS) {
      return cached;
    }
  }

  return dedupeRequest(key, async () => {
    const forecastParams = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      timezone: 'auto',
      forecast_days: '14',
      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'is_day',
        'precipitation',
        'weather_code',
        'cloud_cover',
        'surface_pressure',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
      ].join(','),
      hourly: [
        'temperature_2m',
        'apparent_temperature',
        'relative_humidity_2m',
        'precipitation_probability',
        'precipitation',
        'weather_code',
        'wind_speed_10m',
        'visibility',
        'uv_index',
        'dew_point_2m',
      ].join(','),
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'sunrise',
        'sunset',
        'uv_index_max',
        'precipitation_probability_max',
        'precipitation_sum',
        'wind_speed_10m_max',
      ].join(','),
    });

    const aqParams = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      timezone: 'auto',
      current: 'us_aqi,european_aqi,pm2_5,pm10',
    });

    const [forecastResult, aqResult] = await Promise.allSettled([
      fetch(`${FORECAST_URL}?${forecastParams.toString()}`),
      fetch(`${AIR_QUALITY_URL}?${aqParams.toString()}`),
    ]);

    if (forecastResult.status === 'rejected') {
      throw forecastResult.reason;
    }

    const forecastResponse = forecastResult.value;
    if (!forecastResponse.ok) {
      throw new Error(`Weather forecast request failed (HTTP ${forecastResponse.status}).`);
    }

    const forecastJson = await forecastResponse.json();
    let aqJson = null;

    if (aqResult.status === 'fulfilled' && aqResult.value.ok) {
      try {
        aqJson = await aqResult.value.json();
      } catch {
        aqJson = null;
      }
    }

    const normalized = normalizeWeatherBundle(forecastJson, aqJson, Date.now());
    setCached(key, normalized);
    return normalized;
  });
}
