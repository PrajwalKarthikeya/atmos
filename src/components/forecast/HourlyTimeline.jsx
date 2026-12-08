import { CloudRain, Droplets, Wind } from 'lucide-react';
import { formatTemp, safeMetric } from '../../utils/weatherCodes';
import { EmptyState, SurfaceCard } from '../common';
import WeatherIcon from '../weather/WeatherIcon';
import './HourlyTimeline.css';

/**
 * Scrollable hour-by-hour timeline for the currently selected forecast date.
 */
export default function HourlyTimeline({ hours = [], unit = 'C', dateLabel = '' }) {
  if (!hours.length) {
    return (
      <EmptyState
        title="Hourly timeline unavailable for this date"
        description="Open-Meteo did not provide hourly intervals for the selected day."
      />
    );
  }

  return (
    <SurfaceCard variant="default" padding="lg" className="atmos-hourly-timeline">
      <div className="atmos-hourly-timeline__head">
        <div>
          <span className="atmos-eyebrow">Hour-by-Hour Progression</span>
          <h2>Hourly Timeline {dateLabel ? `· ${dateLabel}` : ''}</h2>
        </div>
        <span className="atmos-hourly-timeline__count tabular-nums">
          {hours.length} hourly slots
        </span>
      </div>

      <div className="atmos-hourly-timeline__track">
        {hours.map((slot) => (
          <article key={slot.isoTime} className="atmos-hour-slot">
            <span className="atmos-hour-slot__time tabular-nums">{slot.time}</span>

            <WeatherIcon
              group={slot.weatherGroup}
              isDay={slot.isDay}
              size={18}
              label={slot.condition}
            />

            <div className="atmos-hour-slot__temp tabular-nums">
              {formatTemp(slot.tempC, unit)}
            </div>

            <div className="atmos-hour-slot__feels tabular-nums">
              Feels {formatTemp(slot.feelsLikeC, unit)}
            </div>

            <div className="atmos-hour-slot__meta tabular-nums">
              <span>
                <CloudRain size={12} aria-hidden="true" /> {safeMetric(slot.precipPct, '%')}
              </span>
              <span>
                <Wind size={12} aria-hidden="true" /> {safeMetric(slot.windKmh, ' km/h')}
              </span>
              <span>
                <Droplets size={12} aria-hidden="true" /> {safeMetric(slot.humidityPct, '%')}
              </span>
            </div>
          </article>
        ))}
      </div>
    </SurfaceCard>
  );
}
