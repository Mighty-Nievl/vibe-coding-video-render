import React from 'react';
import {Series, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  ACTOR_STAND_Y,
  CENTER_PROP_X,
  GROUND_Y,
  LEFT_ACTOR_X,
  PIP_SLOT,
  RIGHT_ACTOR_X,
  SUBTITLE_HEIGHT,
  SUBTITLE_SAFE_Y,
  WATER_SOURCE,
  WATER_TARGET,
} from '../constants/layout';
import type {UniversalScene} from '../types/scene';
import {FocalProp} from './components/FocalProp';
import {UniversalActor} from './components/UniversalActor';
import {PixelFx} from './PixelFx';
import type {VideoProps} from './props';
import {resolveScenes} from './resolveScenes';
import {themeOf, type Theme} from './themes/registry';
import {H, W} from './theme';

const INK = '#2d2119';
const WATER = '#6fc8f0';

function wrap(text: string, max: number) {
  const words = String(text || '').split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if ((line + ' ' + word).trim().length > max) {
      lines.push(line.trim());
      line = word;
    } else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

const SceneLayer: React.FC<{
  props: VideoProps;
  scene: UniversalScene;
  theme: Theme;
  first: boolean;
  last: boolean;
}> = ({props, scene, theme: baseTheme, first, last}) => {
  const theme: Theme = {
    ...baseTheme,
    ...(scene.setting?.top ? {bgColor: scene.setting.top} : {}),
    ...(scene.setting?.bottom ? {groundColor: scene.setting.bottom} : {}),
  };
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const progress = Math.max(0, Math.min(1, t / Math.max(0.001, durationInFrames / fps)));
  const watering = scene.leftActor?.action === 'working';

  return (
    <div style={{position: 'absolute', inset: 0, background: theme.bgColor}}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <rect x={0} y={0} width={W} height={GROUND_Y - 160} fill={theme.bgColor} />
        <rect
          x={0}
          y={GROUND_Y - 160}
          width={W}
          height={H - GROUND_Y + 160}
          fill={theme.groundColor}
        />

        {scene.badgeText ? (
          <g transform={`translate(${CENTER_PROP_X} 180)`}>
            <rect x={-230} y={-60} width={460} height={120} rx={28} fill={theme.accentColor} />
            <text
              x={0}
              y={18}
              textAnchor="middle"
              fill={theme.bgColor}
              fontSize={58}
              fontWeight={900}
              fontFamily={theme.fontFamily}
            >
              {scene.badgeText}
            </text>
          </g>
        ) : null}

        {watering ? (
          <g>
            <path
              d={`M${WATER_SOURCE.x} ${WATER_SOURCE.y} Q${(WATER_SOURCE.x + WATER_TARGET.x) / 2} ${WATER_SOURCE.y + 110} ${WATER_TARGET.x} ${WATER_TARGET.y}`}
              stroke={WATER}
              strokeWidth={6}
              strokeDasharray="20 14"
              strokeDashoffset={-t * 150}
              fill="none"
              opacity={0.9}
            />
            {Array.from({length: 5}).map((_, i) => {
              const u = ((t * 1.7 + i / 5) % 1);
              const x = WATER_SOURCE.x + (WATER_TARGET.x - WATER_SOURCE.x) * u;
              const y = WATER_SOURCE.y + (WATER_TARGET.y - WATER_SOURCE.y) * u * u;
              return <circle key={i} cx={x} cy={y} r={7} fill={WATER} opacity={0.9 - u * 0.4} />;
            })}
          </g>
        ) : null}

        <rect x={60} y={H - 30} width={W - 120} height={6} fill="#ffffff" opacity={0.25} />
        <rect x={60} y={H - 30} width={(W - 120) * progress} height={6} fill={theme.accentColor} />
      </svg>

      <UniversalActor
        avatar={scene.leftActor?.avatar ?? 'none'}
        character={scene.leftActor?.character}
        action={scene.leftActor?.action ?? 'idle'}
        speech={scene.leftActor?.speech}
        x={LEFT_ACTOR_X}
        y={ACTOR_STAND_Y}
        flipX={false}
        theme={theme}
      />
      <UniversalActor
        avatar={scene.rightActor?.avatar ?? 'none'}
        character={scene.rightActor?.character}
        action={scene.rightActor?.action ?? 'idle'}
        speech={scene.rightActor?.speech}
        x={RIGHT_ACTOR_X}
        y={ACTOR_STAND_Y}
        flipX
        theme={theme}
      />
      <FocalProp centerProp={scene.centerProp} x={CENTER_PROP_X} y={GROUND_Y} />

      {/* Subtitle di slot aman, tanpa cross-fade antar scene. */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: SUBTITLE_SAFE_Y,
          width: W,
          height: SUBTITLE_HEIGHT,
          background: theme.subtitleBg,
          color: theme.subtitleTextColor,
          fontFamily: theme.fontFamily,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 60px',
          boxSizing: 'border-box',
        }}
      >
        {wrap(scene.captionText || scene.narration, 30).map((line, i) => (
          <div key={i} style={{fontSize: 54, fontWeight: 800, lineHeight: 1.2}}>
            {line}
          </div>
        ))}
      </div>

      {/* PiP hanya untuk referensi eksplisit. */}
      {scene.referenceMediaUrl ? (
        <div
          style={{
            position: 'absolute',
            left: PIP_SLOT.x,
            top: PIP_SLOT.y,
            width: PIP_SLOT.width,
            height: PIP_SLOT.height,
            overflow: 'hidden',
            borderRadius: 16,
            border: `5px solid ${theme.accentColor}`,
            background: '#1b1b1b',
            zIndex: 15,
          }}
        >
          <video
            src={scene.referenceMediaUrl}
            muted
            style={{width: '100%', height: '100%', objectFit: 'cover'}}
          />
        </div>
      ) : null}

      {theme.usePixelFx && first ? (
        <PixelFx name="cartoon-pow" time={t - 0.5} x={620} y={250} scale={2.1} />
      ) : null}
      {theme.usePixelFx && last ? (
        <PixelFx name="crt-off" time={t - Math.max(0, durationInFrames / fps - 1)} x={0} y={660} scale={3.4} />
      ) : null}
    </div>
  );
};

export const CartoonStory: React.FC<VideoProps> = (props) => {
  const theme = themeOf(props.style);
  const scenes = resolveScenes(props);

  return (
    <div style={{position: 'absolute', inset: 0, background: theme.bgColor}}>
      <Series>
        {scenes.map((scene, i) => (
          <Series.Sequence
            key={scene.id || `scene-${i}`}
            durationInFrames={Math.max(1, scene.durationInFrames)}
          >
            <SceneLayer
              props={props}
              scene={scene}
              theme={theme}
              first={i === 0}
              last={i === scenes.length - 1}
            />
          </Series.Sequence>
        ))}
      </Series>
    </div>
  );
};
