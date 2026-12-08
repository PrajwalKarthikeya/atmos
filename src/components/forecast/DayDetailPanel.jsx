import { CloudRain, Sun, Sunrise, Sunset, Wind } from 'lucide-react';
import { formatTemp, safeMetric } from '../../utils/weatherCodes';
import { Badge, SurfaceCard } from '../common';
import WeatherIcon from '../weather/WeatherIcon';
import './DayDetailPanel.css';

/**
 * Detailed summary card for whichever date is selected in the 14-day forecast.
 */
export default function DayDetailPanel({ day, unit = 'C' }) {
  if (!day) return null;

  return (
    <SurfaceCard variant="accent" padding="lg" className="atmos-day-detail">
      <div className="atmos-day-detail__head">
        <div className="atmos-day-detail__identity">
          <WeatherIcon
            group={day.weatherGroup}
            isDay
            size={30}
            label={day.summary}
          />
          <div>
            <span className="atmos-eyebrow">
              {day.day} &middot; {day.shortDate}
            </span>
            <h2>{day.summary}</h2>
          </div>
        </div>

        <div className="atmos-day-detail__temps tabular-nums">
          <Badge variant="solar">
            High {formatTemp(day.highC, unit)}
          </Badge>
          <Badge variant="neutral">
            Low {formatTemp(day.lowC, unit)}
          </Badge>
        </div>
      </div>

      <p className="atmos-day-detail__narrative">{day.summaryNarrative}</p>

      <dl className="atmos-day-detail__metrics tabular-nums">
        <div>
          <dt>
            <CloudRain size={14} aria-hidden="true" /> Rain Chance / Volume
          </dt>
          <dd>
            {safeMetric(day.precipPct, '%')} &middot; {safeMetric(day.precipSum, ' mm', 1)}
          </dd>
        </div>
        <div>
          <dt>
            <Wind size={14} aria-hidden="true" /> Peak Wind
          </dt>
          <dd>{safeMetric(day.windMax, ' km/h')}</dd>
        </div>
        <div>
          <dt>
            <Sun size={14} aria-hidden="true" /> Max UV Index
          </dt>
          <dd>{safeMetric(day.uvMax, '', 1)}</dd>
        </div>
        <div>
          <dt>
            <Sunrise size={14} aria-hidden="true" /> Daylight ({day.daylightDuration})
          </dt>
          <dd>
            {day.sunrise} &rarr; <Sunset size={13} style={{ verticalAlign: 'middle' }} aria-hidden="true" />{' '}
            {day.sunset}
          </dd>
        </div>
      </dl>
    </SurfaceCard>
  );
}
