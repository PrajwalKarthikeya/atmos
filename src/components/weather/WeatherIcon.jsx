import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Sun,
} from 'lucide-react';
import { motion } from 'motion/react';
import './WeatherIcon.css';

function resolveIconComponent(group, isDay) {
  switch (group) {
    case 'clear':
      return isDay ? Sun : Moon;
    case 'partly':
      return isDay ? CloudSun : CloudMoon;
    case 'fog':
      return CloudFog;
    case 'rain':
      return CloudRain;
    case 'snow':
      return CloudSnow;
    case 'storm':
      return CloudLightning;
    case 'cloudy':
    default:
      return Cloud;
  }
}

/**
 * Dynamic condition-aware weather icon badge reacting to WMO group and day/night.
 */
export default function WeatherIcon({
  group = 'cloudy',
  isDay = true,
  size = 28,
  label = 'Weather condition',
}) {
  const IconComponent = resolveIconComponent(group, isDay);
  const toneClass =
    group === 'storm'
      ? 'is-storm'
      : group === 'rain'
        ? 'is-rain'
        : group === 'clear' || group === 'partly'
          ? isDay
            ? 'is-solar'
            : 'is-night'
          : 'is-mist';

  return (
    <motion.span
      key={`${group}-${isDay}`}
      initial={{ scale: 0.9, opacity: 0.5 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={`atmos-wx-icon ${toneClass}`}
      role="img"
      aria-label={label}
    >
      <IconComponent size={size} strokeWidth={1.75} aria-hidden="true" />
    </motion.span>
  );
}
