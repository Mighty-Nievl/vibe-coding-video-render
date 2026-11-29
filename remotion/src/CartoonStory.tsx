import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {buildScenes, VideoProps} from './props';
import {W, H} from './theme';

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

const Seed: React.FC<{growth: number}> = ({growth}) => (
  <g transform={`translate(540 1420) scale(${0.45 + growth * 1.3})`}>
    <rect x={-4} y={-70} width={8} height={70} rx={4} fill={TREE} stroke={INK} strokeWidth={4} />
    <ellipse cx={-34} cy={-72} rx={38} ry={20} fill={TREE_DARK} stroke={INK} strokeWidth={4} transform="rotate(-28 -34 -72)" />
    <ellipse cx={34} cy={-86} rx={38} ry={20} fill={TREE} stroke={INK} strokeWidth={4} transform="rotate(28 34 -86)" />
    <ellipse cx={0} cy={-18} rx={24} ry={13} fill={YELLOW} stroke={INK} strokeWidth={4} />
  </g>
);

const Grandpa: React.FC<{t: number; water: boolean}> = ({t, water}) => {
  const tilt = water ? Math.sin(t * 4) * 7 : 0;
  return (
    <g transform="translate(540 1010)">
      {/* legs */}
      <path d="M-52 118 L-52 168 M52 118 L52 168" stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <path d="M-52 118 L-52 168 M52 118 L52 168" stroke={SARONG} strokeWidth={8} strokeLinecap="round" />
      {/* body */}
      <path d="M-78 -40 Q0 -78 78 -40 L70 122 Q0 142 -70 122 Z" fill={SARONG} stroke={INK} strokeWidth={6} />
      <path d="M-78 -40 Q0 -78 78 -40 L60 44 Q0 64 -60 44 Z" fill={SHIRT} stroke={INK} strokeWidth={6} />
      <path d="M-70 0 L70 0 M-62 46 L62 46" stroke={INK} strokeWidth={3} opacity={0.5} />
      {/* head */}
      <circle cx={0} cy={-118} r={68} fill="#e8b98c" stroke={INK} strokeWidth={6} />
      <path d="M-70 -128 Q-62 -198 0 -190 Q62 -198 70 -128 Q40 -158 0 -152 Q-40 -158 -70 -128 Z" fill="#eeeae2" stroke={INK} strokeWidth={6} />
      <path d="M-40 -104 L-12 -110 M12 -110 L40 -104" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <circle cx={-24} cy={-92} r={6} fill={INK} />
      <circle cx={24} cy={-92} r={6} fill={INK} />
      <path d="M-34 -64 Q0 -78 34 -64" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M-44 -76 Q0 -90 44 -76 Q30 -52 0 -52 Q-30 -52 -44 -76 Z" fill="#f4efe7" stroke={INK} strokeWidth={5} />
      {/* arm + watering can */}
      <g transform={`rotate(${tilt} 80 -20)`}>
        <path d="M60 -20 Q120 -10 150 34" stroke={INK} strokeWidth={18} fill="none" strokeLinecap="round" />
        <path d="M60 -20 Q120 -10 150 34" stroke="#e8b98c" strokeWidth={11} fill="none" strokeLinecap="round" />
        <rect x={140} y={26} width={86} height={60} rx={10} fill={WATER} stroke={INK} strokeWidth={5} />
        <path d="M226 44 Q278 48 286 92" stroke={INK} strokeWidth={7} fill="none" />
        <path d="M226 44 Q278 48 286 92" stroke={WATER} strokeWidth={3} fill="none" />
        <path d="M152 26 Q170 -4 200 12" stroke={INK} strokeWidth={6} fill="none" />
      </g>
    </g>
  );
};

const ReferenceWindow: React.FC<{t: number}> = ({t}) => (
  <g transform="translate(120 260)">
    <rect x={-16} y={-16} width={856} height={530} rx={18} fill="#1b1b1b" stroke="#4a4a4a" strokeWidth={5} />
    <rect x={0} y={0} width={824} height={498} rx={10} fill="#8a7a6a" />
    <g opacity={0.85}>
      {Array.from({length: 11}).map((_, i) => {
        const x = (((i * 97 + t * 12) % 820) + 820) % 820;
        const y = (((i * 53) % 470) + 470) % 470;
        return (
          <g key={i}>
            <ellipse cx={x} cy={y} rx={i === 5 ? 88 : 58} ry={i === 5 ? 74 : 48}
              fill={i === 5 ? '#c9a35c' : '#d9d3c7'} stroke={INK} strokeWidth={5} />
            <circle cx={x - 16} cy={y - 6} r={4} fill={INK} />
            <circle cx={x + 16} cy={y - 6} r={4} fill={INK} />
          </g>
        );
      })}
    </g>
    <rect x={28} y={18} width={240} height={46} rx={12} fill="#2a2a2a" />
    <text x={48} y={50} fill="#dedede" fontSize={24} fontFamily="Inter">Video referensi</text>
  </g>
);

