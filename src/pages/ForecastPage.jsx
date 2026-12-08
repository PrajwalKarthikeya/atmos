import { useEffect } from 'react';
import { MapPin, Search, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { useSearchParams } from 'react-router';
import ShellStateGate from '../components/ShellStateGate';
import { Badge, Button } from '../components/common';
import { OutlookBriefing } from '../components/dashboard';
import {
  DateSelectorStrip,
  DayDetailPanel,
  ForecastCharts,
  HourlyTimeline,
} from '../components/forecast';
import { useShell } from '../context/ShellContext';
import { useWeather } from '../context/WeatherContext';

/**
 * Complete Hourly & 14-Day Forecast Intelligence Page (/forecast).
 * Supports location-specific ?city=<id> switching and ?date=YYYY-MM-DD selection.
 */
export default function ForecastPage() {
  const { unit, setSearchOpen } = useShell();
  const {
    activeLocation,
    savedLocations,
    favoriteIds,
    stationPool,
    selectLocation,
    weather,
    isRefreshing,
  } = useWeather();
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedCityId = searchParams.get('city');
  useEffect(() => {
    if (!requestedCityId || requestedCityId === activeLocation.id) return;
    const match = stationPool.find((loc) => loc.id === requestedCityId);
    if (match) {
      selectLocation(match);
    }
  }, [requestedCityId, activeLocation.id, stationPool, selectLocation]);

  const daily = weather?.daily || [];
  const requestedDate = searchParams.get('date');
  const selectedDay =
    daily.find((d) => d.date === requestedDate) || daily[0] || null;
  const selectedDate = selectedDay?.date || '';

  const selectedHours =
    (selectedDate && weather?.hourlyByDate?.[selectedDate]) ||
    weather?.hourly ||
    [];

  const handleSelectDate = (dateStr) => {
    const next = new URLSearchParams(searchParams);
    next.set('date', dateStr);
    setSearchParams(next, { replace: true });
  };

  const handleSwitchCity = (loc) => {
    selectLocation(loc);
    const next = new URLSearchParams(searchParams);
    next.set('city', loc.id);
    next.delete('date');
    setSearchParams(next, { replace: true });
  };

  const quickStations = [
    activeLocation,
    ...savedLocations.filter((loc) => loc.id !== activeLocation.id),
  ];

  return (
    <ShellStateGate>
      <motion.div
        className="atmos-section"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      >
        <div className="atmos-section-header">
          <div>
            <span className="atmos-eyebrow">Forecast Intelligence</span>
            <h1>
              {activeLocation.name} &mdash; Hourly &amp; 14-Day Outlook
            </h1>
          </div>
          <Badge variant={isRefreshing ? 'solar' : 'calm'} dot>
            {isRefreshing ? 'Switching Location...' : 'Live · Open-Meteo 14-Day'}
          </Badge>
        </div>

        {/* Location-Specific Quick Switcher */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 'var(--space-2)',
          }}
          aria-label="Forecast location switcher"
        >
          {quickStations.map((loc) => {
            const isCurrent = loc.id === activeLocation.id;
            const isFav = favoriteIds.includes(loc.id);
            return (
              <Button
                key={loc.id}
                size="sm"
                variant={isCurrent ? 'primary' : 'secondary'}
                leftIcon={
                  isFav ? (
                    <Star size={13} fill="currentColor" aria-hidden="true" />
                  ) : (
                    <MapPin size={13} aria-hidden="true" />
                  )
                }
                onClick={() => handleSwitchCity(loc)}
              >
                {loc.name}
              </Button>
            );
          })}
          <Button
            size="sm"
            variant="ghost"
            leftIcon={<Search size={13} aria-hidden="true" />}
            onClick={() => setSearchOpen(true)}
          >
            Other City
          </Button>
        </div>

        <DateSelectorStrip
          days={daily}
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          unit={unit}
        />

        <DayDetailPanel day={selectedDay} unit={unit} />

        <HourlyTimeline
          hours={selectedHours}
          unit={unit}
          dateLabel={selectedDay ? `${selectedDay.day} (${selectedDay.shortDate})` : ''}
        />

        <ForecastCharts
          hours={selectedHours}
          days={daily}
          unit={unit}
          dateLabel={selectedDay ? `${selectedDay.day} (${selectedDay.shortDate})` : ''}
        />

        <OutlookBriefing
          limit={14}
          showFullLink={false}
          onInspectDate={handleSelectDate}
        />
      </motion.div>
    </ShellStateGate>
  );
}
