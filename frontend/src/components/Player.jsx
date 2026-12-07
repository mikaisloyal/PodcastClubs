import { useRef } from 'react';
import back15 from '../assets/back15.svg';
import forward15 from '../assets/forward15.svg';
import pauseIcon from '../assets/pause.svg';
import playIcon from '../assets/play.svg';
import playhead from '../assets/playhead.png';
import { formatTime } from '../utils/format';

/**
 * Timeline + controls. The <audio> element lives in the page (it also drives the comments);
 * this component only draws the state and calls back.
 * markers: comment timestamps in seconds, drawn as pink ticks (#ea8595).
 */
export default function Player({ current, duration, playing, markers = [], onToggle, onSeek, disabled }) {
  const trackRef = useRef(null);
  const pct = duration ? Math.min(100, (current / duration) * 100) : 0;

  function seekFromPointer(e) {
    const rect = trackRef.current.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(ratio * duration);
  }

  function onPointerDown(e) {
    if (!duration || disabled) return;
    trackRef.current.setPointerCapture(e.pointerId);
    seekFromPointer(e);
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowRight') { e.preventDefault(); onSeek(current + 5); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); onSeek(current - 5); }
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onToggle(); }
  }

  return (
    <div className="player">
      <div
        ref={trackRef}
        className="timeline"
        role="slider"
        tabIndex={0}
        aria-label="Playback position"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration) || 0}
        aria-valuenow={Math.round(current)}
        aria-valuetext={`${formatTime(current)} of ${formatTime(duration)}`}
        onPointerDown={onPointerDown}
        onPointerMove={(e) => e.buttons === 1 && trackRef.current.hasPointerCapture(e.pointerId) && seekFromPointer(e)}
        onKeyDown={onKeyDown}
      >
        <div className="timeline-fill" style={{ width: `${pct}%` }} />
        {duration > 0 && [...new Set(markers.map(Math.floor))].map((t) => (
          <span key={t} className="timeline-marker" style={{ left: `${(t / duration) * 100}%` }} />
        ))}
        <img className="timeline-head" src={playhead} alt="" style={{ left: `${pct}%` }} draggable={false} />
      </div>
      <div className="timeline-times">
        <b>{formatTime(current)}</b>
        <b>{formatTime(duration)}</b>
      </div>
      <div className="controls">
        <button className="skip" onClick={() => onSeek(current - 15)} disabled={disabled} aria-label="Back 15 seconds">
          <img src={back15} alt="" /><span>15s</span>
        </button>
        <button className="play" onClick={onToggle} disabled={disabled} aria-label={playing ? 'Pause' : 'Play'}>
          <img src={playing ? pauseIcon : playIcon} alt="" />
        </button>
        <button className="skip" onClick={() => onSeek(current + 15)} disabled={disabled} aria-label="Forward 15 seconds">
          <img src={forward15} alt="" /><span>15s</span>
        </button>
      </div>
    </div>
  );
}
