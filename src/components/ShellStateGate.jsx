import { Search } from 'lucide-react';
import { useShell } from '../context/ShellContext';
import { useWeather } from '../context/WeatherContext';
import { Button, EmptyState, ErrorState, SkeletonBlock, SurfaceCard } from './common';

/**
 * Wraps ATMOS pages with real API loading skeletons, empty, and error states
 * driven directly by WeatherContext.
 */
export default function ShellStateGate({ children }) {
  const { weather, isLoading, error, refreshWeather } = useWeather();
  const { setSearchOpen } = useShell();

  if (isLoading && !weather) {
    return (
      <div className="atmos-section" aria-label="Loading live weather dashboard">
        <div className="atmos-split-grid">
          <SurfaceCard variant="elevated" padding="lg">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <SkeletonBlock width="38%" height="1.25rem" />
              <SkeletonBlock width="62%" height="2.25rem" />
              <SkeletonBlock width="34%" height="4.5rem" />
              <SkeletonBlock width="88%" height="1rem" />
            </div>
          </SurfaceCard>
          <SurfaceCard variant="elevated" padding="lg">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <SkeletonBlock width="45%" height="1.25rem" />
              <SkeletonBlock width="100%" height="7.5rem" />
              <SkeletonBlock width="70%" height="1rem" />
            </div>
          </SurfaceCard>
        </div>

        <div className="atmos-grid-3">
          {[1, 2, 3].map((item) => (
            <SurfaceCard key={item} variant="elevated" padding="lg">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <SkeletonBlock width="40%" height="1rem" />
                <SkeletonBlock width="55%" height="2rem" />
                <SkeletonBlock width="100%" height="3.5rem" />
              </div>
            </SurfaceCard>
          ))}
        </div>

        <SurfaceCard variant="default" padding="lg">
          <SkeletonBlock width="100%" height="14rem" radius="var(--radius-md)" />
        </SurfaceCard>
      </div>
    );
  }

  if (error && !weather) {
    return (
      <ErrorState
        title="Unable to reach Open-Meteo"
        description={error}
        onRetry={refreshWeather}
      />
    );
  }

  if (!weather) {
    return (
      <EmptyState
        title="No weather data loaded"
        description="Search for any city worldwide to load live weather telemetry."
        action={
          <Button
            variant="primary"
            leftIcon={<Search size={15} aria-hidden="true" />}
            onClick={() => setSearchOpen(true)}
          >
            Search Location
          </Button>
        }
      />
    );
  }

  return children;
}
