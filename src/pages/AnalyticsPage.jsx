import { useMemo, useState } from 'react';
import { Box, Globe } from 'lucide-react';
import { motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ShellStateGate from '../components/ShellStateGate';
import { Badge, Button, EmptyState, SurfaceCard } from '../components/common';
import GlobeView from '../components/three/GlobeView';
import { useShell } from '../context/ShellContext';
import { useWeather } from '../context/WeatherContext';
import { DEFAULT_LOCATIONS } from '../services';

/**
 * Environmental Analytics & Opt-In 3D Atmospheric Globe Page (/analytics).
 */
export default function AnalyticsPage() {
  const { unit } = useShell();
  const { activeLocation, recentLocations, weather } = useWeather();
  const [showGlobe, setShowGlobe] = useState(false);

  const hourly = weather?.hourly || [];

  const stationPool = useMemo(() => {
    const map = new Map();
    [activeLocation, ...recentLocations, ...DEFAULT_LOCATIONS].forEach((loc) => {
      if (loc && !map.has(loc.id)) map.set(loc.id, loc);
    });
    return Array.from(map.values());
  }, [activeLocation, recentLocations]);

  return (
    <ShellStateGate>
      <motion.div
        className="atmos-section"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      >
        <div className="atmos-section-header">
          <div>
            <span className="atmos-eyebrow">Environmental Intelligence</span>
            <h1>Analytics &amp; Optional 3D Stage</h1>
          </div>
          <Badge variant="calm" dot>
            Live Precip &middot; Lazy 3D Ready
          </Badge>
        </div>

        <div className="atmos-split-grid">
          <SurfaceCard variant="default" padding="lg">
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <span className="atmos-eyebrow">24-Hour Precipitation Probability</span>
              <h2 style={{ fontSize: 'var(--text-xl)' }}>
                {activeLocation.name} Moisture Distribution
              </h2>
            </div>

            <div style={{ width: '100%', height: 220, minWidth: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourly} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="time"
                    stroke="var(--text-muted)"
                    interval={2}
                    tick={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="var(--text-muted)"
                    tick={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-primary)',
                      border: '1px solid var(--border-strong)',
                      borderRadius: 'var(--radius-md)',
                      fontSize: 'var(--text-xs)',
                    }}
                  />
                  <Bar dataKey="precipPct" fill="var(--status-calm)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SurfaceCard>

          {!showGlobe ? (
            <EmptyState
              icon={<Box size={22} aria-hidden="true" />}
              title="Optional 3D Atmospheric Globe"
              description="Loaded on demand via Three.js and React Three Fiber so the main dashboard stays fast. Launch the interactive globe to inspect rotating cloud cover and global station pins."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Globe size={15} aria-hidden="true" />}
                  onClick={() => setShowGlobe(true)}
                >
                  Launch 3D Globe
                </Button>
              }
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <GlobeView
                activeLocation={activeLocation}
                weather={weather}
                stations={stationPool}
                unit={unit}
              />
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowGlobe(false)}
              >
                Hide 3D Globe
              </Button>
            </div>
          )}
        </div>
      </motion.div>
    </ShellStateGate>
  );
}
