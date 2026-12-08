import './SurfaceCard.css';

/**
 * Flexible container surface for ATMOS modules and storytelling panels.
 * @param {object} props
 * @param {'default'|'elevated'|'interactive'|'accent'|'alert'} [props.variant='default']
 * @param {'none'|'sm'|'md'|'lg'} [props.padding='md']
 * @param {string} [props.as='section']
 */
export default function SurfaceCard({
  children,
  variant = 'default',
  padding = 'md',
  as: Component = 'section',
  className = '',
  ...props
}) {
  const classes = [
    'atmos-surface',
    `atmos-surface--${variant}`,
    `atmos-surface--pad-${padding}`,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Component className={classes} {...props}>
      {children}
    </Component>
  );
}