export const CartoonStory: React.FC<VideoProps> = (props) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const t = frame / fps;
  const total = durationInFrames / fps;
  const scenes = buildScenes(props);
  let idx = 0;
  for (let i = 0; i < scenes.length; i++) if (t >= scenes[i].start) idx = i;
  const scene = scenes[idx] || {text: '', start: 0, duration: total};
  const local = t - scene.start;
  const progress = clamp(t / total);
  const year = Math.max(1, idx);
  const story = String(props.naskah || '').toLowerCase();
  const hasRain = /hujan|ujan|rain|gerimis/.test(story);
  const hasHouse = /rumah|kamar|gedung|kantor/.test(story);
  const hasPlant = /bambu|pohon|tanaman|bibit|benih|tumbuh|bercik|kecambah/.test(story);
  const hasWater = /siram|air|nyiram|menuang|tuang/.test(story);
  const mentionsYear = /tahun|setahun|bulan|minggu|hari/.test(story);
  const watering = hasWater && local < scene.duration * 0.7;
  const captionP = smooth(local, 0, 0.35) * (1 - smooth(local, scene.duration - 0.35, scene.duration));

  return (
    <div style={{position: 'absolute', inset: 0, background: SKY}}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        {/* sky */}
        <rect x={0} y={0} width={W} height={1060} fill={SKY} />
        <circle cx={880} cy={230} r={120} fill="#c6e3f3" opacity={0.55} />

        {/* house */}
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

        {/* tree */}
        {hasPlant ? (
        <g>
          <rect x={792} y={810} width={64} height={230} fill="#9a6a45" stroke={INK} strokeWidth={7} />
          <ellipse cx={824} cy={700} rx={180} ry={150} fill={TREE} stroke={INK} strokeWidth={8} />
          <ellipse cx={748} cy={660} rx={90} ry={70} fill={TREE_DARK} opacity={0.65} />
          <ellipse cx={900} cy={740} rx={80} ry={60} fill={TREE_DARK} opacity={0.5} />
        </g>
        ) : null}

        {/* ground */}
        <rect x={0} y={1000} width={W} height={90} fill={GRASS} stroke={INK} strokeWidth={8} />
        <rect x={0} y={1088} width={W} height={832} fill={SOIL} />
        <path d="M0 1300 Q300 1260 540 1310 T1080 1290 L1080 1920 L0 1920 Z" fill={SOIL_DARK} opacity={0.45} />
        {[[160, 1400], [880, 1520], [300, 1720], [760, 1790]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={70} ry={34} fill="#a9825f" stroke={INK} strokeWidth={5} />
        ))}
        {hasPlant ? <Seed growth={progress} /> : null}
        <path d="M180 1650 Q260 1620 340 1660" stroke="#c98b7a" strokeWidth={9} fill="none" strokeLinecap="round" />

        {/* rain */}
        {hasRain ? (
          <g stroke={WATER} strokeWidth={4} opacity={0.75}>
            {Array.from({length: 42}).map((_, i) => {
              const x = ((i * 137) % 1060) + 10;
              const y = ((i * 83 + t * 420) % 1000) - 40;
              return <line key={i} x1={x} y1={y} x2={x - 18} y2={y + 54} />;
            })}
          </g>
        ) : null}

        <Grandpa t={t} water={watering} />
        {watering ? (
          <g stroke={WATER} strokeWidth={6} strokeDasharray="18 16" strokeDashoffset={-t * 90} opacity={0.9}>
            <path d="M778 1050 Q820 1180 790 1300" fill="none" />
          </g>
        ) : null}

        {/* year badge */}
        {mentionsYear && idx > 0 ? (
          <g transform={`translate(${W / 2} 180)`} opacity={smooth(local, 0, 0.4)}>
            <rect x={-230} y={-70} width={460} height={140} rx={32} fill={CREAM} stroke={INK} strokeWidth={10} />
            <text x={0} y={22} textAnchor="middle" fill={INK} fontSize={72} fontWeight={900} fontFamily="Inter">
              Tahun {year}
            </text>
          </g>
        ) : null}

        {/* small top chip */}
        <g transform="translate(70 1740)" opacity={captionP}>
          <rect x={0} y={-52} width={430} height={76} rx={18} fill="#20282c" />
          <text x={28} y={4} fill="#e9eeef" fontSize={36} fontWeight={700} fontFamily="Inter">
            Dan ternyata...
          </text>
        </g>

        {/* caption band */}
        <g opacity={captionP}>
          <rect x={0} y={1620} width={W} height={300} fill="#1d2226" opacity={0.9} />
          {wrap(scene.text, 30).map((line, i) => (
            <text key={i} x={60} y={1720 + i * 78} fill="#f3f4f5" fontSize={58} fontWeight={800} fontFamily="Inter">
              {line}
            </text>
          ))}
        </g>

        <ReferenceWindow t={t} />

        {/* progress */}
        <rect x={60} y={1890} width={W - 120} height={6} fill="#ffffff" opacity={0.25} />
        <rect x={60} y={1890} width={(W - 120) * progress} height={6} fill={YELLOW} />
      </svg>
    </div>
  );
};
