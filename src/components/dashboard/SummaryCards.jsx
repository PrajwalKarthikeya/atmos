import { CloudRain, Eye, Gauge, ShieldCheck, Sun, Wind } from 'lucide-react';
import { useShell } from '../../context/ShellContext';
import { useWeather } from '../../context/WeatherContext';
import { classifyUvIndex, formatTemp, safeMetric } from '../../utils/weatherCodes';
import { Badge, SurfaceCard } from '../common';
import './SummaryCards.css';

/**
 * Three purpose-built visual summary cards (Wind Compass, Precipitation/Moisture,
 * and UV/Visibility/Pressure/AQI) designed to avoid repetitive identical boxes.
 */
export default function SummaryCards() {
  const { unit } = useShell();
  const { weather } = useWeather();

  const current = weather?.current || {};
  const telemetry = weather?.telemetry || {};
  const hourly12 = (weather?.hourly || []).slice(0, 12);

  const windDeg = typeof telemetry.windDeg === 'number' ? telemetry.windDeg : 0;
  const uvMeta = classifyUvIndex(telemetry.uvIndex);

  return (
    <section className="atmos-summary-grid" aria-label="Atmospheric summary cards">
      {/* 1. Wind & Directional Compass Card */}
      <SurfaceCard variant="elevated" padding="lg" className="atmos-summary-card">
        <div className="atmos-summary-card__head">
          <div>
            <span className="atmos-eyebrow">Airflow</span>
            <h2>Wind &amp; Bearing</h2>
          </div>
          <Wind size={18} className="atmos-summary-card__icon" aria-hidden="true" />
        </div>

        <div className="atmos-compass-layout">
          <div className="atmos-compass" aria-hidden="true">
            <svg viewBox="0 0 100 100" className="atmos-compass__svg">
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="var(--border-strong)"
                strokeWidth="1.5"
              />
              <text x="50" y="16" textAnchor="middle" className="atmos-compass__cardinal">
                N
              </text>
              <text x="86" y="53" textAnchor="middle" className="atmos-compass__cardinal">
                E
              </text>
              <text x="50" y="91" textAnchor="middle" className="atmos-compass__cardinal">
                S
              </text>
              <text x="14" y="53" textAnchor="middle" className="atmos-compass__cardinal">
                W
              </text>
              <g
                style={{
                  transform: `rotate(${windDeg}deg)`,
                  transformOrigin: '50px 50px',
                  transition: 'transform 450ms var(--ease-standard)',
                }}
              >
                <polygon points="50,18 55,50 50,45 45,50" fill="var(--accent-primary)" />
                <polygon points="50,82 54,50 50,55 46,50" fill="var(--text-muted)" opacity="0.55" />
                <circle cx="50" cy="50" r="3.5" fill="var(--text-primary)" />
              </g>
            </svg>
          </div>

          <div className="atmos-summary-card__metrics">
            <div className="atmos-summary-card__big tabular-nums">
              {safeMetric(telemetry.windKmh, ' km/h')}
            </div>
            <p className="atmos-summary-card__sub">
              From <strong>{telemetry.windDir || '—'}</strong> ({safeMetric(telemetry.windDeg, '°')})
            </p>
            <p className="atmos-summary-card__meta tabular-nums">
              Peak gusts: {safeMetric(telemetry.gustKmh, ' km/h')}
            </p>
          </div>
        </div>
      </SurfaceCard>

      {/* 2. Precipitation & Moisture Card */}
      <SurfaceCard variant="elevated" padding="lg" className="atmos-summary-card">
        <div className="atmos-summary-card__head">
          <div>
            <span className="atmos-eyebrow">Moisture &amp; Rain</span>
            <h2>Precipitation</h2>
          </div>
          <CloudRain size={18} className="atmos-summary-card__icon" aria-hidden="true" />
        </div>

        <div className="atmos-precip-top">
          <div>
            <div className="atmos-summary-card__big tabular-nums">
              {safeMetric(current.precipMm, ' mm', 1)}
            </div>
            <p className="atmos-summary-card__sub tabular-nums">
              Today total: {safeMetric(current.todayPrecipSum, ' mm', 1)} &middot; Peak{' '}
              {safeMetric(current.todayMaxPrecipPct, '%')}
            </p>
          </div>
          <div className="atmos-moisture-pair tabular-nums">
            <span>Humidity {safeMetric(telemetry.humidityPct, '%')}</span>
            <span>Dew pt {formatTemp(telemetry.dewPointC, unit)}</span>
          </div>
        </div>

        <div className="atmos-precip-bars" aria-label="Next 12 hours precipitation chance">
          {hourly12.map((slot) => (
            <div
              key={slot.isoTime}
              className="atmos-precip-bar-col"
              title={`${slot.time}: ${slot.precipPct}%`}
            >
              <div className="atmos-precip-bar-track">
                <span
                  className="atmos-precip-bar-fill"
                  style={{ height: `${Math.max(8, slot.precipPct || 0)}%` }}
                />
              </div>
              <span className="atmos-precip-bar-time tabular-nums">
                {slot.time.slice(0, 2)}
              </span>
            </div>
          ))}
        </div>
      </SurfaceCard>

      {/* 3. UV Index, Visibility & Barometric Pressure Card */}
      <SurfaceCard variant="elevated" padding="lg" className="atmos-summary-card">
        <div className="atmos-summary-card__head">
          <div>
            <span className="atmos-eyebrow">Clarity &amp; Exposure</span>
            <h2>UV, Pressure &amp; Air</h2>
          </div>
          <Sun size={18} className="atmos-summary-card__icon" aria-hidden="true" />
        </div>

        <div className="atmos-uv-block">
          <div className="atmos-uv-row">
            <span className="atmos-summary-card__big tabular-nums">
              UV {safeMetric(telemetry.uvIndex, '', 1)}
            </span>
            <Badge variant={uvMeta.variant}>{uvMeta.label}</Badge>
          </div>
          <div className="atmos-uv-meter" aria-hidden="true">
            <span
              className="atmos-uv-meter__thumb"
              style={{ left: `${Math.round(uvMeta.ratio * 100)}%` }}
            />
          </div>
        </div>

        <dl className="atmos-clarity-list">
          <div>
            <dt>
              <Eye size={13} aria-hidden="true" /> Visibility
            </dt>
            <dd className="tabular-nums">{safeMetric(telemetry.visibilityKm, ' km', 1)}</dd>
          </div>
          <div>
            <dt>
              <Gauge size={13} aria-hidden="true" /> Pressure
            </dt>
            <dd className="tabular-nums">{safeMetric(telemetry.pressureHpa, ' hPa')}</dd>
          </div>
          <div>
            <dt>
              <ShieldCheck size={13} aria-hidden="true" /> US AQI
            </dt>
            <dd className="tabular-nums">{telemetry.aqiLabel || 'Unavailable'}</dd>
          </div>
        </dl>
      </SurfaceCard>
    </section>
  );
}
