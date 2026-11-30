import React from 'react';
import {Img, staticFile} from 'remotion';
import {CENTER_PROP_X, GROUND_Y} from '../../constants/layout';
import type {PropTraits, UniversalScene} from '../../types/scene';

type CenterProp = UniversalScene['centerProp'];

export type FocalPropProps = {
  centerProp?: CenterProp;
  x?: number;
  y?: number;
  label?: string;
};

const INK = '#2d2119';
const SEED = '#f6cf6b';
const ROOT = '#e8d9a8';
const LEAF = '#6fbf57';
const LEAF_DARK = '#559c43';

const PlantStages: React.FC<{stage: 1 | 2 | 3}> = ({stage}) => (
  <g transform={`translate(0 0)`}>
    <ellipse cx={0} cy={0} rx={26} ry={18} fill={SEED} stroke={INK} strokeWidth={5} />
    {stage >= 2 ? (
      <g stroke={ROOT} strokeWidth={7} fill="none" strokeLinecap="round">
        <path d="M0 12 Q14 46 26 78" />
        <path d="M0 12 Q-24 48 -48 76" />
        <circle cx={26} cy={78} r={7} fill={ROOT} stroke="none" />
        <circle cx={-48} cy={76} r={7} fill={ROOT} stroke="none" />
      </g>
    ) : null}
    {stage >= 3 ? (
      <g stroke={ROOT} strokeWidth={8} fill="none" strokeLinecap="round">
        <path d="M0 12 Q-46 72 -116 122" />
        <path d="M0 12 Q28 84 94 146" />
        <path d="M0 12 Q-8 96 -26 176" />
        <path d="M-58 82 Q-82 110 -96 140" strokeWidth={5} />
        <path d="M46 104 Q72 132 92 158" strokeWidth={5} />
      </g>
    ) : null}
    {stage >= 3 ? (
      <g>
        <rect x={-5} y={-8} width={10} height={-90} fill={LEAF} stroke={INK} strokeWidth={4} />
        <ellipse cx={-38} cy={-96} rx={40} ry={22} fill={LEAF_DARK} stroke={INK} strokeWidth={4} transform="rotate(-28 -38 -96)" />
        <ellipse cx={38} cy={-112} rx={40} ry={22} fill={LEAF} stroke={INK} strokeWidth={4} transform="rotate(28 38 -112)" />
      </g>
    ) : null}
  </g>
);

const ChartUp: React.FC = () => (
  <g>
    {[40, 72, 104].map((height, i) => (
      <rect
        key={i}
        x={-90 + i * 64}
        y={-height}
        width={44}
        height={height}
        rx={8}
        fill={i === 2 ? SEED : ROOT}
        stroke={INK}
        strokeWidth={5}
      />
    ))}
    <path d="M-100 -120 L-40 -160 L20 -184 L100 -200" stroke={LEAF} strokeWidth={9} fill="none" strokeLinecap="round" />
    <path d="M76 -200 L100 -200 L100 -176" stroke={LEAF} strokeWidth={9} fill="none" strokeLinecap="round" />
  </g>
);

const Trophy: React.FC = () => (
  <g>
    <path d="M-52 -140 L52 -140 L40 -56 Q0 -30 -40 -56 Z" fill={SEED} stroke={INK} strokeWidth={6} />
    <path d="M-52 -124 Q-96 -116 -86 -72 Q-78 -48 -48 -60" stroke={SEED} strokeWidth={10} fill="none" />
    <path d="M52 -124 Q96 -116 86 -72 Q78 -48 48 -60" stroke={SEED} strokeWidth={10} fill="none" />
    <rect x={-14} y={-52} width={28} height={36} fill={ROOT} stroke={INK} strokeWidth={5} />
    <rect x={-44} y={-16} width={88} height={18} rx={6} fill={ROOT} stroke={INK} strokeWidth={5} />
  </g>
);

