import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Button, ErrorState, SkeletonBlock, SurfaceCard } from '../common';
import { formatTemp, safeMetric } from '../../utils/weatherCodes';
import './MultiCityComparison.css';

// Distinct non-generic ATMOS palette series colors (up to 4 cities)
const SERIES_COLORS = ['#e5a93c', '#74a889', '#e06d53', '#9aa3ad'];

function toUnitTemp(tempC, unit) {
  if (typeof tempC !== 'number') return null;
  return unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
}

/**
 * 2-to-4 City Comparison Studio:
 * - City selection chips from stationPool (minimum 2, maximum 4)
 * - Comparative telemetry table (Temperature, Rainfall, Humidity, Wind, Pressure, AQI)
 * - Recharts 24h temperature overlay + switchable Rainfall / Humidity / Wind bar comparison
 */
export default function MultiCityComparison({
  stationPool = [],
  compareIds = [],
  onToggleCompare,
  getWeatherForLocation,
  unit = 'C',
}) {
  const [bundlesById, setBundlesById] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [barMetric, setBarMetric] = useState('rain');

  const selectedCities = useMemo(() => {
    const resolved = compareIds
      .map((id) => stationPool.find((loc) => loc.id === id))
      .filter(Boolean);
    if (resolved.length >= 2) return resolved.slice(0, 4);
    return stationPool.slice(0, Math.min(2, stationPool.length));
  }, [compareIds, stationPool]);

  useEffect(() => {
    if (selectedCities.length === 0) return undefined;
    let cancelled = false;
    // Only show full skeleton before any city data has loaded; keep existing table smooth on updates
    if (Object.keys(bundlesById).length === 0) {
      setLoading(true);
    }
    setError('');

    Promise.all(
      selectedCities.map(async (city) => {
        const bundle = await getWeatherForLocation(city);
        return [city.id, bundle];
      })
    )
      .then((entries) => {
        if (!cancelled) {
          setBundlesById((prev) => ({ ...prev, ...Object.fromEntries(entries) }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || 'Unable to load multi-city comparison data.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCities, getWeatherForLocation]);

  // Align 24h hourly curves by relative hour index ("Now", "+3h", ...) across timezones
  const hourlyOverlayData = useMemo(() => {
    const offsets = [0, 3, 6, 9, 12, 15, 18, 21];
    return offsets.map((offset) => {
      const row = { slot: offset === 0 ? 'Now' : `+${offset}h` };
      selectedCities.forEach((city) => {
        const pt = bundlesById[city.id]?.hourly?.[offset];
        row[city.id] = pt ? toUnitTemp(pt.tempC, unit) : null;
      });
      return row;
    });
  }, [selectedCities, bundlesById, unit]);

  const barComparisonData = useMemo(
    () =>
      selectedCities.map((city, idx) => {
        const w = bundlesById[city.id];
        return {
          name: city.name,
          color: SERIES_COLORS[idx % SERIES_COLORS.length],
          rain: w?.current?.todayMaxPrecipPct ?? 0,
          humidity: w?.telemetry?.humidityPct ?? 0,
          wind: w?.telemetry?.windKmh ?? 0,
        };
      }),
    [selectedCities, bundlesById]
  );

  const metrics = [
    { label: 'Temperature', get: (w) => formatTemp(w?.current?.tempC, unit) },
    { label: 'Feels Like', get: (w) => formatTemp(w?.current?.feelsLikeC, unit) },
    {
      label: 'Daily High / Low',
      get: (w) =>
        `${formatTemp(w?.current?.highC, unit)} / ${formatTemp(w?.current?.lowC, unit)}`,
    },
    {
      label: 'Rainfall (Today)',
      get: (w) =>
        `${safeMetric(w?.current?.todayMaxPrecipPct, '%')} (${safeMetric(w?.current?.todayPrecipSum, ' mm', 1)})`,
    },
    { label: 'Humidity', get: (w) => safeMetric(w?.telemetry?.humidityPct, '%') },
    {
      label: 'Wind & Gusts',
      get: (w) =>
        `${safeMetric(w?.telemetry?.windKmh, ' km/h')} (${w?.telemetry?.windDir || '—'})`,
    },
    { label: 'Pressure', get: (w) => safeMetric(w?.telemetry?.pressureHpa, ' hPa') },
    { label: 'US AQI', get: (w) => w?.telemetry?.aqiLabel || 'Unavailable' },
  ];

  const barConfig = {
    rain: { label: 'Rain Probability (%)', suffix: '%', domain: [0, 100] },
    humidity: { label: 'Relative Humidity (%)', suffix: '%', domain: [0, 100] },
    wind: { label: 'Wind Speed (km/h)', suffix: ' km/h', domain: [0, 'auto'] },
  }[barMetric];

  return (
    <section className="atmos-section" aria-labelledby="multi-compare-heading">
      <div className="atmos-section-header">
        <div>
          <span className="atmos-eyebrow">Multi-City Studio (2&ndash;4 Cities)</span>
          <h2 id="multi-compare-heading">Side-by-Side Comparison</h2>
        </div>
        <Badge variant="neutral" className="tabular-nums">
          Comparing {selectedCities.length} / 4
        </Badge>
      </div>

      {/* City Selector Chips */}
      <SurfaceCard variant="default" padding="md">
        <div className="atmos-compare-chips-head">
          <span>Toggle cities to compare (min 2, max 4):</span>
        </div>
        <div className="atmos-compare-chips">
          {stationPool.map((city) => {
            const activeIdx = selectedCities.findIndex((c) => c.id === city.id);
            const isSelected = activeIdx >= 0;
            const dotColor = isSelected
              ? SERIES_COLORS[activeIdx % SERIES_COLORS.length]
              : undefined;

            return (
              <button
                key={city.id}
                type="button"
                className={`atmos-compare-chip ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onToggleCompare(city)}
                aria-pressed={isSelected}
              >
                {dotColor && (
                  <span
                    className="atmos-compare-chip__dot"
                    style={{ backgroundColor: dotColor }}
                    aria-hidden="true"
                  />
                )}
                <span>{city.name}</span>
              </button>
            );
          })}
        </div>
      </SurfaceCard>

      {error && <ErrorState title="Comparison error" description={error} />}

      {loading ? (
        <SurfaceCard variant="elevated" padding="lg">
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <SkeletonBlock width="40%" height="1.5rem" />
            <SkeletonBlock width="100%" height="12rem" />
          </div>
        </SurfaceCard>
      ) : (
        <>
          {/* Comparative Matrix */}
          <SurfaceCard variant="elevated" padding="md">
            <div className="atmos-compare-scroll">
              <table className="atmos-compare-matrix">
                <thead>
                  <tr>
                    <th>Metric</th>
                    {selectedCities.map((city, idx) => (
                      <th key={city.id}>
                        <span
                          className="atmos-compare-chip__dot"
                          style={{
                            backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length],
                            display: 'inline-block',
                            marginRight: '0.45rem',
                          }}
                          aria-hidden="true"
                        />
                        {city.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {metrics.map((metric) => (
                    <tr key={metric.label}>
                      <td className="atmos-compare-matrix__label">{metric.label}</td>
                      {selectedCities.map((city) => (
                        <td key={city.id} className="tabular-nums">
                          {metric.get(bundlesById[city.id])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>

          {/* Recharts Multi-City Visuals */}
          <div className="atmos-grid-2">
            <SurfaceCard variant="default" padding="lg">
              <div style={{ marginBottom: 'var(--space-4)' }}>
                <span className="atmos-eyebrow">Synchronized Trajectory</span>
                <h3 style={{ fontSize: 'var(--text-lg)' }}>
                  24h Temperature Overlay (&deg;{unit})
                </h3>
              </div>

              <div style={{ width: '100%', height: 235, minWidth: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={hourlyOverlayData} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="slot"
                      stroke="var(--text-muted)"
                      tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      stroke="var(--text-muted)"
                      tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}°`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--surface-primary)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-xs)',
                      }}
                    />
                    {selectedCities.map((city, idx) => (
                      <Line
                        key={city.id}
                        name={city.name}
                        type="monotone"
                        dataKey={city.id}
                        stroke={SERIES_COLORS[idx % SERIES_COLORS.length]}
                        strokeWidth={2.4}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </SurfaceCard>

            <SurfaceCard variant="default" padding="lg">
              <div className="atmos-compare-bar-head">
                <div>
                  <span className="atmos-eyebrow">Metric Breakdown</span>
                  <h3 style={{ fontSize: 'var(--text-lg)' }}>{barConfig.label}</h3>
                </div>
                <div className="atmos-compare-bar-tabs" role="group" aria-label="Comparison metric">
                  <Button
                    size="sm"
                    variant={barMetric === 'rain' ? 'primary' : 'ghost'}
                    onClick={() => setBarMetric('rain')}
                  >
                    Rainfall
                  </Button>
                  <Button
                    size="sm"
                    variant={barMetric === 'humidity' ? 'primary' : 'ghost'}
                    onClick={() => setBarMetric('humidity')}
                  >
                    Humidity
                  </Button>
                  <Button
                    size="sm"
                    variant={barMetric === 'wind' ? 'primary' : 'ghost'}
                    onClick={() => setBarMetric('wind')}
                  >
                    Wind
                  </Button>
                </div>
              </div>

              <div style={{ width: '100%', height: 235, minWidth: 0 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barComparisonData} margin={{ top: 8, right: 10, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      stroke="var(--text-muted)"
                      tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={barConfig.domain}
                      stroke="var(--text-muted)"
                      tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val) => [`${val}${barConfig.suffix}`, barConfig.label]}
                      contentStyle={{
                        backgroundColor: 'var(--surface-primary)',
                        border: '1px solid var(--border-strong)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-xs)',
                      }}
                    />
                    <Bar dataKey={barMetric} radius={[6, 6, 0, 0]}>
                      {barComparisonData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SurfaceCard>
          </div>
        </>
      )}
    </section>
  );
}
