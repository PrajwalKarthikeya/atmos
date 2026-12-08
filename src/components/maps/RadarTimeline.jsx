import { Pause, Play } from 'lucide-react';
import { Button } from '../common';

/**
 * Playback control bar for past ~2h RainViewer precipitation radar frames.
 */
export default function RadarTimeline({
  frames = [],
  frameIndex = 0,
  onSelectFrame,
  playing = false,
  onTogglePlay,
}) {
  if (!frames.length) return null;

  // Show up to 7 evenly spaced clickable timestamps for clean responsiveness
  const activeFrame = frames[frameIndex] || frames[frames.length - 1];

  return (
    <div className="atmos-map-timeline">
      <div className="atmos-map-timeline__left">
        <Button
          size="sm"
          variant="secondary"
          leftIcon={playing ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          onClick={onTogglePlay}
        >
          {playing ? 'Pause Loop' : 'Animate Radar'}
        </Button>
        <span className="atmos-map-timeline__clock tabular-nums">
          Frame: <strong>{activeFrame?.label}</strong> ({frameIndex + 1}/{frames.length})
        </span>
      </div>

      <div className="atmos-map-timeline__scrub">
        <input
          type="range"
          min={0}
          max={Math.max(0, frames.length - 1)}
          value={frameIndex}
          onChange={(event) => onSelectFrame(Number(event.target.value))}
          aria-label="Radar time frame slider"
          className="atmos-radar-slider"
        />
      </div>

      <a
        href="https://www.rainviewer.com/"
        target="_blank"
        rel="noopener noreferrer"
        className="atmos-map-attribution-link"
      >
        Weather data by RainViewer
      </a>
    </div>
  );
}
