import { LoaderCircle } from 'lucide-react';
import './Button.css';

/**
 * Reusable interactive Button primitive.
 * @param {object} props
 * @param {'primary'|'secondary'|'ghost'|'alert'} [props.variant='secondary']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {boolean} [props.loading=false]
 * @param {boolean} [props.fullWidth=false]
 * @param {import('react').ReactNode} [props.leftIcon]
 * @param {import('react').ReactNode} [props.rightIcon]
 */
export default function Button({
  children,
  variant = 'secondary',
  size = 'md',
  type = 'button',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon = null,
  rightIcon = null,
  className = '',
  ...props
}) {
  const isDisabled = disabled || loading;

  const classes = [
    'atmos-btn',
    `atmos-btn--${variant}`,
    `atmos-btn--${size}`,
    fullWidth ? 'atmos-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <LoaderCircle className="atmos-btn__spinner" size={16} aria-hidden="true" />
      ) : (
        leftIcon && <span className="atmos-btn__icon">{leftIcon}</span>
      )}
      {children && <span>{children}</span>}
      {!loading && rightIcon && <span className="atmos-btn__icon">{rightIcon}</span>}
    </button>
  );
}
