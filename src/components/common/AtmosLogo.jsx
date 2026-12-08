import './AtmosLogo.css';

/**
 * Custom ATMOS geometric horizon-dial mark and wordmark.
 * @param {object} props
 * @param {'full'|'mark'} [props.variant='full']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 * @param {boolean} [props.showSubtitle=false]
 */
export default function AtmosLogo({
  variant = 'full',
  size = 'md',
  showSubtitle = false,
}) {
  return (
    <span className={`atmos-logo atmos-logo--${size}`}>
      <svg
        className="atmos-logo__mark"
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="20"
          cy="21"
          r="13.5"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <path
          d="M8.5 23.5C12.2 15.5 16.2 12.5 20 12.5C23.8 12.5 27.8 15.5 31.5 23.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="27.2" cy="11.8" r="3" fill="var(--accent-primary)" />
        <line
          x1="6"
          y1="27.5"
          x2="34"
          y2="27.5"
          stroke="var(--accent-primary)"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      {variant === 'full' && (
        <span className="atmos-logo__text">
          <span className="atmos-logo__wordmark">ATMOS</span>
          {showSubtitle && (
            <span className="atmos-logo__subtitle">Weather Intelligence</span>
          )}
        </span>
      )}
    </span>
  );
}
