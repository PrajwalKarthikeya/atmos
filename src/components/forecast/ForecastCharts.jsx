import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge, Button, EmptyState, SurfaceCard } from '../common';
import './ForecastCharts.css';

function toUnitTemp(tempC, unit) {
  if (typeof tempC !== 'number') return null;
  return unit === 'F' ? Math.round((tempC * 9) / 5 + 32) : Math.round(tempC);
}

function HourlyChartTooltip({ active, payload, label, unit, tab }) {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0].payload;

  return (
    <div className="atmos-chart-tooltip">
      <div className="atmos-chart-tooltip__title tabular-nums">
        {label} &middot; {point.condition}
      </div>
      {tab === 'temp' && (
        <>
          <div className="tabular-nums" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
            Temp: {point.displayTemp}&deg;{unit}
          </div>
          <div className="tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            Feels like: {point.displayFeels}&deg;{unit}
          </div>
        </>
      )}
      {tab === 'rain' && (
        <>
          <div className="tabular-nums" style={{ color: 'var(--status-calm)', fontWeight: 600 }}>
            Probability: {point.precipPct}%
          </div>
          <div className="tabular-nums" style={{ color: 'var(--accent-primary)' }}>
            Volume: {point.precipMm} mm
          </div>
        </>
      )}
      {tab === 'wind' && (
        <>
          <div className="tabular-nums" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
            Wind: {point.windKmh ?? 'N/A'} km/h
          </div>
          <div className="tabular-nums" style={{ color: 'var(--status-calm)' }}>
            Humidity: {point.humidityPct ?? 'N/A'}%
          </div>
        </>
      )}
    </div>
  );
}

function ExtendedTooltip({ active, payload, unit }) {
  if (!active || !payload || !payload.length) return null;
  const day = payload[0].payload;

  return (
    <div className="atmos-chart-tooltip">
      <div className="atmos-chart-tooltip__title">
        {day.day} ({day.shortDate}) &middot; {day.summary}
      </div>
      <div className="tabular-nums" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
        High {day.displayHigh}&deg;{unit} / Low {day.displayLow}&deg;{unit}
      </div>
      <div className="tabular-nums" style={{ color: 'var(--status-calm)' }}>
        Rain chance: {day.precipPct ?? 0}% ({day.precipSum ?? 0} mm)
      </div>
    </div>
  );
}

/**
 * Analytical charts for the Forecast Intelligence page:
 * 1) Selected-Day tabs: Temperature & Feels-Like, Rainfall, and Wind & Humidity
 * 2) 14-Day High/Low Temperature & Precipitation Overview
 */
