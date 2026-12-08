import { AlertTriangle, Compass, RefreshCw } from 'lucide-react';
import Button from './Button';
import SurfaceCard from './SurfaceCard';
import './StateFeedback.css';

/**
 * Reusable shimmer placeholder for loading states.
 */
export function SkeletonBlock({ width = '100%', height = '1rem', radius = 'var(--radius-sm)' }) {
  return (
    <span
      className="atmos-skeleton"
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

/**
 * Reusable empty state block when a view has no data yet.
 */
export function EmptyState({
  icon = <Compass size={24} aria-hidden="true" />,
  title = 'Nothing to display yet',
  description = '',
  action = null,
}) {
  return (
    <SurfaceCard variant="default" padding="lg" className="atmos-state-card">
      <div className="atmos-state-card__icon">{icon}</div>
      <h3 className="atmos-state-card__title">{title}</h3>
      {description && <p className="atmos-state-card__desc">{description}</p>}
      {action && <div className="atmos-state-card__action">{action}</div>}
    </SurfaceCard>
  );
}

/**
 * Reusable graceful error state with optional retry trigger.
 */
export function ErrorState({
  title = 'Unable to load atmospheric data',
  description = 'Please check your connection and try again.',
  onRetry = null,
}) {
  return (
    <SurfaceCard variant="alert" padding="lg" className="atmos-state-card">
      <div className="atmos-state-card__icon atmos-state-card__icon--alert">
        <AlertTriangle size={24} aria-hidden="true" />
      </div>
      <h3 className="atmos-state-card__title">{title}</h3>
      <p className="atmos-state-card__desc">{description}</p>
      {onRetry && (
        <div className="atmos-state-card__action">
          <Button
            variant="alert"
            size="sm"
            leftIcon={<RefreshCw size={14} aria-hidden="true" />}
            onClick={onRetry}
          >
            Try Again
          </Button>
        </div>
      )}
    </SurfaceCard>
  );
}
