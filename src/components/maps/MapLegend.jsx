/**
 * Dynamic legend bar adapting to whichever weather layer is active.
 */
export default function MapLegend({ activeLayer, unit = 'C' }) {
  const configs = {
    precip: {
      title: 'Precipitation Radar (Past 2h)',
      gradient: 'linear-gradient(90deg, #3b82f6 0%, #22d3ee 40%, #facc15 72%, #ef4444 100%)',
      labels: ['Light', 'Moderate', 'Heavy', 'Intense'],
      source: 'RainViewer (Zoom <= 7)',
    },
    temp: {
      title: `Surface Temperature (°${unit})`,
      gradient:
        'linear-gradient(90deg, #64748b 0%, #74a889 38%, #e5a93c 72%, #e06d53 100%)',
      labels: unit === 'F' ? ['15°', '50°', '75°', '100°+'] : ['-10°', '10°', '24°', '38°+'],
      source: 'Open-Meteo Regional Grid',
    },
    clouds: {
      title: 'Cloud Coverage (%)',
      gradient:
        'linear-gradient(90deg, rgba(154,163,173,0.12) 0%, rgba(203,213,225,0.5) 50%, rgba(243,241,236,0.92) 100%)',
      labels: ['0% Clear', '35%', '70%', '100% Overcast'],
      source: 'Open-Meteo Regional Grid',
    },
    wind: {
      title: 'Wind Streamlines (km/h)',
      gradient: 'linear-gradient(90deg, #74a889 0%, #e5a93c 60%, #e06d53 100%)',
      labels: ['Calm (<10)', 'Breeze (25)', 'Strong (45+)', 'Gale'],
      source: 'Open-Meteo 10m Wind',
    },
  };

  const cfg = configs[activeLayer] || configs.precip;

  return (
    <div className="atmos-map-legend" aria-label="Weather layer legend">
      <div className="atmos-map-legend__top">
        <strong>{cfg.title}</strong>
        <span>{cfg.source}</span>
      </div>
      <div
        className="atmos-map-legend__bar"
        style={{ background: cfg.gradient }}
        aria-hidden="true"
      />
      <div className="atmos-map-legend__ticks tabular-nums">
        {cfg.labels.map((lbl) => (
          <span key={lbl}>{lbl}</span>
        ))}
      </div>
    </div>
  );
}
