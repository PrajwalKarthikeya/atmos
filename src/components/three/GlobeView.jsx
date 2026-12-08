import { lazy, Suspense, useEffect, useState } from 'react';
import { Cloud, Globe, Layers, Pause, Play } from 'lucide-react';
import { formatCoords, formatTemp } from '../../utils/weatherCodes';
import { Badge, Button, SkeletonBlock, SurfaceCard } from '../common';
import './GlobeView.css';

const AtmosGlobe = lazy(() => import('./AtmosGlobe'));

function isWebGLSupported() {
  try {
    if (typeof window === 'undefined') return true;
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Optional, lazy-loaded 3D Atmospheric Globe container with WebGL guard,
 * layer toggles (clouds & thermal grid overlays), and reduced-motion support.
 */
export default function GlobeView({
  activeLocation,
  weather,
  stations = [],
  gridPoints = [],
  unit = 'C',
}) {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [webglOk, setWebglOk] = useState(true);
  const [showClouds, setShowClouds] = useState(true);
  const [showOverlays, setShowOverlays] = useState(true);
  const [autoRotate, setAutoRotate] = useState(!prefersReduced);

  useEffect(() => {
    setWebglOk(isWebGLSupported());
  }, []);

  return (
    <SurfaceCard variant="elevated" padding="none" className="atmos-globe-card">
      <div className="atmos-globe-toolbar">
        <div className="atmos-globe-toolbar__title">
          <Badge variant="solar" icon={<Globe size={12} aria-hidden="true" />}>
            Optional 3D Globe
          </Badge>
          <span className="atmos-globe-toolbar__hint">
            Drag to rotate &middot; {activeLocation.name} ({formatTemp(weather?.current?.tempC, unit)})
          </span>
        </div>

        <div className="atmos-globe-toolbar__actions">
          <Button
            size="sm"
            variant={showClouds ? 'primary' : 'secondary'}
            leftIcon={<Cloud size={14} aria-hidden="true" />}
            onClick={() => setShowClouds((prev) => !prev)}
          >
            Clouds
          </Button>
          <Button
            size="sm"
            variant={showOverlays ? 'primary' : 'secondary'}
            leftIcon={<Layers size={14} aria-hidden="true" />}
            onClick={() => setShowOverlays((prev) => !prev)}
          >
            Thermal Grid
          </Button>
          <Button
            size="sm"
            variant="ghost"
            leftIcon={autoRotate ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
            onClick={() => setAutoRotate((prev) => !prev)}
          >
            {autoRotate ? 'Pause' : 'Rotate'}
          </Button>
        </div>
      </div>

      {!webglOk ? (
        <div className="atmos-globe-fallback">
          <p>
            WebGL is unavailable in this browser environment. Switch back to the 2D
            Weather Map or enable hardware acceleration to explore the 3D globe.
          </p>
        </div>
      ) : (
        <Suspense
          fallback={
            <div style={{ padding: 'var(--space-6)' }}>
              <SkeletonBlock width="100%" height="22rem" radius="var(--radius-md)" />
            </div>
          }
        >
          <AtmosGlobe
            activeLocation={activeLocation}
            stations={stations}
            gridPoints={gridPoints}
            showClouds={showClouds}
            showOverlays={showOverlays}
            autoRotate={autoRotate}
          />
        </Suspense>
      )}

      <div className="atmos-globe-footer tabular-nums">
        <span>
          Active Pin (Gold): <strong>{activeLocation.name}</strong> &middot;{' '}
          {formatCoords(activeLocation.latitude, activeLocation.longitude)}
        </span>
        <span>
          Stations plotted: {stations.length} &middot; Grid samples: {gridPoints.length}
        </span>
      </div>
    </SurfaceCard>
  );
}
