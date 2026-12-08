import { useEffect, useMemo, useState } from 'react';
import { Cloud, CloudRain, Globe, Map as MapIcon, Thermometer, Wind } from 'lucide-react';
import { motion } from 'motion/react';
import { Badge, Button, SurfaceCard } from '../components/common';
import { MapLegend, RadarTimeline, WeatherMap2D } from '../components/maps';
import GlobeView from '../components/three/GlobeView';
import { useShell } from '../context/ShellContext';
import { useWeather } from '../context/WeatherContext';
import {
  DEFAULT_LOCATIONS,
  fetchRainViewerFrames,
  fetchRegionalWeatherGrid,
} from '../services';
import './Pages.css';

const MAP_LAYERS = [
  { id: 'precip', label: 'Precipitation', icon: CloudRain },
  { id: 'temp', label: 'Temperature', icon: Thermometer },
  { id: 'clouds', label: 'Clouds', icon: Cloud },
  { id: 'wind', label: 'Wind', icon: Wind },
];

/**
 * Interactive Weather Maps & Optional 3D Atmospheric Globe Page (/maps).
 * Mounts directly from activeLocation coordinates so the map & radar work even if
 * primary forecast telemetry is still syncing.
 */
export default function MapsPage() {
  const { theme, unit } = useShell();
  const { activeLocation, recentLocations, weather } = useWeather();

  const [viewMode, setViewMode] = useState('2d');
  const [activeLayer, setActiveLayer] = useState('precip');

  const [radarFrames, setRadarFrames] = useState([]);
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const [gridData, setGridData] = useState(null);
  const [layerNotice, setLayerNotice] = useState('');

  // Load RainViewer radar frames (cached 5m)
  useEffect(() => {
    let cancelled = false;

    fetchRainViewerFrames()
      .then((res) => {
        if (!cancelled && res.frames.length > 0) {
          setRadarFrames(res.frames);
          setFrameIndex(res.frames.length - 1);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLayerNotice('RainViewer radar tiles temporarily unavailable.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Load regional Open-Meteo spatial grid around active city (cached 10m)
  useEffect(() => {
    let cancelled = false;
    setLayerNotice('');

    fetchRegionalWeatherGrid(activeLocation)
      .then((bundle) => {
        if (!cancelled) {
          setGridData(bundle);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLayerNotice('Regional spatial weather grid could not be refreshed.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeLocation]);

  // Animate RainViewer radar frames when playing
  useEffect(() => {
    if (!playing || activeLayer !== 'precip' || radarFrames.length < 2) {
      return undefined;
    }
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % radarFrames.length);
    }, 750);
    return () => clearInterval(timer);
  }, [playing, activeLayer, radarFrames.length]);

  const stationPool = useMemo(() => {
    const map = new Map();
    [activeLocation, ...recentLocations, ...DEFAULT_LOCATIONS].forEach((loc) => {
      if (loc && !map.has(loc.id)) map.set(loc.id, loc);
    });
    return Array.from(map.values());
  }, [activeLocation, recentLocations]);

  const currentRadarUrl = radarFrames[frameIndex]?.tileUrl || '';

  return (
    <motion.div
      className="atmos-section"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
    >
      <div className="atmos-section-header">
        <div>
          <span className="atmos-eyebrow">Spatial Intelligence</span>
          <h1>Weather Maps &amp; Atmospheric Globe</h1>
        </div>

        <div className="atmos-map-mode-switch" role="group" aria-label="Map view mode">
          <Button
            size="sm"
            variant={viewMode === '2d' ? 'primary' : 'secondary'}
            leftIcon={<MapIcon size={14} aria-hidden="true" />}
            onClick={() => setViewMode('2d')}
          >
            2D Weather Map
          </Button>
          <Button
            size="sm"
            variant={viewMode === '3d' ? 'primary' : 'secondary'}
            leftIcon={<Globe size={14} aria-hidden="true" />}
            onClick={() => setViewMode('3d')}
          >
            3D Globe
          </Button>
        </div>
      </div>

      {layerNotice && <Badge variant="caution">{layerNotice}</Badge>}

      {viewMode === '2d' ? (
        <SurfaceCard variant="elevated" padding="none" className="atmos-map-shell">
          <div className="atmos-map-toolbar">
            <div className="atmos-map-layers" role="group" aria-label="Weather map layers">
              {MAP_LAYERS.map(({ id, label, icon: Icon }) => (
                <Button
                  key={id}
                  size="sm"
                  variant={activeLayer === id ? 'primary' : 'secondary'}
                  leftIcon={<Icon size={14} aria-hidden="true" />}
                  onClick={() => setActiveLayer(id)}
                >
                  {label}
                </Button>
              ))}
            </div>

            <span className="atmos-map-attribution-inline">
              OpenFreeMap &copy; OpenMapTiles &middot; OSM
            </span>
          </div>

          <WeatherMap2D
            activeLocation={activeLocation}
            weather={weather}
            theme={theme}
            unit={unit}
            activeLayer={activeLayer}
            radarTileUrl={currentRadarUrl}
            gridData={gridData}
          />

          <MapLegend activeLayer={activeLayer} unit={unit} />

          {activeLayer === 'precip' && (
            <RadarTimeline
              frames={radarFrames}
              frameIndex={frameIndex}
              onSelectFrame={(idx) => {
                setPlaying(false);
                setFrameIndex(idx);
              }}
              playing={playing}
              onTogglePlay={() => setPlaying((prev) => !prev)}
            />
          )}
        </SurfaceCard>
      ) : (
        <GlobeView
          activeLocation={activeLocation}
          weather={weather}
          stations={stationPool}
          gridPoints={gridData?.points || []}
          unit={unit}
        />
      )}
    </motion.div>
  );
}
