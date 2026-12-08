import { Sunrise, Sunset } from 'lucide-react';
import { useWeather } from '../../context/WeatherContext';
import { Badge, SurfaceCard } from '../common';
import './SolarArcPanel.css';

/**
 * Companion panel to HeroAtmosphere showing the city's live SVG daylight horizon arc
 * and weather-derived outdoor briefing window.
 */
export default function SolarArcPanel() {
  const { weather } = useWeather();
  const solar = weather?.solar || { sunrise: '—', sunset: '—', daylightProgress: 0.5 };
  const briefing = weather?.briefing || {
    readiness: 'Favorable',
    window: 'Daylight Hours',
    note: 'Outdoor briefing unavailable.',
  };

  const progress = Math.min(1, Math.max(0, solar.daylightProgress ?? 0.5));

  // Parametric point along quadratic Bezier arc M 20 100 Q 140 12 260 100
  const t = progress;
  const x = (1 - t) * (1 - t) * 20 + 2 * (1 - t) * t * 140 + t * t * 260;
  const y = (1 - t) * (1 - t) * 100 + 2 * (1 - t) * t * 12 + t * t * 100;

  const readinessVariant =
    briefing.readiness === 'Optimal'
      ? 'calm'
      : briefing.readiness === 'Favorable'
        ? 'solar'
        : 'caution';

  return (
    <SurfaceCard variant="elevated" padding="lg" className="atmos-solar">
      <div className="atmos-solar__top">
        <div>
          <span className="atmos-eyebrow">Daylight Cycle</span>
          <h2 className="atmos-solar__title">Solar Horizon Arc</h2>
        </div>
        <Badge variant={readinessVariant} dot>
          {briefing.readiness}
        </Badge>
      </div>

      <div className="atmos-solar__arc-wrap">
        <svg viewBox="0 0 280 120" className="atmos-solar__svg" aria-hidden="true">
          <line
            x1="12"
            y1="100"
            x2="268"
            y2="100"
            stroke="var(--border-strong)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
          <path
            d="M 20 100 Q 140 12 260 100"
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="2"
          />
          <path
            d="M 20 100 Q 140 12 260 100"
            fill="none"
            stroke="var(--accent-primary)"
            strokeWidth="2.5"
            strokeDasharray="280"
            strokeDashoffset={280 - 280 * progress}
            strokeLinecap="round"
          />
          <circle cx={x} cy={y} r="10" fill="var(--accent-primary)" fillOpacity="0.2" />
          <circle cx={x} cy={y} r="5" fill="var(--accent-primary)" />
        </svg>

        <div className="atmos-solar__times tabular-nums">
          <span>
            <Sunrise size={14} aria-hidden="true" /> {solar.sunrise}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>
            {solar.duration || '—'}
          </span>
          <span>
            <Sunset size={14} aria-hidden="true" /> {solar.sunset}
          </span>
        </div>
      </div>

      <div className="atmos-solar__briefing">
        <div className="atmos-solar__window">
          <span>Recommended Window</span>
          <strong className="tabular-nums">{briefing.window}</strong>
        </div>
        <p className="atmos-solar__note">{briefing.note}</p>
      </div>
    </SurfaceCard>
  );
}
