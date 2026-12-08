import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useShell } from '../../context/ShellContext';
import { useWeather } from '../../context/WeatherContext';
import { Button, EmptyState, SurfaceCard } from '../common';

/**
 * Custom Recharts tooltip styled with ATMOS Obsidian/Limestone tokens.
 */
function HourlyTooltip({ active, payload, label, unit, mode }) {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0].payload;

  return (
    <div
      style={{
        padding: '0.65rem 0.85rem',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-strong)',
        backgroundColor: 'var(--surface-primary)',
        boxShadow: 'var(--shadow-md)',
        fontSize: 'var(--text-xs)',
      }}
    >
      <div className="tabular-nums" style={{ color: 'var(--text-muted)', marginBottom: '0.2rem' }}>
        {label} &middot; {point.condition}
      </div>
      {mode === 'temp' ? (
        <div className="tabular-nums" style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>
          {point.displayTemp}&deg;{unit}
        </div>
      ) : (
        <div className="tabular-nums" style={{ fontWeight: 600, color: 'var(--status-calm)' }}>
          Chance: {point.precipPct}%{typeof point.precipMm === 'number' ? ` (${point.precipMm} mm)` : ''}
        </div>
      )}
    </div>
  );
}

/**
 * Live 24-hour trajectory chart with Temperature / Precipitation toggle.
 */
export default function HourlyPreviewChart() {
  const { unit } = useShell();
  const { weather } = useWeather();
  const [mode, setMode] = useState('temp');

  const hourly = weather?.hourly || [];
  const chartData = hourly
    .filter((point) => typeof point.tempC === 'number')
    .map((point) => ({
      ...point,
      displayTemp:
        unit === 'F' ? Math.round((point.tempC * 9) / 5 + 32) : Math.round(point.tempC),
    }));

  if (chartData.length === 0) {
    return (
      <EmptyState
        title="Hourly forecast unavailable"
        description="Open-Meteo did not return hourly entries for this location."
      />
    );
  }

  return (
    <SurfaceCard variant="default" padding="lg">
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-5)',
        }}
      >
        <div>
          <span className="atmos-eyebrow">24-Hour Trajectory</span>
          <h2 style={{ fontSize: 'var(--text-xl)' }}>
            {mode === 'temp' ? `Hourly Temperature (°${unit})` : 'Hourly Precipitation (%)'}
          </h2>
        </div>

        <div style={{ display: 'flex', gap: 'var(--space-1)' }} role="group" aria-label="Hourly metric toggle">
          <Button
            size="sm"
            variant={mode === 'temp' ? 'primary' : 'ghost'}
            onClick={() => setMode('temp')}
          >
            Temperature
          </Button>
          <Button
            size="sm"
            variant={mode === 'precip' ? 'primary' : 'ghost'}
            onClick={() => setMode('precip')}
          >
            Precipitation
          </Button>
        </div>
      </div>

      {/* Explicit height + minWidth: 0 prevents Recharts 0-width warnings inside CSS grid */}
      <div style={{ width: '100%', height: 230, minWidth: 0 }}>
        <ResponsiveContainer width="100%" height="100%">
          {mode === 'temp' ? (
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="atmosOchreFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#e5a93c" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#e5a93c" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="var(--border-subtle)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="time"
                stroke="var(--text-muted)"
                interval={2}
                tick={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                stroke="var(--text-muted)"
                tick={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => `${value}°`}
              />
              <Tooltip content={<HourlyTooltip unit={unit} mode="temp" />} />
              <Area
                type="monotone"
                dataKey="displayTemp"
                stroke="var(--accent-primary)"
                strokeWidth={2.5}
                fill="url(#atmosOchreFill)"
                activeDot={{
                  r: 5,
                  fill: 'var(--accent-primary)',
                  stroke: 'var(--surface-primary)',
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          ) : (
            <BarChart data={chartData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
              <CartesianGrid
                stroke="var(--border-subtle)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="time"
                stroke="var(--text-muted)"
                interval={2}
                tick={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                stroke="var(--text-muted)"
                tick={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => `${value}%`}
              />
              <Tooltip content={<HourlyTooltip unit={unit} mode="precip" />} />
              <Bar dataKey="precipPct" fill="var(--status-calm)" radius={[5, 5, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </SurfaceCard>
  );
}
