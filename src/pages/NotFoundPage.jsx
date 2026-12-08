import { ArrowLeft, Compass } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button, EmptyState } from '../components/common';

/**
 * Fallback 404 page for unmatched routes.
 */
export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="atmos-section">
      <EmptyState
        icon={<Compass size={26} aria-hidden="true" />}
        title="Route not found (404)"
        description="The ATMOS path you requested does not exist. Use the navigation bar or return to the main overview."
        action={
          <Button
            variant="primary"
            leftIcon={<ArrowLeft size={16} aria-hidden="true" />}
            onClick={() => navigate('/')}
          >
            Back to Overview
          </Button>
        }
      />
    </div>
  );
}
