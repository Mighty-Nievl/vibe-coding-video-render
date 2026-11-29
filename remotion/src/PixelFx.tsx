import React from 'react';
import {staticFile} from 'remotion';
import {FX, FxName} from './fx-manifest';

type Props = {
  name: FxName;
  /** Detik sejak efek mulai. Negatif = belum tampil. */
  time: number;
  x: number;
  y: number;
  scale?: number;
  opacity?: number;
  loop?: boolean;
};

/** Memilih frame sprite sheet murni dari waktu — cocok untuk render deterministik Remotion. */
export const PixelFx: React.FC<Props> = ({
  name,
  time,
  x,
  y,
  scale = 1,
  opacity = 1,
  loop = false,
}) => {
  const fx = FX[name];
  const total = fx.frames.reduce((sum, frame) => sum + frame.duration, 0);
  const ms = time * 1000;

  if (!loop && (ms < 0 || ms >= total)) return null;

  const cursor = loop ? ((ms % total) + total) % total : Math.max(0, ms);
  let acc = 0;
  let index = 0;
  for (let i = 0; i < fx.frames.length; i++) {
    acc += fx.frames[i].duration;
    if (cursor < acc) { index = i; break; }
    index = i;
  }
  const frame = fx.frames[index];

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: fx.frameW * scale,
        height: fx.frameH * scale,
        opacity,
        backgroundImage: `url("${staticFile(fx.sheet)}")`,
        backgroundSize: `${fx.sheetW * scale}px ${fx.sheetH * scale}px`,
        backgroundPosition: `-${frame.x * scale}px -${frame.y * scale}px`,
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
      }}
    />
  );
};
