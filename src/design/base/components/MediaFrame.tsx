import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button, ConfigProvider, Slider, Tooltip } from 'antd';
import { CaretRightFilled, FullscreenExitOutlined, FullscreenOutlined, PauseOutlined } from '@ant-design/icons';

// A stage for media (references/ux-layout.md UX42): a video tile, a call, a recording, a slide or a document page.
// It keeps the real ratio of what it shows, never runs taller than the room it is given, names who or what is on it
// (a label chip, bottom left: "Guest - Leo Smith", "Host - you"), and carries its controls on top of itself: a bar at
// the bottom centre that shows on hover and focus and stays on a touch screen. `fullscreen` adds the full screen
// button. A stage is always the dark plate, in light mode too.
// In full screen the browser shows this element and nothing else, so `inset` brings the people of a call along as
// small tiles in the corner, and the menus and tooltips of the controls open inside the stage (DesignProvider does the
// same for the page's dialogs, side panels and messages).
//
//   <MediaFrame label="Guest - Leo Smith" ratio="4 / 3" controls={<><Button shape="circle" icon={<AudioOutlined />} aria-label="Mute" /> ...</>}>
//     <PersonAvatar name="Leo Smith" size={72} />
//   </MediaFrame>
//
// MediaPlayer is a stage with a working player bar (play, a timeline, the time, full screen) for a recording.

type MediaFrameProps = {
  children?: ReactNode;
  /** CSS aspect ratio of the media (default "16 / 9"; a webcam tile is "4 / 3", a document page "210 / 297"). */
  ratio?: string;
  /** Who or what is shown: a chip at the bottom left. */
  label?: ReactNode;
  /** A second chip at the top left: a state ("Recording", "Muted"). */
  badge?: ReactNode;
  /** The controls on the stage: round icon buttons with tooltips, 5 at most; the rest go in one "More" menu. */
  controls?: ReactNode;
  /** When the controls show: on hover and focus (default; always on a touch screen), or always. */
  controlsShow?: 'hover' | 'always';
  /** Adds the full screen button (top right). */
  fullscreen?: boolean;
  /** Shown only in full screen, as small tiles at the bottom right: the people of the call (one MediaFrame each). */
  inset?: ReactNode;
  /** `light` for a document or a slide (a paper plate); `dark` (default) for video. */
  tone?: 'dark' | 'light';
  /** The stage's name for screen readers. */
  title?: string;
  className?: string;
};

export default function MediaFrame({ children, ratio = '16 / 9', label, badge, controls, controlsShow = 'hover', fullscreen, inset, tone = 'dark', title, className }: MediaFrameProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === ref.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);
  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void ref.current?.requestFullscreen?.();
  };
  return (
    <div
      ref={ref}
      className={['media-frame', `is-${tone}`, controlsShow === 'always' ? 'shows-controls' : '', full ? 'is-full' : '', className].filter(Boolean).join(' ')}
      style={{ aspectRatio: ratio, ['--media-ratio' as string]: ratio }}
      role="group"
      aria-label={title ?? (typeof label === 'string' ? label : undefined)}
    >
      <ConfigProvider getPopupContainer={full ? () => ref.current ?? document.body : undefined}>
        <div className="media-frame-stage">{children}</div>
        {badge ? <span className="media-frame-badge">{badge}</span> : null}
        {label ? <span className="media-frame-label">{label}</span> : null}
        {full && inset ? <div className="media-frame-inset">{inset}</div> : null}
        {fullscreen ? (
          <Tooltip title={full ? 'Exit full screen' : 'Full screen'}>
            <Button className="media-frame-full" shape="circle" icon={full ? <FullscreenExitOutlined /> : <FullscreenOutlined />} aria-label={full ? 'Exit full screen' : 'Full screen'} onClick={toggleFull} />
          </Tooltip>
        ) : null}
        {controls ? <div className="media-frame-controls">{controls}</div> : null}
      </ConfigProvider>
    </div>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

type MediaPlayerProps = Omit<MediaFrameProps, 'controls' | 'controlsShow' | 'fullscreen'> & {
  /** Length in seconds. */
  duration: number;
  /** Extra round buttons at the right end of the player bar (download, lock). */
  actions?: ReactNode;
};

/** A recording in a realistic player (UX42): play and pause, a timeline to scrub, the time, full screen. The demo
 *  has no file to play, so the timeline runs by itself; put a still, the participants' tiles or a poster inside. */
export function MediaPlayer({ duration, actions, children, ...frame }: MediaPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setAt((s) => (s + 1 >= duration ? duration : s + 1)), 1000);
    return () => window.clearInterval(t);
  }, [playing, duration]);
  useEffect(() => {
    if (at >= duration) setPlaying(false);
  }, [at, duration]);
  const toggle = () => {
    if (at >= duration) setAt(0);
    setPlaying((p) => !p);
  };
  return (
    <MediaFrame
      {...frame}
      fullscreen
      controlsShow="always"
      className={['media-player', frame.className].filter(Boolean).join(' ')}
      controls={
        <>
          <Button shape="circle" icon={playing ? <PauseOutlined /> : <CaretRightFilled />} aria-label={playing ? 'Pause' : 'Play'} onClick={toggle} />
          <span className="media-player-time">{clock(at)}</span>
          <Slider className="media-player-seek" min={0} max={duration} value={at} onChange={(v) => setAt(v)} tooltip={{ formatter: (v) => clock(v ?? 0) }} aria-label="Position" />
          <span className="media-player-time">{clock(duration)}</span>
          {actions}
        </>
      }
    >
      {children ?? (
        <Button className="media-player-big" shape="circle" size="large" icon={playing ? <PauseOutlined /> : <CaretRightFilled />} aria-label={playing ? 'Pause' : 'Play'} onClick={toggle} />
      )}
    </MediaFrame>
  );
}
