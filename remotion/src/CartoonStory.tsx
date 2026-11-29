import React from 'react';
import {Series, useCurrentFrame, useVideoConfig} from 'remotion';
import {
  ACTOR_STAND_Y,
  CENTER_PROP_X,
  CENTER_PROP_Y,
  GROUND_Y,
  LEFT_ACTOR_SHOULDER,
  LEFT_ACTOR_X,
  PIP_SLOT,
  RIGHT_ACTOR_SHOULDER,
  RIGHT_ACTOR_X,
  SPEECH_BUBBLE_Y,
  SUBTITLE_HEIGHT,
  SUBTITLE_SAFE_Y,
  WATER_SOURCE,
  WATER_TARGET,
} from '../constants/layout';
import type {CenterPropState, LeftActorAction, SceneSpec, RightActor} from '../types/scene';
import {resolveScenes} from './resolveScenes';
import {H, W} from './theme';
import type {VideoProps} from './props';

const INK = '#2d2119';
const SKY = '#a9d2ea';
const GRASS = '#8ecb5a';
const SOIL = '#8a5b3c';
const SOIL_DARK = '#6f452d';
const CREAM = '#f7e6b8';
const ROOF = '#d85c4a';
const SHIRT = '#f7f4ec';
const SARONG = '#3b7f86';
const TREE = '#6fbf57';
const TREE_DARK = '#559c43';
const WATER = '#6fc8f0';
const YELLOW = '#f6cf6b';

function clamp(v: number, a = 0, b = 1) {
  return Math.min(b, Math.max(a, v));
}
function smooth(v: number, a: number, b: number) {
  const u = clamp((v - a) / (b - a));
  return u * u * (3 - 2 * u);
}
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

type Mode = 'seed' | 'roots1' | 'roots3' | 'sprout';
const modeOf = (state: CenterPropState): Mode => {
  if (state === 'root_sprout') return 'roots1';
  if (state === 'deep_roots') return 'roots3';
  if (state === 'full_tree') return 'sprout';
  return 'seed';
};

const Seed: React.FC<{growth: number; mode: Mode}> = ({growth, mode}) => (
  <g transform={`translate(${CENTER_PROP_X} ${CENTER_PROP_Y}) scale(${0.5 + growth * 0.9})`}>
    <ellipse cx={0} cy={0} rx={26} ry={18} fill={YELLOW} stroke={INK} strokeWidth={5} />
    {mode === 'roots1' ? (
      <g stroke="#e8d9a8" strokeWidth={6} fill="none" strokeLinecap="round">
        <path d="M0 12 Q14 46 26 78" />
        <circle cx={26} cy={78} r={7} fill="#e8d9a8" stroke="none" />
      </g>
    ) : null}
    {mode === 'roots3' ? (
      <g stroke="#e8d9a8" strokeWidth={7} fill="none" strokeLinecap="round">
        <path d="M0 12 Q-46 72 -116 122" />
        <path d="M0 12 Q28 84 94 146" />
        <path d="M0 12 Q-8 96 -26 176" />
        <path d="M-58 82 Q-82 110 -96 140" strokeWidth={5} />
        <path d="M46 104 Q72 132 92 158" strokeWidth={5} />
      </g>
    ) : null}
    {mode === 'sprout' ? (
      <g>
        <rect x={-5} y={-8} width={10} height={-90} fill={TREE} stroke={INK} strokeWidth={4} />
        <ellipse cx={-38} cy={-96} rx={40} ry={22} fill={TREE_DARK} stroke={INK} strokeWidth={4} transform="rotate(-28 -38 -96)" />
        <ellipse cx={38} cy={-112} rx={40} ry={22} fill={TREE} stroke={INK} strokeWidth={4} transform="rotate(28 38 -112)" />
      </g>
    ) : null}
  </g>
);

