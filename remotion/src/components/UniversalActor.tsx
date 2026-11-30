import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {
  LEFT_ACTOR_SHOULDER,
  RIGHT_ACTOR_SHOULDER,
  SPEECH_BUBBLE_OFFSET_Y,
} from '../../constants/layout';
import type {CharacterTraits} from '../../types/scene';
import type {Theme} from '../themes/registry';

export type UniversalActorAvatar =
  | 'elder' | 'neighbor' | 'person' | 'fox' | 'turtle' | 'robot' | 'boss' | 'none';
export type UniversalActorAction =
  | 'idle' | 'working' | 'pointing' | 'sad' | 'laughing' | 'cheering';

export type UniversalActorProps = {
  avatar: UniversalActorAvatar;
  action: UniversalActorAction;
  speech?: string;
  character?: CharacterTraits;
  x: number;
  y: number;
  flipX: boolean;
  theme: Theme;
};

const INK = '#2d2119';

function motion(action: UniversalActorAction, t: number) {
  switch (action) {
    case 'working': return {arm: Math.sin(t * 3.2) * 12, body: Math.sin(t * 2.4) * 3};
    case 'laughing': return {arm: 25, body: Math.sin(t * 18) * 1.6};
    case 'cheering': return {arm: -42, body: Math.abs(Math.sin(t * 4)) * 4};
    case 'pointing': return {arm: -18, body: 0};
    case 'sad': return {arm: 16, body: -Math.abs(Math.sin(t * 0.8)) * 2};
    default: return {arm: Math.sin(t * 1.6) * 3, body: Math.sin(t * 1.2) * 2};
  }
}

function Skin({avatar, theme}: {avatar: UniversalActorAvatar; theme: Theme}) {
  switch (avatar) {
    case 'elder':
      return (
        <>
          <circle cx={0} cy={-118} r={68} fill="#e8b98c" stroke={INK} strokeWidth={6} />
          <path d="M-70 -128 Q-62 -198 0 -190 Q62 -198 70 -128 Q40 -158 0 -152 Q-40 -158 -70 -128 Z" fill="#f4efe7" stroke={INK} strokeWidth={6} />
          <path d="M-44 -76 Q0 -90 44 -76 Q30 -52 0 -52 Q-30 -52 -44 -76 Z" fill="#f4efe7" stroke={INK} strokeWidth={5} />
        </>
      );
    case 'neighbor':
      return (
        <>
          <circle cx={0} cy={-108} r={58} fill="#e8b98c" stroke={INK} strokeWidth={6} />
          <path d="M-58 -122 Q0 -186 58 -122 Q30 -150 0 -146 Q-30 -150 -58 -122 Z" fill="#4a3527" stroke={INK} strokeWidth={6} />
        </>
      );
    case 'fox':
      return (
        <>
          <path d="M-56 -150 L-48 -210 L-8 -168 Z" fill="#e8873c" stroke={INK} strokeWidth={6} />
          <path d="M56 -150 L48 -210 L8 -168 Z" fill="#e8873c" stroke={INK} strokeWidth={6} />
          <circle cx={0} cy={-112} r={58} fill="#f0a45b" stroke={INK} strokeWidth={6} />
          <path d="M-46 -108 Q0 -72 46 -108 L34 -70 Q0 -48 -34 -70 Z" fill="#fff3df" stroke={INK} strokeWidth={5} />
          <circle cx={0} cy={-86} r={8} fill={INK} />
        </>
      );
    case 'turtle':
      return (
        <>
          <ellipse cx={0} cy={-72} rx={82} ry={58} fill="#4f8c5a" stroke={INK} strokeWidth={7} />
          <path d="M-52 -96 Q0 -128 52 -96 M-52 -50 Q0 -18 52 -50" stroke={INK} strokeWidth={5} fill="none" />
          <circle cx={54} cy={-126} r={34} fill="#8bc46b" stroke={INK} strokeWidth={6} />
        </>
      );
    case 'robot':
      return (
        <>
          <rect x={-52} y={-164} width={104} height={104} rx={16} fill="#c9d6e2" stroke={INK} strokeWidth={6} />
          <rect x={-34} y={-138} width={68} height={34} rx={8} fill={theme.accentColor} />
          <path d="M0 -164 L0 -198" stroke={INK} strokeWidth={6} />
          <circle cx={0} cy={-204} r={10} fill={theme.accentColor} stroke={INK} strokeWidth={5} />
        </>
      );
    case 'boss':
      return (
        <>
          <circle cx={0} cy={-112} r={56} fill="#e8b98c" stroke={INK} strokeWidth={6} />
          <path d="M-56 -124 Q0 -180 56 -124 Q30 -150 0 -146 Q-30 -150 -56 -124 Z" fill="#22232b" stroke={INK} strokeWidth={6} />
          <rect x={-34} y={-70} width={68} height={18} rx={6} fill="#22232b" />
        </>
      );
    case 'person':
    default:
      return (
        <>
          <circle cx={0} cy={-112} r={58} fill="#e8b98c" stroke={INK} strokeWidth={6} />
          <path d="M-58 -122 Q0 -180 58 -122 Q30 -150 0 -146 Q-30 -150 -58 -122 Z" fill={theme.textColor} stroke={INK} strokeWidth={6} />
        </>
      );
  }
}

