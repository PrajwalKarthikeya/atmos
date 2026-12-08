import { ArrowLeft, Clock } from 'lucide-react';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router';
import { Badge, Button, EmptyState, SurfaceCard } from '../components/common';

/**
 * Reusable Phase 1 route shell for upcoming ATMOS modules.
 * Keeps route navigation functional and testable without prematurely building Phase 2+ logic.
 */
export default function PlaceholderRoute({
  eyebrow,
  title,
  description,
  plannedScope = [],
}) {
  const navigate = useNavigate();

  return (
    <motion.div
      className="atmos-section"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      <div className="atmos-section-header">
        <div>
          <span className="atmos-eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
        </div>
        <Badge variant="solar" icon={<Clock size={12} aria-hidden="true" />}>
          Route Ready &middot; Upcoming Phase
        </Badge>
      </div>

      <div className="atmos-split-grid">
        <EmptyState
          title={`${title} workspace initialized`}
          description={description}
          action={
            <Button
              variant="secondary"
              leftIcon={<ArrowLeft size={15} aria-hidden="true" />}
              onClick={() => navigate('/')}
            >
              Return to Overview
            </Button>
          }
        />

        <SurfaceCard variant="elevated" padding="md">
          <h2 style={{ fontSize: 'var(--text-lg)', marginBottom: 'var(--space-3)' }}>
            Planned Capabilities
          </h2>
          <ul
            style={{
              margin: 0,
              paddingLeft: '1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-2)',
              color: 'var(--text-secondary)',
              fontSize: 'var(--text-sm)',
            }}
          >
            {plannedScope.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </SurfaceCard>
      </div>
    </motion.div>
  );
}