const Grandpa: React.FC<{t: number; action: LeftActorAction}> = ({t, action}) => {
  const watering = action === 'watering';
  const swing = watering
    ? Math.sin(t * 3.2) * 12
    : action === 'pointing' ? -18 : Math.sin(t * 1.6) * 3;
  const bob = Math.sin(t * 2.4) * 3;
  return (
    <g transform={`translate(${LEFT_ACTOR_X} ${ACTOR_STAND_Y + bob})`}>
      <path d="M-52 118 L-52 168 M52 118 L52 168" stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <path d="M-78 -40 Q0 -78 78 -40 L70 122 Q0 142 -70 122 Z" fill={SARONG} stroke={INK} strokeWidth={6} />
      <path d="M-78 -40 Q0 -78 78 -40 L60 44 Q0 64 -60 44 Z" fill={SHIRT} stroke={INK} strokeWidth={6} />
      <circle cx={0} cy={-118} r={68} fill="#e8b98c" stroke={INK} strokeWidth={6} />
      <path d="M-70 -128 Q-62 -198 0 -190 Q62 -198 70 -128 Q40 -158 0 -152 Q-40 -158 -70 -128 Z" fill="#eeeae2" stroke={INK} strokeWidth={6} />
      <circle cx={-24} cy={-92} r={6} fill={INK} />
      <circle cx={24} cy={-92} r={6} fill={INK} />
      <path d="M-34 -64 Q0 -78 34 -64" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M-44 -76 Q0 -90 44 -76 Q30 -52 0 -52 Q-30 -52 -44 -76 Z" fill="#f4efe7" stroke={INK} strokeWidth={5} />
      {/* Lengan diputar dari titik bahu, bukan dari pusat kanvas. */}
      <g
        transform={`rotate(${swing} ${LEFT_ACTOR_SHOULDER.x} ${LEFT_ACTOR_SHOULDER.y})`}
        style={{transformOrigin: `${LEFT_ACTOR_SHOULDER.x}px ${LEFT_ACTOR_SHOULDER.y}px`}}
      >
        <path d="M60 -20 Q130 -10 168 40" stroke={INK} strokeWidth={18} fill="none" strokeLinecap="round" />
        <path d="M60 -20 Q130 -10 168 40" stroke="#e8b98c" strokeWidth={11} fill="none" strokeLinecap="round" />
        {watering ? (
          <>
            <rect x={158} y={32} width={86} height={60} rx={10} fill={WATER} stroke={INK} strokeWidth={5} />
            <path d="M244 50 Q292 56 300 98" stroke={INK} strokeWidth={7} fill="none" />
            <path d="M244 50 Q292 56 300 98" stroke={WATER} strokeWidth={3} fill="none" />
            <path d="M170 32 Q188 2 218 18" stroke={INK} strokeWidth={6} fill="none" />
          </>
        ) : null}
      </g>
    </g>
  );
};

