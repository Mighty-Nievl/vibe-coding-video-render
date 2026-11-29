import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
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

const Seed: React.FC<{growth: number; mode: 'seed' | 'roots1' | 'roots3' | 'sprout'}> = ({growth, mode}) => (
  <g transform={`translate(540 1400) scale(${0.5 + growth * 0.9})`}>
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

const Grandpa: React.FC<{t: number; water: boolean}> = ({t, water}) => {
  const swing = water ? Math.sin(t * 3.2) * 12 : Math.sin(t * 1.6) * 3;
  const bob = Math.sin(t * 2.4) * 3;
  return (
    <g transform={`translate(540 ${1010 + bob})`}>
      <path d="M-52 118 L-52 168 M52 118 L52 168" stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <path d="M-52 118 L-52 168 M52 118 L52 168" stroke={SARONG} strokeWidth={8} strokeLinecap="round" />
      <path d="M-78 -40 Q0 -78 78 -40 L70 122 Q0 142 -70 122 Z" fill={SARONG} stroke={INK} strokeWidth={6} />
      <path d="M-78 -40 Q0 -78 78 -40 L60 44 Q0 64 -60 44 Z" fill={SHIRT} stroke={INK} strokeWidth={6} />
      <path d="M-70 0 L70 0 M-62 46 L62 46" stroke={INK} strokeWidth={3} opacity={0.5} />
      <circle cx={0} cy={-118} r={68} fill="#e8b98c" stroke={INK} strokeWidth={6} />
      <path d="M-70 -128 Q-62 -198 0 -190 Q62 -198 70 -128 Q40 -158 0 -152 Q-40 -158 -70 -128 Z" fill="#eeeae2" stroke={INK} strokeWidth={6} />
      <path d="M-40 -104 L-12 -110 M12 -110 L40 -104" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <circle cx={-24} cy={-92} r={6} fill={INK} />
      <circle cx={24} cy={-92} r={6} fill={INK} />
      <path d="M-34 -64 Q0 -78 34 -64" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M-44 -76 Q0 -90 44 -76 Q30 -52 0 -52 Q-30 -52 -44 -76 Z" fill="#f4efe7" stroke={INK} strokeWidth={5} />
      <g transform={`rotate(${swing} 70 -20)`}>
        <path d="M60 -20 Q130 -10 168 40" stroke={INK} strokeWidth={18} fill="none" strokeLinecap="round" />
        <path d="M60 -20 Q130 -10 168 40" stroke="#e8b98c" strokeWidth={11} fill="none" strokeLinecap="round" />
        <rect x={158} y={32} width={86} height={60} rx={10} fill={WATER} stroke={INK} strokeWidth={5} />
        <path d="M244 50 Q292 56 300 98" stroke={INK} strokeWidth={7} fill="none" />
        <path d="M244 50 Q292 56 300 98" stroke={WATER} strokeWidth={3} fill="none" />
        <path d="M170 32 Q188 2 218 18" stroke={INK} strokeWidth={6} fill="none" />
      </g>
    </g>
  );
};

const Neighbor: React.FC<{t: number}> = ({t}) => (
  <g transform={`translate(880 ${1010 + Math.sin(t * 2) * 3})`}>
    <path d="M-40 120 L-40 168 M40 120 L40 168" stroke={INK} strokeWidth={12} strokeLinecap="round" />
    <path d="M-60 -30 Q0 -62 60 -30 L52 120 Q0 136 -52 120 Z" fill="#d9d2c4" stroke={INK} strokeWidth={6} />
    <circle cx={0} cy={-108} r={58} fill="#e8b98c" stroke={INK} strokeWidth={6} />
    <path d="M-58 -122 Q0 -186 58 -122 Q30 -150 0 -146 Q-30 -150 -58 -122 Z" fill="#4a3527" stroke={INK} strokeWidth={6} />
    <path d="M-36 -108 Q-20 -122 -4 -108 M4 -108 Q20 -122 36 -108" stroke={INK} strokeWidth={6} fill="none" />
    <path d="M-30 -76 Q0 -44 30 -76 Q0 -54 -30 -76 Z" fill="#fff" stroke={INK} strokeWidth={5} />
    <g transform="rotate(25 -64 -20)">
      <path d="M-64 -20 Q-90 -56 -80 -82" stroke={INK} strokeWidth={16} fill="none" strokeLinecap="round" />
      <path d="M-64 -20 Q-90 -56 -80 -82" stroke="#e8b98c" strokeWidth={10} fill="none" strokeLinecap="round" />
    </g>
    <rect x={26} y={-214} width={124} height={56} rx={20} fill="#ffffff" stroke={INK} strokeWidth={4} />
    <text x={40} y={-174} fill={INK} fontSize={42} fontWeight={900} fontFamily="Inter">HAHA</text>
  </g>
);

const ReferenceWindow: React.FC<{t: number}> = ({t}) => (
  <g transform="translate(730 92)">
    <defs>
      <clipPath id="ref-window-clip">
        <rect x={0} y={0} width={330} height={216} rx={12} />
      </clipPath>
    </defs>
    <rect x={-10} y={-10} width={350} height={236} rx={16} fill="#1b1b1b" stroke="#4a4a4a" strokeWidth={5} />
    <rect x={0} y={0} width={330} height={216} rx={12} fill="#8a7a6a" />
    <g clipPath="url(#ref-window-clip)">
      {Array.from({length: 9}).map((_, i) => {
        const x = (((i * 71 + t * 14) % 350) + 350) % 350 - 10;
        const y = (((i * 43) % 216) + 216) % 216;
        return (
          <g key={i}>
            <ellipse cx={x} cy={y} rx={i === 4 ? 44 : 28} ry={i === 4 ? 36 : 23}
              fill={i === 4 ? '#c9a35c' : '#d9d3c7'} stroke={INK} strokeWidth={4} />
            <circle cx={x - 8} cy={y - 3} r={3} fill={INK} />
            <circle cx={x + 8} cy={y - 3} r={3} fill={INK} />
          </g>
        );
      })}
    </g>
    <rect x={10} y={12} width={168} height={34} rx={8} fill="#2a2a2a" />
    <text x={22} y={36} fill="#dedede" fontSize={19} fontFamily="Inter">Video referensi</text>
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
  const sceneText = String(scene.text || '').toLowerCase();

  const story = String(props.naskah || '').toLowerCase();
  const hasRain = /hujan|ujan|rain|gerimis/.test(story);
  const hasHouse = /rumah|kamar|gedung|kantor/.test(story);
  const hasPlant = /bambu|pohon|tanaman|bibit|benih|tumbuh|bercik|kecambah/.test(story);
  const hasWater = /siram|air|nyiram|menuang|tuang/.test(story);
  const mentionsYear = /tahun|setahun|bulan|minggu|hari/.test(story);

  const isEmpty = /kosong|tak ada|tidak ada|belum tumbuh/.test(sceneText);
  const isUnderground = /bawah tanah|akar|mengakar/.test(sceneText);
  const isLaughing = /tertawa|tetangga/.test(sceneText);
  const watering = hasWater && !isEmpty && !isUnderground && local < scene.duration * 0.72;

  // Subtitle dipotong langsung: tidak ada opacity silang antar scene.
  const captionP = local >= 0.05 && local <= scene.duration - 0.05 ? 1 : 0;
  const badgeSpring = spring({frame: Math.round(local * fps), fps, config: {damping: 12}});
  const badgeScale = 0.55 + clamp(badgeSpring) * 0.45;

  // Tahap pertumbuhan mengikuti scene, bukan hanya kata kunci.
  const seedMode: 'seed' | 'roots1' | 'roots3' | 'sprout' =
    idx === 0 ? 'seed' : idx === 1 ? 'roots1' : 'roots3';

  return (
    <div style={{position: 'absolute', inset: 0, background: SKY}}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <rect x={0} y={0} width={W} height={1060} fill={SKY} />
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

        {hasPlant ? (
          <g>
            <rect x={792} y={810} width={64} height={230} fill="#9a6a45" stroke={INK} strokeWidth={7} />
            <ellipse cx={824} cy={700} rx={180} ry={150} fill={TREE} stroke={INK} strokeWidth={8} />
            <ellipse cx={748} cy={660} rx={90} ry={70} fill={TREE_DARK} opacity={0.65} />
          </g>
        ) : null}

        <rect x={0} y={1000} width={W} height={90} fill={GRASS} stroke={INK} strokeWidth={8} />
        <rect x={0} y={1088} width={W} height={832} fill={SOIL} />
        <path d="M0 1300 Q300 1260 540 1310 T1080 1290 L1080 1920 L0 1920 Z" fill={SOIL_DARK} opacity={0.45} />
        {[[160, 1400], [880, 1520], [300, 1720], [760, 1790]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={70} ry={34} fill="#a9825f" stroke={INK} strokeWidth={5} />
        ))}
        <path d="M180 1650 Q260 1620 340 1660" stroke="#c98b7a" strokeWidth={9} fill="none" strokeLinecap="round" />
        <Seed growth={progress} mode={seedMode} />

        {hasRain ? (
          <g stroke={WATER} strokeWidth={4} opacity={0.75}>
            {Array.from({length: 42}).map((_, i) => {
              const x = ((i * 137) % 1060) + 10;
              const y = ((i * 83 + t * 420) % 1000) - 40;
              return <line key={i} x1={x} y1={y} x2={x - 18} y2={y + 54} />;
            })}
          </g>
        ) : null}

        {isLaughing ? <Neighbor t={t} /> : null}
        <Grandpa t={t} water={watering} />

        {watering ? (
          <g>
            <path
              d="M840 1060 Q700 1170 545 1330"
              stroke={WATER}
              strokeWidth={6}
              strokeDasharray="20 14"
              strokeDashoffset={-t * 150}
              fill="none"
              opacity={0.9}
            />
            {Array.from({length: 5}).map((_, i) => {
              const u = ((t * 1.7 + i / 5) % 1);
              const x = 840 + (545 - 840) * u;
              const y = 1060 + (1330 - 1060) * u * u;
              return <circle key={i} cx={x} cy={y} r={7} fill={WATER} opacity={0.9 - u * 0.4} />;
            })}
          </g>
        ) : null}

        {mentionsYear ? (
          <g transform={`translate(470 180) scale(${badgeScale})`} opacity={clamp(badgeSpring * 1.6)}>
            <rect x={-230} y={-70} width={460} height={140} rx={32} fill={CREAM} stroke={INK} strokeWidth={10} />
            <text x={0} y={22} textAnchor="middle" fill={INK} fontSize={72} fontWeight={900} fontFamily="Inter">
              Tahun {idx + 1}
            </text>
          </g>
        ) : null}

        <g transform="translate(70 1740)" opacity={captionP}>
          <rect x={0} y={-52} width={430} height={76} rx={18} fill="#20282c" />
          <text x={28} y={4} fill="#e9eeef" fontSize={36} fontWeight={700} fontFamily="Inter">
            Dan ternyata...
          </text>
        </g>

        <g opacity={captionP}>
          <rect x={0} y={1620} width={W} height={300} fill="#1d2226" opacity={0.9} />
          {wrap(scene.text, 30).map((line, i) => (
            <text key={i} x={60} y={1720 + i * 78} fill="#f3f4f5" fontSize={58} fontWeight={800} fontFamily="Inter">
              {line}
            </text>
          ))}
        </g>

        <ReferenceWindow t={t} />

        <rect x={60} y={1890} width={W - 120} height={6} fill="#ffffff" opacity={0.25} />
        <rect x={60} y={1890} width={(W - 120) * progress} height={6} fill={YELLOW} />
      </svg>
    </div>
  );
};
