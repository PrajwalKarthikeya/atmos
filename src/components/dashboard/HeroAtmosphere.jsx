import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { CloudRain, Droplets, MapPin, Search, Sparkles, Sun, Wind } from 'lucide-react';
import { useShell } from '../../context/ShellContext';
import { useWeather } from '../../context/WeatherContext';
import {
  ATMOSPHERE_MOODS,
  formatCoords,
  formatTemp,
  safeMetric,
} from '../../utils/weatherCodes';
import { Badge, Button, SurfaceCard } from '../common';
import WeatherIcon from '../weather/WeatherIcon';
import './HeroAtmosphere.css';

/**
 * Primary Atmospheric Hero Stage backed by live Open-Meteo conditions.
 * Communicates temperature, feels-like, condition icon, and immediate glance metrics.
 */
export default function HeroAtmosphere() {
  const { mood, unit, setSearchOpen } = useShell();
  const { activeLocation, weather, error } = useWeather();
  const stageRef = useRef(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !stageRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.to('.atmos-hero-orb', {
        x: 18,
        y: -10,
        scale: 1.06,
        duration: 6,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });
    }, stageRef);

    return () => ctx.revert();
  }, [mood, activeLocation.id]);

  const activeMood = ATMOSPHERE_MOODS.find((item) => item.id === mood);
  const current = weather?.current;
  const telemetry = weather?.telemetry;
  const elevation = weather?.elevation ?? activeLocation.elevation;

  return (
    <SurfaceCard
      ref={stageRef}
      variant="accent"
      padding="lg"
      className={`atmos-hero atmos-hero--${mood}`}
    >
      <div className="atmos-hero-orb" aria-hidden="true" />

      <div className="atmos-hero__header">
        <div className="atmos-hero__badges">
          <Badge variant="calm" dot>
            Live &middot; Open-Meteo
          </Badge>
          <Badge variant="neutral">{activeMood?.label || 'Atmospheric'}</Badge>
          {error && <Badge variant="caution">Showing cached data</Badge>}
        </div>

        <Button
          variant="secondary"
          size="sm"
          leftIcon={<Search size={14} aria-hidden="true" />}
          onClick={() => setSearchOpen(true)}
        >
          Switch City
        </Button>
      </div>

      <div className="atmos-hero__location">
        <div className="atmos-hero__city-row">
          <MapPin size={18} className="atmos-hero__pin" aria-hidden="true" />
          <h1>
            {activeLocation.name}
            {activeLocation.country ? `, ${activeLocation.country}` : ''}
          </h1>
        </div>
        <p className="atmos-hero__meta tabular-nums">
          {activeLocation.region ? `${activeLocation.region} · ` : ''}
          {current?.time || '—'} {weather?.timezoneAbbr || ''} &middot;{' '}
          {formatCoords(activeLocation.latitude, activeLocation.longitude)}
          {typeof elevation === 'number' ? ` · Elev. ${elevation} m` : ''}
        </p>
      </div>

      <div className="atmos-hero__main">
        <div className="atmos-hero__temp-block">
          <WeatherIcon
            group={current?.weatherGroup}
            isDay={current?.isDay}
            size={30}
            label={current?.condition || 'Weather condition'}
          />
          <span className="atmos-hero__temp tabular-nums">
            {formatTemp(current?.tempC, unit)}
          </span>
          <div className="atmos-hero__range">
            <span className="atmos-hero__condition">
              {current?.condition || 'Unavailable'}
            </span>
            <span className="atmos-hero__hilow tabular-nums">
              Feels {formatTemp(current?.feelsLikeC, unit)} &middot; H{' '}
              {formatTemp(current?.highC, unit)} / L{' '}
              {formatTemp(current?.lowC, unit)}
            </span>
          </div>
        </div>

        <div className="atmos-hero__glance tabular-nums" aria-label="Immediate conditions">
          <span>
            <CloudRain size={14} aria-hidden="true" />
            Precip {safeMetric(current?.todayMaxPrecipPct, '%')}
          </span>
          <span>
            <Wind size={14} aria-hidden="true" />
            Wind {safeMetric(telemetry?.windKmh, ' km/h')} {telemetry?.windDir || ''}
          </span>
          <span>
            <Droplets size={14} aria-hidden="true" />
            Humidity {safeMetric(telemetry?.humidityPct, '%')}
          </span>
          <span>
            <Sun size={14} aria-hidden="true" />
            UV {safeMetric(telemetry?.uvIndex, '', 1)}
          </span>
        </div>

        <p className="atmos-hero__narrative">
          <Sparkles size={15} className="atmos-hero__sparkle" aria-hidden="true" />
          <span>{current?.narrative || 'Meteorological summary unavailable.'}</span>
        </p>
      </div>
    </SurfaceCard>
  );
}