/** Gambar makhluk apa pun dari trait LLM — tidak ada daftar karakter hardcoded. */
const Creature: React.FC<{traits: CharacterTraits; theme: Theme; coat: string}> = ({traits, theme, coat}) => {
  const accent = /^#[0-9a-f]{6}$/i.test(traits.accent || '') ? traits.accent! : theme.accentColor;
  const ears = traits.ears || 'round';
  return (
    <g>
      {ears === 'pointed' ? (
        <>
          <path d="M-50 -150 L-40 -206 L-6 -166 Z" fill={coat} stroke={INK} strokeWidth={6} />
          <path d="M50 -150 L40 -206 L6 -166 Z" fill={coat} stroke={INK} strokeWidth={6} />
        </>
      ) : null}
      {ears === 'long' ? (
        <>
          <ellipse cx={-52} cy={-168} rx={18} ry={54} fill={coat} stroke={INK} strokeWidth={6} transform="rotate(-22 -52 -168)" />
          <ellipse cx={52} cy={-168} rx={18} ry={54} fill={coat} stroke={INK} strokeWidth={6} transform="rotate(22 52 -168)" />
        </>
      ) : null}
      {ears === 'round' ? (
        <>
          <circle cx={-50} cy={-158} r={24} fill={coat} stroke={INK} strokeWidth={6} />
          <circle cx={50} cy={-158} r={24} fill={coat} stroke={INK} strokeWidth={6} />
        </>
      ) : null}
      {traits.horn ? (
        <g stroke={accent} strokeWidth={7} strokeLinecap="round" fill="none">
          <path d="M-18 -166 L-30 -206 M-30 -206 L-46 -216" />
          <path d="M18 -166 L30 -206 M30 -206 L46 -216" />
        </g>
      ) : null}
      {traits.tail === 'long' ? (
        <path d="M64 72 Q132 40 142 -22" stroke={coat} strokeWidth={20} fill="none" strokeLinecap="round" />
      ) : traits.tail === 'short' ? (
        <circle cx={88} cy={48} r={20} fill={coat} stroke={INK} strokeWidth={5} />
      ) : null}
      <circle cx={0} cy={-112} r={58} fill={coat} stroke={INK} strokeWidth={6} />
      <ellipse cx={0} cy={-80} rx={34} ry={22} fill={accent} stroke={INK} strokeWidth={5} />
      {traits.marking === 'spots' ? (
        <g fill={accent} opacity={0.75}>
          <circle cx={-40} cy={-12} r={9} /><circle cx={34} cy={22} r={7} /><circle cx={-20} cy={60} r={6} />
        </g>
      ) : null}
      {traits.marking === 'stripes' ? (
        <g stroke={accent} strokeWidth={9} strokeLinecap="round">
          <path d="M-55 -4 L-20 -24" /><path d="M30 16 L62 -4" /><path d="M-30 62 L4 44" />
        </g>
      ) : null}
    </g>
  );
};

export const UniversalActor: React.FC<UniversalActorProps> = ({
  avatar,
  action,
  speech,
  character,
  x,
  y,
  flipX,
  theme,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;

  if (avatar === 'none' && !character) return null;

  const {arm, body} = motion(action, t);
  const shoulder = flipX ? RIGHT_ACTOR_SHOULDER : LEFT_ACTOR_SHOULDER;
  const coatRaw = String(character?.coat || '');
  const coat = /^#[0-9a-f]{6}$/i.test(coatRaw) ? coatRaw : flipX ? theme.accentColor : theme.groundColor;
  const bodyColor = coat;

  return (
    <div style={{position: 'absolute', left: x, top: y, width: 220, height: 300}}>
      <svg width={220} height={300} viewBox="-110 -230 220 300">
        <g
          transform={`scale(${flipX ? -1 : 1} 1)`}
          style={{transform: `translateY(${body}px)`}}
        >
          <path d="M-52 118 L-52 168 M52 118 L52 168" stroke={INK} strokeWidth={14} strokeLinecap="round" />
          <path d="M-78 -40 Q0 -78 78 -40 L70 122 Q0 142 -70 122 Z" fill={bodyColor} stroke={INK} strokeWidth={6} />
          <path d="M-78 -40 Q0 -78 78 -40 L60 44 Q0 64 -60 44 Z" fill={theme.bgColor} stroke={INK} strokeWidth={6} />
          {character ? <Creature traits={character} theme={theme} coat={coat} /> : <Skin avatar={avatar} theme={theme} />}
          <circle cx={-20} cy={-104} r={6} fill={INK} />
          <circle cx={20} cy={-104} r={6} fill={INK} />
          <g
            transform={`rotate(${arm} ${shoulder.x} ${shoulder.y})`}
            style={{transformOrigin: `${shoulder.x}px ${shoulder.y}px`}}
          >
            <path d="M60 -20 Q130 -10 168 40" stroke={INK} strokeWidth={18} fill="none" strokeLinecap="round" />
            <path d="M60 -20 Q130 -10 168 40" stroke="#e8b98c" strokeWidth={11} fill="none" strokeLinecap="round" />
          </g>
        </g>
      </svg>
      {character?.name ? (
        <div style={{
          position: 'absolute', left: -30, top: 248, width: 280, textAlign: 'center',
          color: theme.textColor, fontFamily: theme.fontFamily, fontWeight: 900, fontSize: 28,
        }}>
          {character.name}
        </div>
      ) : null}
      {speech ? (
        <div
          style={{
            position: 'absolute',
            left: -62,
            top: SPEECH_BUBBLE_OFFSET_Y,
            zIndex: 20,
            padding: '6px 18px',
            background: '#ffffff',
            color: INK,
            border: `4px solid ${INK}`,
            borderRadius: 20,
            fontFamily: theme.fontFamily,
            fontWeight: 900,
            fontSize: 38,
            lineHeight: 1,
            whiteSpace: 'nowrap',
          }}
        >
          {speech}
        </div>
      ) : null}
    </div>
  );
};