/** Objek bebas dari LLM — tidak ada daftar prop hardcoded. */
const DynamicProp: React.FC<{traits: PropTraits}> = ({traits}) => {
  const valid = (value?: string) => /^#[0-9a-f]{6}$/i.test(value || '') ? value! : '';
  const color = valid(traits.color) || SEED;
  const accent = valid(traits.accent) || LEAF;
  const scale = traits.size === 'large' ? 1.25 : traits.size === 'small' ? 0.8 : 1;

  if (traits.bars?.length) {
    const bars = traits.bars.slice(0, 6);
    const max = Math.max(1, ...bars.map((bar) => bar.value));
    const step = 92;
    const left = -((bars.length - 1) * step) / 2;
    return (
      <g>
        {bars.map((bar, i) => {
          const height = Math.max(8, (bar.value / max) * 180);
          const x = left + i * step;
          return (
            <g key={i}>
              <rect x={x - 30} y={-height + 20} width={60} height={height} rx={9} fill={i === bars.length - 1 ? color : accent} stroke={INK} strokeWidth={5} />
              <text x={x} y={-height} textAnchor="middle" fill={INK} fontSize={22} fontWeight={800}>{bar.value}</text>
              <text x={x} y={44} textAnchor="middle" fill={INK} fontSize={19} fontWeight={700}>{bar.label}</text>
            </g>
          );
        })}
      </g>
    );
  }

  const shape = traits.shape || 'round';
  return (
    <g transform={`scale(${scale})`}>
      {shape === 'triangle' ? (
        <path d="M-120 100 L0 -130 L120 100 Z" fill={color} stroke={INK} strokeWidth={7} />
      ) : shape === 'tall' ? (
        <rect x={-58} y={-180} width={116} height={280} rx={14} fill={color} stroke={INK} strokeWidth={7} />
      ) : shape === 'wide' ? (
        <rect x={-130} y={-60} width={260} height={150} rx={18} fill={color} stroke={INK} strokeWidth={7} />
      ) : shape === 'flat' ? (
        <ellipse cx={0} cy={20} rx={130} ry={56} fill={color} stroke={INK} strokeWidth={7} />
      ) : (
        <circle cx={0} cy={-40} r={100} fill={color} stroke={INK} strokeWidth={7} />
      )}
      {traits.name ? (
        <text x={0} y={-150} textAnchor="middle" fill={INK} fontSize={26} fontWeight={800}>{traits.name}</text>
      ) : null}
    </g>
  );
};

export const FocalProp: React.FC<FocalPropProps> = ({
  centerProp,
  x = CENTER_PROP_X,
  y = GROUND_Y + 180,
  label,
}) => {
  if (!centerProp || (centerProp.type === 'none' && !centerProp.traits)) return null;

  const caption = label ?? centerProp.label;

  return (
    <div style={{position: 'absolute', left: x - 140, top: y - 260, width: 280, height: 500}}>
      <svg width={280} height={500} viewBox="-140 -260 280 500">
        {centerProp.traits ? <DynamicProp traits={centerProp.traits} /> : null}
        {!centerProp.traits && centerProp.type === 'plant_stage_1' ? <PlantStages stage={1} /> : null}
        {!centerProp.traits && centerProp.type === 'plant_stage_2' ? <PlantStages stage={2} /> : null}
        {!centerProp.traits && centerProp.type === 'plant_stage_3' ? <PlantStages stage={3} /> : null}
        {!centerProp.traits && centerProp.type === 'chart_up' ? <ChartUp /> : null}
        {!centerProp.traits && centerProp.type === 'trophy' ? <Trophy /> : null}
        {centerProp.type === 'custom_image' && centerProp.imageUrl ? (
          <Img
            src={centerProp.imageUrl.startsWith('http') ? centerProp.imageUrl : staticFile(centerProp.imageUrl)}
            style={{width: 240, height: 240, objectFit: 'contain'}}
          />
        ) : null}
        {caption ? (
          <text
            x={0}
            y={210}
            textAnchor="middle"
            fill={INK}
            fontSize={28}
            fontWeight={800}
            fontFamily="Inter"
          >
            {caption}
          </text>
        ) : null}
      </svg>
    </div>
  );
};
