import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { SkeletonBlock, SurfaceCard } from './components/common';
import AppLayout from './components/layout/AppLayout';
import { ShellProvider } from './context/ShellContext';
import { WeatherProvider } from './context/WeatherContext';
import HomePage from './pages/HomePage';

// Lazy-load secondary routes so the initial homepage payload stays lean
const ForecastPage = lazy(() => import('./pages/ForecastPage'));
const MapsPage = lazy(() => import('./pages/MapsPage'));
const ComparePage = lazy(() => import('./pages/ComparePage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function RouteLoadingFallback() {
  return (
    <SurfaceCard variant="default" padding="lg">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <SkeletonBlock width="40%" height="1.5rem" />
        <SkeletonBlock width="100%" height="14rem" radius="var(--radius-md)" />
      </div>
    </SurfaceCard>
  );
}

/**
 * Root Application Router, Weather Data Layer, & Shell Provider for ATMOS.
 */
export default function App() {
  return (
    <WeatherProvider>
      <ShellProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route element={<AppLayout />}>
                <Route index element={<HomePage />} />
                <Route path="/forecast" element={<ForecastPage />} />
                <Route path="/maps" element={<MapsPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ShellProvider>
    </WeatherProvider>
  );
}
