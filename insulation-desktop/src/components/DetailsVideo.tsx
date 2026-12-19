import { useRef, useState } from 'react';

function clock(seconds: number) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function DetailsVideo({ src, poster, title, onError }: { src: string; poster?: string; title?: string; onError: () => void }) {
  const player = useRef<HTMLVideoElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);

  const toggle = () => {
    const video = player.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => undefined);
    else video.pause();
  };
  const fullScreen = () => {
    const element = frame.current;
    if (!element) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else if (element.requestFullscreen) void element.requestFullscreen().catch(() => undefined);
  };

  return <div ref={frame} className="details-video-player">
    <video ref={player} src={src} poster={poster} aria-label={title ?? 'Видео материала'} data-playing={playing} preload="metadata" playsInline onClick={toggle}
      onLoadedMetadata={event => {
        const value = event.currentTarget.duration;
        setDuration(Number.isFinite(value) ? value : 0);
      }}
      onTimeUpdate={event => setPosition(event.currentTarget.currentTime)}
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onEnded={() => setPlaying(false)} onError={onError} />
    {title && !playing && <span className="installation-caption">3D · {title}</span>}
    <div className="video-controls">
      <div className="video-controls__row">
        <button type="button" aria-label={playing ? 'Пауза' : 'Воспроизвести'} onClick={toggle}><i className={`bi bi-${playing ? 'pause-fill' : 'play-fill'}`} /></button>
        <span className="video-controls__time">{clock(position)} / {clock(duration)}</span>
        <span className="video-controls__spacer" />
        <button type="button" aria-label={muted ? 'Включить звук' : 'Выключить звук'} onClick={() => {
          if (player.current) player.current.muted = !muted;
          setMuted(!muted);
        }}><i className={`bi bi-volume-${muted ? 'mute' : 'up'}-fill`} /></button>
        <button type="button" aria-label="Полноэкранный режим" onClick={fullScreen}><i className="bi bi-fullscreen" /></button>
      </div>
      <input type="range" aria-label="Позиция видео" min="0" max={duration || 1} step="0.05" value={Math.min(position, duration)} disabled={!duration}
        onChange={event => {
          const value = Number(event.target.value);
          if (player.current) player.current.currentTime = value;
          setPosition(value);
        }} />
    </div>
  </div>;
}
