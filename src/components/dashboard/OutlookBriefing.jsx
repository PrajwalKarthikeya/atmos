import { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, CloudRain } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router';
import { useShell } from '../../context/ShellContext';
import { useWeather } from '../../context/WeatherContext';
import { formatTemp, safeMetric } from '../../utils/weatherCodes';
import { Button, EmptyState, SurfaceCard } from '../common';
import './OutlookBriefing.css';

/**
 * Interactive expandable multi-day outlook backed by Open-Meteo daily forecasts.
 * @param {object} props
 * @param {number} [props.limit=5] - Number of days to show (5 on Overview, 14 on /forecast)
 * @param {boolean} [props.showFullLink=true] - Show link button to /forecast
 * @param {function} [props.onInspectDate] - Optional handler when inspecting a day
 */
export default function OutlookBriefing({
  limit = 5,
  showFullLink = true,
  onInspectDate = null,
}) {
  const { unit } = useShell();
  const { weather } = useWeather();
  const navigate = useNavigate();

  const daily = (weather?.daily || []).slice(0, limit);
  const [expandedDate, setExpandedDate] = useState(daily[0]?.date || '');

  useEffect(() => {
    if (daily.length > 0 && !daily.some((item) => item.date === expandedDate)) {
      setExpandedDate(daily[0].date);
    }
  }, [daily, expandedDate]);

  if (daily.length === 0) {
    return (
      <EmptyState
        title="Daily outlook unavailable"
        description="No daily forecast rows were returned for this location."
      />
    );
  }

  return (
    <SurfaceCard variant="default" padding="lg" className="atmos-outlook">
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 'var(--space-3)',
        }}
      >
        <div>
          <span className="atmos-eyebrow">Extended Outlook</span>
          <h2 className="atmos-outlook__title">{daily.length}-Day Forecast Sequence</h2>
        </div>

        {showFullLink && (
          <Button
            size="sm"
            variant="secondary"
            rightIcon={<ArrowRight size={14} aria-hidden="true" />}
            onClick={() => navigate('/forecast')}
          >
            Full 14-Day Forecast
          </Button>
        )}
      </div>

      <ul className="atmos-outlook__list">
        {daily.map((row) => {
          const isOpen = expandedDate === row.date;
          return (
            <li key={row.date} className="atmos-outlook__item">
              <button
                type="button"
                className="atmos-outlook__trigger"
                aria-expanded={isOpen}
                onClick={() => setExpandedDate(isOpen ? '' : row.date)}
              >
                <span className="atmos-outlook__day">{row.day}</span>
                <span className="atmos-outlook__summary">{row.summary}</span>
                <span className="atmos-outlook__precip tabular-nums">
                  <CloudRain size={13} aria-hidden="true" />{' '}
                  {safeMetric(row.precipPct, '%')}
                </span>
                <span className="atmos-outlook__temps tabular-nums">
                  <strong>{formatTemp(row.highC, unit)}</strong>
                  <span>{formatTemp(row.lowC, unit)}</span>
                </span>
                <ChevronDown
                  size={15}
                  className={`atmos-outlook__chevron ${isOpen ? 'is-open' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    className="atmos-outlook__detail-wrap"
                  >
                    <div
                      className="atmos-outlook__detail"
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 'var(--space-3)',
                      }}
                    >
                      <span>
                        {row.shortDate || row.date} &middot; {row.detail}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          onInspectDate
                            ? onInspectDate(row.date)
                            : navigate(`/forecast?date=${row.date}`)
                        }
                      >
                        Inspect Hourly
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ul>
    </SurfaceCard>
  );
}
