import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CloudRain,
  Droplets,
  GitCompare,
  Star,
  Trash2,
  Wind,
} from 'lucide-react';
import { Badge, Button, SkeletonBlock, SurfaceCard } from '../common';
import WeatherIcon from '../weather/WeatherIcon';
import { formatTemp, safeMetric } from '../../utils/weatherCodes';
import './LocationCard.css';

/**
 * Rich live weather card for a Saved Location.
 * Fetches through the shared cached service layer (getWeatherForLocation).
 */
export default function LocationCard({
  location,
  unit = 'C',
  isActive = false,
  isFavorite = false,
  isCompared = false,
  getWeatherForLocation,
  onSelect,
  onToggleFavorite,
  onToggleCompare,
  onOpenForecast,
  onRemove,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setErr('');

    getWeatherForLocation(location)
      .then((bundle) => {
        if (!cancelled) setData(bundle);
      })
      .catch(() => {
        if (!cancelled) setErr('Weather unavailable');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [location, getWeatherForLocation]);

  const current = data?.current;
  const telemetry = data?.telemetry;

  return (
    <SurfaceCard
      variant={isActive ? 'accent' : 'elevated'}
      padding="md"
      className="atmos-loc-card"
    >
      <div className="atmos-loc-card__head">
        <div>
          <div className="atmos-loc-card__title-row">
            <h3>{location.name}</h3>
            {isActive && <Badge variant="solar">Active</Badge>}
          </div>
          <p className="atmos-loc-card__sub tabular-nums">
            {location.country || location.region || 'Station'}
            {current?.time ? ` · ${current.time}` : ''}
          </p>
        </div>

        <div className="atmos-loc-card__top-btns">
          <button
            type="button"
            className={`atmos-loc-icon-btn ${isFavorite ? 'is-fav' : ''}`}
            onClick={() => onToggleFavorite(location)}
            aria-label={isFavorite ? `Unfavorite ${location.name}` : `Favorite ${location.name}`}
            title={isFavorite ? 'Remove favorite' : 'Pin as favorite'}
          >
            <Star size={15} fill={isFavorite ? 'currentColor' : 'none'} />
          </button>
          <button
            type="button"
            className="atmos-loc-icon-btn is-danger"
            onClick={() => onRemove(location.id)}
            aria-label={`Remove ${location.name} from saved`}
            title="Remove saved location"
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <SkeletonBlock width="55%" height="2.75rem" />
          <SkeletonBlock width="100%" height="1.5rem" />
        </div>
      ) : err ? (
        <p className="atmos-loc-card__err">{err}</p>
      ) : (
        <>
          <div className="atmos-loc-card__hero">
            <WeatherIcon
              group={current?.weatherGroup}
              isDay={current?.isDay}
              size={22}
              label={current?.condition || 'Condition'}
            />
            <span className="atmos-loc-card__temp tabular-nums">
              {formatTemp(current?.tempC, unit)}
            </span>
            <div className="atmos-loc-card__meta">
              <span>{current?.condition}</span>
              <span className="tabular-nums">
                H {formatTemp(current?.highC, unit)} / L {formatTemp(current?.lowC, unit)}
              </span>
            </div>
          </div>

          <div className="atmos-loc-card__stats tabular-nums">
            <span>
              <CloudRain size={13} aria-hidden="true" />{' '}
              {safeMetric(current?.todayMaxPrecipPct, '%')}
            </span>
            <span>
              <Droplets size={13} aria-hidden="true" />{' '}
              {safeMetric(telemetry?.humidityPct, '%')}
            </span>
            <span>
              <Wind size={13} aria-hidden="true" />{' '}
              {safeMetric(telemetry?.windKmh, ' km/h')}
            </span>
          </div>
        </>
      )}

      <div className="atmos-loc-card__actions">
        <Button
          size="sm"
          variant={isActive ? 'secondary' : 'primary'}
          disabled={isActive}
          onClick={() => onSelect(location)}
        >
          {isActive ? 'Viewing' : 'Switch'}
        </Button>
        <Button
          size="sm"
          variant={isCompared ? 'secondary' : 'ghost'}
          leftIcon={<GitCompare size={13} aria-hidden="true" />}
          onClick={() => onToggleCompare(location)}
        >
          {isCompared ? 'Comparing' : 'Compare'}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          rightIcon={<ArrowUpRight size={13} aria-hidden="true" />}
          onClick={() => onOpenForecast(location)}
        >
          Forecast
        </Button>
      </div>
    </SurfaceCard>
  );
}