export default function ForecastCharts({
  hours = [],
  days = [],
  unit = 'C',
  dateLabel = '',
}) {
  const [tab, setTab] = useState('temp');

  const hourlyData = hours.map((h) => ({
    ...h,
    displayTemp: toUnitTemp(h.tempC, unit),
    displayFeels: toUnitTemp(h.feelsLikeC, unit),
  }));

  const dailyData = days.map((d) => ({
    ...d,
    displayHigh: toUnitTemp(d.highC, unit),
    displayLow: toUnitTemp(d.lowC, unit),
  }));

  return (
    <div className="atmos-forecast-charts">
      {/* Selected Day Multi-Metric Chart */}
      <SurfaceCard variant="default" padding="lg">
        <div className="atmos-forecast-charts__head">
          <div>
            <span className="atmos-eyebrow">Day Analytics {dateLabel ? `· ${dateLabel}` : ''}</span>
            <h2>Hourly Curves &amp; Trends</h2>
          </div>

          <div className="atmos-forecast-charts__tabs" role="group" aria-label="Forecast chart selector">
            <Button
              size="sm"
              variant={tab === 'temp' ? 'primary' : 'ghost'}
              onClick={() => setTab('temp')}
            >
              Temperature
            </Button>
            <Button
              size="sm"
              variant={tab === 'rain' ? 'primary' : 'ghost'}
              onClick={() => setTab('rain')}
            >
              Rainfall
            </Button>
            <Button
              size="sm"
              variant={tab === 'wind' ? 'primary' : 'ghost'}
              onClick={() => setTab('wind')}
            >
              Wind &amp; Humidity
            </Button>
          </div>
        </div>

        {hourlyData.length === 0 ? (
          <EmptyState
            title="Hourly chart data unavailable"
            description="No hourly records were provided for the selected date."
          />
        ) : (
          <div style={{ width: '100%', height: 255, minWidth: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              {tab === 'temp' ? (
                <AreaChart data={hourlyData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="atmosTempDayFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#e5a93c" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#e5a93c" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="time"
                    stroke="var(--text-muted)"
                    interval={2}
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
                  <Tooltip content={<HourlyChartTooltip unit={unit} tab="temp" />} />
                  <Area
                    type="monotone"
                    dataKey="displayTemp"
                    stroke="var(--accent-primary)"
                    strokeWidth={2.5}
                    fill="url(#atmosTempDayFill)"
                  />
                  <Line
                    type="monotone"
                    dataKey="displayFeels"
                    stroke="var(--status-mist)"
                    strokeWidth={1.75}
                    strokeDasharray="4 4"
                    dot={false}
                  />
                </AreaChart>
              ) : tab === 'rain' ? (
                <ComposedChart data={hourlyData} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="time"
                    stroke="var(--text-muted)"
                    interval={2}
                    tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="pct"
                    domain={[0, 100]}
                    stroke="var(--text-muted)"
                    tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <YAxis
                    yAxisId="mm"
                    orientation="right"
                    stroke="var(--text-muted)"
                    tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}mm`}
                  />
                  <Tooltip content={<HourlyChartTooltip unit={unit} tab="rain" />} />
                  <Bar
                    yAxisId="pct"
                    dataKey="precipPct"
                    fill="var(--status-calm)"
                    fillOpacity={0.75}
                    radius={[4, 4, 0, 0]}
                  />
                  <Line
                    yAxisId="mm"
                    type="monotone"
                    dataKey="precipMm"
                    stroke="var(--accent-primary)"
                    strokeWidth={2}
                    dot={false}
                  />
                </ComposedChart>
              ) : (
                <ComposedChart data={hourlyData} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="time"
                    stroke="var(--text-muted)"
                    interval={2}
                    tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    yAxisId="wind"
                    stroke="var(--text-muted)"
                    tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}`}
                  />
                  <YAxis
                    yAxisId="hum"
                    orientation="right"
                    domain={[0, 100]}
                    stroke="var(--text-muted)"
                    tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip content={<HourlyChartTooltip unit={unit} tab="wind" />} />
                  <Line
                    yAxisId="wind"
                    type="monotone"
                    dataKey="windKmh"
                    stroke="var(--accent-primary)"
                    strokeWidth={2.5}
                    dot={false}
                  />
                  <Line
                    yAxisId="hum"
                    type="monotone"
                    dataKey="humidityPct"
                    stroke="var(--status-calm)"
                    strokeWidth={2}
                    dot={false}
                  />
                </ComposedChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </SurfaceCard>

      {/* 14-Day Overview Chart */}
      <SurfaceCard variant="default" padding="lg">
        <div className="atmos-forecast-charts__head">
          <div>
            <span className="atmos-eyebrow">Two-Week Horizon</span>
            <h2>14-Day High/Low &amp; Rainfall Trend</h2>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <Badge variant="solar">High / Low &deg;{unit}</Badge>
            <Badge variant="calm">Rain %</Badge>
          </div>
        </div>

        <div style={{ width: '100%', height: 255, minWidth: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dailyData} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="shortDate"
                stroke="var(--text-muted)"
                interval={1}
                tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="temp"
                stroke="var(--text-muted)"
                tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}°`}
              />
              <YAxis
                yAxisId="rain"
                orientation="right"
                domain={[0, 100]}
                stroke="var(--text-muted)"
                tick={{ fontSize: 11, fontFamily: 'var(--font-mono)' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
              />
              <Tooltip content={<ExtendedTooltip unit={unit} />} />
              <Bar
                yAxisId="rain"
                dataKey="precipPct"
                fill="var(--status-calm)"
                fillOpacity={0.35}
                radius={[4, 4, 0, 0]}
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="displayHigh"
                stroke="var(--accent-primary)"
                strokeWidth={2.5}
                dot={{ r: 3, fill: 'var(--accent-primary)' }}
              />
              <Line
                yAxisId="temp"
                type="monotone"
                dataKey="displayLow"
                stroke="var(--status-mist)"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </SurfaceCard>
    </div>
  );
}
