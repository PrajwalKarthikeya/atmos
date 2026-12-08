import { useShell } from '../../context/ShellContext';
import { useWeather } from '../../context/WeatherContext';
import './AtmosphericBackdrop.css';

/**
 * Subtle condition-reactive atmospheric background layer behind the ATMOS shell.
 * Pure CSS GPU-friendly layers with pointer-events: none and reduced-motion support.
 */
export default function AtmosphericBackdrop() {
  const { mood } = useShell();
  const { weather } = useWeather();

  const group = weather?.current?.weatherGroup || 'cloudy';
  const isDay = weather?.current?.isDay ?? true;

  const layerVariant =
    mood === 'storm' || group === 'storm'
      ? 'storm'
      : mood === 'rain' || group === 'rain'
        ? 'rain'
        : !isDay && (group === 'clear' || group === 'partly')
          ? 'night'
          : group === 'fog' || group === 'cloudy' || mood === 'overcast'
            ? 'mist'
            : 'clear';

  return (
    <div
      className={`atmos-backdrop atmos-backdrop--${layerVariant}`}
      aria-hidden="true"
    >
      {layerVariant === 'rain' && <div className="atmos-backdrop__rain" />}
      {layerVariant === 'mist' && <div className="atmos-backdrop__mist" />}
      {layerVariant === 'night' && <div className="atmos-backdrop__stars" />}
      {layerVariant === 'storm' && <div className="atmos-backdrop__storm" />}
    </div>
  );
}
