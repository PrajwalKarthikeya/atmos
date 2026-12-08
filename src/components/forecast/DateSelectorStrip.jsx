import { ChevronLeft, ChevronRight, CloudRain } from 'lucide-react';
import { formatTemp, safeMetric } from '../../utils/weatherCodes';
import { Button } from '../common';
import WeatherIcon from '../weather/WeatherIcon';
import './DateSelectorStrip.css';

/**
 * Interactive 14-Day Date Selector Strip with Prev/Next navigation buttons.
 */
export default function DateSelectorStrip({
  days = [],
  selectedDate,
  onSelectDate,
  unit = 'C',
}) {
  if (!days.length) return null;

  const selectedIndex = Math.max(
    0,
    days.findIndex((day) => day.date === selectedDate)
  );

  const handlePrev = () => {
    if (selectedIndex > 0) {
      onSelectDate(days[selectedIndex - 1].date);
    }
  };

  const handleNext = () => {
    if (selectedIndex < days.length - 1) {
      onSelectDate(days[selectedIndex + 1].date);
    }
  };

  return (
    <section className="atmos-date-strip" aria-label="14-day date navigation">
      <div className="atmos-date-strip__bar">
        <div>
          <span className="atmos-eyebrow">14-Day Window</span>
          <h2 className="atmos-date-strip__heading">
            Select a Forecast Date
          </h2>
        </div>

        <div className="atmos-date-strip__nav">
          <Button
            size="sm"
            variant="secondary"
            disabled={selectedIndex <= 0}
            onClick={handlePrev}
            leftIcon={<ChevronLeft size={14} aria-hidden="true" />}
            aria-label="Previous day"
          >
            Prev
          </Button>
          <span className="atmos-date-strip__pos tabular-nums">
            Day {selectedIndex + 1} / {days.length}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={selectedIndex >= days.length - 1}
            onClick={handleNext}
            rightIcon={<ChevronRight size={14} aria-hidden="true" />}
            aria-label="Next day"
          >
            Next
          </Button>
        </div>
      </div>

      <div className="atmos-date-strip__track" role="listbox" aria-label="14-day forecast dates">
        {days.map((day) => {
          const isSelected = day.date === selectedDate;
          return (
            <button
              key={day.date}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={`atmos-date-pill ${isSelected ? 'is-selected' : ''}`}
              onClick={() => onSelectDate(day.date)}
            >
              <span className="atmos-date-pill__top">
                <strong>{day.day}</strong>
                <span>{day.shortDate}</span>
              </span>

              <WeatherIcon
                group={day.weatherGroup}
                isDay
                size={18}
                label={day.summary}
              />

              <span className="atmos-date-pill__temps tabular-nums">
                <strong>{formatTemp(day.highC, unit)}</strong>
                <span>{formatTemp(day.lowC, unit)}</span>
              </span>

              <span className="atmos-date-pill__precip tabular-nums">
                <CloudRain size={11} aria-hidden="true" />
                {safeMetric(day.precipPct, '%')}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
