import { Droplets, Eye, Gauge, ShieldCheck, Sun, Wind } from 'lucide-react';
import { useShell } from '../../context/ShellContext';
import { useWeather } from '../../context/WeatherContext';
import { formatTemp, safeMetric } from '../../utils/weatherCodes';
import { SurfaceCard } from '../common';
import './TelemetryInstrument.css';

/**
 * Unified instrument telemetry strip backed by live Open-Meteo + Air Quality data.
 * Gracefully displays "N/A" or "Unavailable" when specific sensors are absent.
 */
export default function TelemetryInstrument() {
  const { unit } = useShell();
  const { weather } = useWeather();
  const telemetry = weather?.telemetry || {};

  const readings = [
    {
      label: 'Wind & Gusts',
      value: safeMetric(telemetry.windKmh, ' km/h'),
      meta: `${telemetry.windDir || '—'} · Gusts ${safeMetric(telemetry.gustKmh, ' km/h')}`,
      icon: Wind,
    },
    {
      label: 'Surface Pressure',
      value: safeMetric(telemetry.pressureHpa, ' hPa'),
      meta: `Cloud cover: ${safeMetric(telemetry.cloudCoverPct, '%')}`,
      icon: Gauge,
    },
    {
      label: 'Humidity & Dew Point',
      value: safeMetric(telemetry.humidityPct, '%'),
      meta: `Dew point ${formatTemp(telemetry.dewPointC, unit)}`,
      icon: Droplets,
    },
    {
      label: 'Visibility',
      value: safeMetric(telemetry.visibilityKm, ' km', 1),
      meta: 'Surface horizontal range',
      icon: Eye,
    },
    {
      label: 'UV Index',
      value: safeMetric(telemetry.uvIndex, '', 1),
      meta:
        typeof telemetry.uvIndex === 'number' && telemetry.uvIndex >= 6
          ? 'Sun protection advised'
          : 'Moderate / low exposure',
      icon: Sun,
    },
    {
      label: 'Air Quality (US AQI)',
      value: telemetry.aqiLabel || 'Unavailable',
      meta:
        typeof telemetry.pm25 === 'number'
          ? `PM2.5: ${telemetry.pm25} µg/m³`
          : 'Air quality feed unavailable',
      icon: ShieldCheck,
    },
  ];

  return (
    <SurfaceCard variant="default" padding="lg" className="atmos-telemetry">
      <div className="atmos-telemetry__header">
        <span className="atmos-eyebrow">Atmospheric Telemetry</span>
        <h2>Instrument Readout</h2>
      </div>

      <div className="atmos-telemetry__grid">
        {readings.map(({ label, value, meta, icon: Icon }) => (
          <div key={label} className="atmos-telemetry__cell">
            <div className="atmos-telemetry__label">
              <Icon size={14} className="atmos-telemetry__icon" aria-hidden="true" />
              <span>{label}</span>
            </div>
            <div className="atmos-telemetry__value tabular-nums">{value}</div>
            <div className="atmos-telemetry__meta">{meta}</div>
          </div>
        ))}
      </div>
    </SurfaceCard>
  );
}