const Neighbor: React.FC<{t: number; actor: RightActor}> = ({t, actor}) => {
  const laughing = actor.expression === 'laughing';
  return (
    <g transform={`translate(${RIGHT_ACTOR_X} ${ACTOR_STAND_Y + Math.sin(t * 2) * 3})`}>
      <path d="M-40 120 L-40 168 M40 120 L40 168" stroke={INK} strokeWidth={12} strokeLinecap="round" />
      <path d="M-60 -30 Q0 -62 60 -30 L52 120 Q0 136 -52 120 Z" fill="#d9d2c4" stroke={INK} strokeWidth={6} />
      <circle cx={0} cy={-108} r={58} fill="#e8b98c" stroke={INK} strokeWidth={6} />
      <path d="M-58 -122 Q0 -186 58 -122 Q30 -150 0 -146 Q-30 -150 -58 -122 Z" fill="#4a3527" stroke={INK} strokeWidth={6} />
      <path d="M-36 -108 Q-20 -122 -4 -108 M4 -108 Q20 -122 36 -108" stroke={INK} strokeWidth={6} fill="none" />
      <path d={laughing ? 'M-30 -76 Q0 -44 30 -76 Q0 -54 -30 -76 Z' : 'M-26 -72 Q0 -58 26 -72'} fill="#fff" stroke={INK} strokeWidth={5} />
      <g
        transform={`rotate(${laughing ? 25 : 8} ${RIGHT_ACTOR_SHOULDER.x} ${RIGHT_ACTOR_SHOULDER.y})`}
        style={{transformOrigin: `${RIGHT_ACTOR_SHOULDER.x}px ${RIGHT_ACTOR_SHOULDER.y}px`}}
      >
        <path d="M-64 -20 Q-90 -56 -80 -82" stroke={INK} strokeWidth={16} fill="none" strokeLinecap="round" />
        <path d="M-64 -20 Q-90 -56 -80 -82" stroke="#e8b98c" strokeWidth={10} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
};

const SceneLayer: React.FC<{props: VideoProps; scene: SceneSpec; index: number}> = ({props, scene, index}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const local = t;
  const sceneSeconds = scene.durationInFrames / fps;
  const total = durationInFrames / fps;
  const progress = clamp(t / total);

  const story = String(props.naskah || '').toLowerCase();
  const hasRain = /hujan|ujan|rain|gerimis/.test(story);
  const hasHouse = /rumah|kamar|gedung|kantor/.test(story);
  const hasPlant = /bambu|pohon|tanaman|bibit|benih|tumbuh|bercik|kecambah/.test(story);
  const watering = scene.leftActorAction === 'watering' && local < sceneSeconds * 0.72;
  const showNeighbor = scene.rightActor?.visible ?? false;

  return (
    <>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <rect x={0} y={0} width={W} height={GROUND_Y - 160} fill={SKY} />
        <circle cx={880} cy={230} r={120} fill="#c6e3f3" opacity={0.55} />

        {hasHouse ? (
          <g>
            <rect x={60} y={560} width={430} height={440} fill={CREAM} stroke={INK} strokeWidth={8} />
            <path d="M30 570 L275 380 L520 570 Z" fill={ROOF} stroke={INK} strokeWidth={8} />
            <rect x={300} y={760} width={110} height={240} fill="#9a6a45" stroke={INK} strokeWidth={7} />
            <circle cx={392} cy={880} r={7} fill={INK} />
            <rect x={100} y={660} width={110} height={120} fill="#bfe4f2" stroke={INK} strokeWidth={7} />
            <path d="M155 660 L155 780 M100 720 L210 720" stroke={INK} strokeWidth={5} />
          </g>
        ) : null}

        {hasPlant || scene.centerPropState === 'full_tree' ? (
          <g>
            <rect x={792} y={810} width={64} height={230} fill="#9a6a45" stroke={INK} strokeWidth={7} />
            <ellipse cx={824} cy={700} rx={180} ry={150} fill={TREE} stroke={INK} strokeWidth={8} />
            <ellipse cx={748} cy={660} rx={90} ry={70} fill={TREE_DARK} opacity={0.65} />
          </g>
        ) : null}

        <rect x={0} y={GROUND_Y - 220} width={W} height={90} fill={GRASS} stroke={INK} strokeWidth={8} />
        <rect x={0} y={GROUND_Y - 132} width={W} height={H - GROUND_Y + 132} fill={SOIL} />
        <path
          d={`M0 ${GROUND_Y + 80} Q300 ${GROUND_Y + 40} 540 ${GROUND_Y + 90} T1080 ${GROUND_Y + 70} L1080 ${H} L0 ${H} Z`}
          fill={SOIL_DARK}
          opacity={0.45}
        />
        <Seed growth={progress} mode={modeOf(scene.centerPropState)} />

        {hasRain ? (
          <g stroke={WATER} strokeWidth={4} opacity={0.75}>
            {Array.from({length: 42}).map((_, i) => {
              const x = ((i * 137) % (W - 20)) + 10;
              const y = ((i * 83 + t * 420) % (GROUND_Y - 220)) - 40;
              return <line key={i} x1={x} y1={y} x2={x - 18} y2={y + 54} />;
            })}
          </g>
        ) : null}

        {showNeighbor ? <Neighbor t={t} actor={scene.rightActor!} /> : null}
        <Grandpa t={t} action={scene.leftActorAction ?? 'idle'} />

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

        {scene.badgeText ? (
          <g transform={`translate(${CENTER_PROP_X} 180) scale(${0.55 + smooth(frame, 0, fps * 0.6) * 0.45})`}>
            <rect x={-230} y={-70} width={460} height={140} rx={32} fill={CREAM} stroke={INK} strokeWidth={10} />
            <text x={0} y={22} textAnchor="middle" fill={INK} fontSize={64} fontWeight={900} fontFamily="Inter">
              {scene.badgeText}
            </text>
          </g>
        ) : null}

        {/* Subtitle berada di slot aman, tidak menimpa aktor. */}
        <g>
          <rect
            x={0}
            y={SUBTITLE_SAFE_Y}
            width={W}
            height={SUBTITLE_HEIGHT}
            fill="#1d2226"
            opacity={0.9}
          />
          {wrap(scene.narration, 30).map((line, i) => (
            <text
              key={i}
              x={60}
              y={SUBTITLE_SAFE_Y + 80 + i * 78}
              fill="#f3f4f5"
              fontSize={58}
              fontWeight={800}
              fontFamily="Inter"
            >
              {line}
            </text>
          ))}
        </g>

        <rect x={60} y={H - 30} width={W - 120} height={6} fill="#ffffff" opacity={0.25} />
        <rect x={60} y={H - 30} width={(W - 120) * progress} height={6} fill={YELLOW} />
      </svg>

      {/* Balon kata: di atas kepala aktor kanan, zIndex 20 agar tidak tertutup lengan. */}
      {scene.rightActor?.calloutText && showNeighbor ? (
        <div
          style={{
            position: 'absolute',
            left: RIGHT_ACTOR_X - 62,
            top: SPEECH_BUBBLE_Y,
            zIndex: 20,
            padding: '6px 18px',
            background: '#ffffff',
            color: INK,
            border: `4px solid ${INK}`,
            borderRadius: 20,
            fontFamily: 'Inter',
            fontWeight: 900,
            fontSize: 42,
            lineHeight: 1,
            whiteSpace: 'nowrap',
          }}
        >
          {scene.rightActor.calloutText}
        </div>
      ) : null}

      {/* PiP hanya ada jika ada sumber referensi. */}
      {scene.referenceMediaUrl || props.assets.length > 0 ? (
        <div
          style={{
            position: 'absolute',
            left: PIP_SLOT.x,
            top: PIP_SLOT.y,
            width: PIP_SLOT.width,
            height: PIP_SLOT.height,
            overflow: 'hidden',
            borderRadius: 16,
            border: `5px solid #4a4a4a`,
            background: '#1b1b1b',
            zIndex: 15,
          }}
        >
          {scene.referenceMediaUrl ? (
            <video
              src={scene.referenceMediaUrl}
              muted
              style={{width: '100%', height: '100%', objectFit: 'cover'}}
            />
          ) : (
            <div
              style={{
                width: '100%',
                height: '100%',
                display: 'flex',
                alignItems: 'flex-end',
                padding: 12,
                color: '#dedede',
                fontFamily: 'Inter',
                fontSize: 19,
                background: '#8a7a6a',
              }}
            >
              Video referensi · {props.assets[0]}
            </div>
          )}
        </div>
      ) : null}
    </>
  );
};

export const CartoonStory: React.FC<VideoProps> = (props) => {
  const scenes = resolveScenes(props);
  return (
    <div style={{position: 'absolute', inset: 0, background: SKY}}>
      <Series>
        {scenes.map((scene, i) => (
          <Series.Sequence key={`cartoon-${i}`} durationInFrames={Math.max(1, scene.durationInFrames)}>
            <SceneLayer props={props} scene={scene} index={i} />
          </Series.Sequence>
        ))}
      </Series>
    </div>
  );
};
