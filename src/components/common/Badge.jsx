import './Badge.css';

/**
 * Semantic atmospheric pill/status badge.
 * @param {object} props
 * @param {'neutral'|'solar'|'calm'|'caution'|'alert'|'mist'} [props.variant='neutral']
 * @param {boolean} [props.dot=false]
 * @param {import('react').ReactNode} [props.icon]
 */
export default function Badge({
  children,
  variant = 'neutral',
  dot = false,
  icon = null,
  className = '',
}) {
  const classes = ['atmos-badge', `atmos-badge--${variant}`, className]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes}>
      {dot && <span className="atmos-badge__dot" aria-hidden="true" />}
      {icon && <span className="atmos-badge__icon">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
