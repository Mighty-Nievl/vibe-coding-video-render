import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {SUBTITLE_SAFE_Y, SUBTITLE_HEIGHT} from '../constants/layout';
import {C, W} from './theme';

/** Ubah offset frame yang ditulis pada 30 fps ke fps komposisi saat ini. */
export const at = (fps: number, framesAt30: number) =>
  Math.round((framesAt30 / 30) * fps);

export const pop = (f: number, fps: number, delay = 0) =>
  spring({
    frame: Math.max(0, f - delay),
    fps,
    config: {damping: 14, mass: 0.7, stiffness: 120},
  });

export const ease = (f: number, a: number, b: number) =>
  interpolate(f, [a, b], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

export const Bg: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background: C.bg,
      backgroundImage:
        'linear-gradient(' +
        C.line +
        '22 2px, transparent 2px), linear-gradient(90deg, ' +
        C.line +
        '22 2px, transparent 2px)',
      backgroundSize: '120px 120px',
    }}
  />
);

export const Pill: React.FC<{text: string; y: number; p: number}> = ({
  text,
  y,
  p,
}) => (
  <div
    style={{
      position: 'absolute',
      top: y,
      left: W / 2,
      translate: '-50% ' + (1 - p) * -18 + 'px',
      opacity: p,
      padding: '14px 36px',
      border: '4px solid ' + C.neon,
      borderRadius: 60,
      color: C.neon,
      fontFamily: 'Inter',
      fontWeight: 800,
      fontSize: 30,
      letterSpacing: 2,
      boxShadow: '0 0 30px ' + C.neon + '44',
      whiteSpace: 'nowrap',
    }}
  >
    {text}
  </div>
);

export const Title: React.FC<{
  lines: string[];
  y: number;
  size: number;
  p: number;
}> = ({lines, y, size, p}) => (
  <div
    style={{
      position: 'absolute',
      top: y,
      left: 0,
      width: W,
      textAlign: 'center',
      opacity: p,
      scale: 0.84 + p * 0.16,
    }}
  >
    {lines.map((line, i) => (
      <div
        key={i}
        style={{
          fontFamily: 'Inter',
          fontWeight: 900,
          fontSize: size,
          lineHeight: 1.12,
          color: C.ink,
          textShadow: '0 6px 30px #0008',
        }}
      >
        {line}
      </div>
    ))}
  </div>
);

export const Underline: React.FC<{y: number; p: number}> = ({y, p}) => (
  <svg
    style={{position: 'absolute', top: y, left: 140, opacity: p}}
    width={800}
    height={30}
    viewBox="0 0 800 30"
  >
    <path
      d="M4 18 Q 400 4 796 14"
      stroke={C.neon}
      strokeWidth={9}
      strokeLinecap="round"
      fill="none"
      pathLength={1}
      strokeDasharray={1}
      strokeDashoffset={1 - p}
    />
  </svg>
);

export const Arrow: React.FC<{y: number; p: number; label?: string}> = ({
  y,
  p,
  label,
}) => (
  <div
    style={{
      position: 'absolute',
      top: y,
      left: W / 2,
      translate: '-50% 0',
      opacity: p,
      textAlign: 'center',
    }}
  >
    {label ? (
      <div
        style={{
          color: C.neon,
          fontFamily: 'JBM',
          fontSize: 24,
          marginBottom: 8,
        }}
      >
        {label}
      </div>
    ) : null}
    <svg width="20" height="80" viewBox="0 0 20 80">
      <path
        d="M10 0 L10 62 M2 54 L10 66 L18 54"
        stroke={C.neon}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  </div>
);

export const Card: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  p: number;
  accent?: string;
  shiftX?: number;
  children?: React.ReactNode;
}> = ({x, y, w, h, p, accent = C.neon, shiftX = 0, children}) => (
  <div
    style={{
      position: 'absolute',
      left: x + shiftX,
      top: y,
      width: w,
      height: h,
      opacity: p,
      translate: '0 ' + (1 - p) * 36 + 'px',
      background: C.card,
      border: '3px solid ' + accent,
      borderRadius: 28,
      boxShadow: p > 0.9 ? '0 0 40px ' + accent + '22' : 'none',
      padding: 34,
      overflow: 'hidden',
      boxSizing: 'border-box',
    }}
  >
    {children}
  </div>
);

export const Tag: React.FC<{
  x: number;
  y: number;
  text: string;
  color?: string;
}> = ({x, y, text, color = C.muted}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      fontFamily: 'JBM',
      fontSize: 24,
      color,
      letterSpacing: 1,
    }}
  >
    {text}
  </div>
);

export const Caption: React.FC<{text: string; dur: number}> = ({
  text,
  dur,
}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const appear = ease(f, 0, fps * 0.45);
  const disappear = 1 - ease(f, dur - fps * 0.4, dur);
  const p = Math.min(appear, disappear);

  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const word of words) {
    if ((cur + ' ' + word).trim().length > 46) {
      lines.push(cur.trim());
      cur = word;
    } else {
      cur = (cur + ' ' + word).trim();
    }
  }
  if (cur) lines.push(cur);
  const shown = lines.slice(0, 3);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: SUBTITLE_SAFE_Y,
        width: W,
        height: SUBTITLE_HEIGHT,
        background: 'rgba(10,23,19,.92)',
        borderTop: '2px solid ' + C.line,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '0 60px',
        opacity: p,
        boxSizing: 'border-box',
      }}
    >
      {shown.map((line, i) => (
        <div
          key={i}
          style={{
            fontFamily: 'Inter',
            fontWeight: 700,
            fontSize: 31,
            lineHeight: 1.32,
            color: C.ink,
          }}
        >
          {line}
        </div>
      ))}
    </div>
  );
};

export const Progress: React.FC = () => {
  const f = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const p = Math.max(0, Math.min(1, f / durationInFrames));
  return (
    <div
      style={{
        position: 'absolute',
        left: 60,
        top: 1900,
        width: W - 120,
        height: 4,
        background: C.line,
      }}
    >
      <div style={{width: p * 100 + '%', height: 4, background: C.neon}} />
    </div>
  );
};
