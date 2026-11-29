import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {PixelFx} from './PixelFx';
import {SceneViewProps} from './props';
import {C, W} from './theme';
import {Arrow, at, Bg, Caption, Card, ease, Pill, pop, Tag, Title, Underline} from './ui';

function titleLines(title: string): string[] {
  const words = String(title || '').toUpperCase().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let cur = ''
  for (const word of words) {
    if ((cur + ' ' + word).trim().length > 15) { lines.push(cur.trim()); cur = word }
    else cur = (cur + ' ' + word).trim()
  }
  if (cur) lines.push(cur)
  const out = lines.slice(0, 3)
  return out.length ? out : ['VIBE CODING']
}

const mono: React.CSSProperties = {fontFamily: 'JBM'};
const sans: React.CSSProperties = {fontFamily: 'Inter'};

/* ------------------------------ Scene 1 ------------------------------ */
export const Scene1Hook: React.FC<SceneViewProps> = ({title, text, duration, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = pop(f, fps, at(fps, 4));
  const card = ease(f, at(fps, 26), at(fps, 54));

  return (
    <>
      <Bg />
      <Pill text="VIBE CODING" y={210} p={pop(f, fps, at(fps, 0))} />
      <Title
        lines={titleLines(title)}
        y={340}
        size={88}
        p={p}
      />
      <Underline y={690} p={ease(f, at(fps, 22), at(fps, 42))} />
      {style === 'pixel' ? (
        <PixelFx name="cartoon-pow" time={f / fps - 0.5} x={620} y={250} scale={2.1} />
      ) : null}

      <div
        style={{
          position: 'absolute',
          left: 100,
          top: 800,
          width: 880,
          height: 620,
          opacity: card,
          translate: '0 ' + (1 - card) * 50 + 'px',
          background: C.card,
          border: '3px solid ' + C.neon,
          borderRadius: 32,
          overflow: 'hidden',
          boxSizing: 'border-box',
          padding: 36,
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 24}}>
          <div
            style={{
              width: 110,
              height: 110,
              borderRadius: '50%',
              border: '5px solid ' + C.neon,
              background: 'radial-gradient(circle at 35% 30%, #2f6551, #0a1713)',
              boxShadow: '0 0 ' + (18 + Math.sin(f * 0.2) * 8) + 'px ' + C.neon + '66',
            }}
          />
          <div>
            <div style={{...sans, fontWeight: 800, fontSize: 38, color: C.ink}}>
              REZAL
            </div>
            <div style={{...mono, fontSize: 24, color: C.muted, marginTop: 6}}>
              TALKING TO CAMERA
            </div>
          </div>
          <div
            style={{
              marginLeft: 'auto',
              width: 18,
              height: 18,
              borderRadius: '50%',
              background: C.neon,
              opacity: 0.6 + Math.sin(f * 0.15) * 0.4,
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            height: 140,
            marginTop: 30,
          }}
        >
          {Array.from({length: 22}).map((_, i) => {
            const h = 26 + Math.abs(Math.sin(f * 0.28 + i * 0.6)) * 86;
            return (
              <div
                key={i}
                style={{
                  width: 14,
                  height: h,
                  borderRadius: 8,
                  background: i % 3 === 0 ? C.neon : C.line,
                }}
              />
            );
          })}
        </div>

        <div
          style={{
            marginTop: 18,
            padding: '22px 28px',
            background: C.dark,
            border: '2px solid ' + C.line,
            borderRadius: 28,
            color: C.ink,
            fontSize: 32,
            fontWeight: 700,
            ...sans,
          }}
        >
          {String(text).slice(0, 42)}
        </div>
        <div
          style={{
            marginTop: 16,
            marginLeft: 70,
            padding: '22px 28px',
            background: C.dark,
            border: '2px solid ' + C.neon,
            borderRadius: 28,
            color: C.ink,
            fontSize: 32,
            fontWeight: 700,
            ...sans,
          }}
        >
          "tanpa nulis kode sama sekali?"
        </div>
      </div>

      <Caption text={text} dur={duration} />
    </>
  );
};

/* ------------------------------ Scene 2 ------------------------------ */
const CODE = [
  [<span style={{color: C.muted}}>{'// bikin halaman kasir'}</span>],
  [<span style={{color: C.neon}}>const</span>, ' Kasir = () => {'],
  ['  ', <span style={{color: C.warn}}>return</span>, ' ('],
  ['    ', <span style={{color: C.neon}}>{'<div className="kasir">'}</span>],
  ['      ', <span style={{color: C.neon}}>{'<Item name="Kopi" price={12} />'}</span>],
  ['      ', <span style={{color: C.neon}}>{'<Total amount={35} />'}</span>],
  ['    ', <span style={{color: C.neon}}>{'</div>'}</span>],
  ['  );'],
  ['};'],
];

export const Scene2Concept: React.FC<SceneViewProps> = ({title, text, duration, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const preview = ease(f, at(fps, 110), at(fps, 155));

  return (
    <>
      <Bg />
      <Pill text="FOKUS KE IDE, AI YANG NGETIK" y={180} p={pop(f, fps, at(fps, 0))} />
      <Title
        lines={['FOKUS KE IDE,', 'AI YANG NGETIK!']}
        y={300}
        size={76}
        p={pop(f, fps, at(fps, 6))}
      />
      <Underline y={480} p={ease(f, at(fps, 20), at(fps, 40))} />

      <Card x={110} y={560} w={860} h={180} p={ease(f, at(fps, 26), at(fps, 52))}>
        <div style={{...mono, fontSize: 22, color: C.neon, marginBottom: 14}}>
          INPUT · PROMPT BAHASA SEHARI-HARI
        </div>
        <div style={{
          ...sans, fontSize: 32, fontWeight: 800, color: C.ink, lineHeight: 1.22,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>
          {String(text).slice(0, 96)}
        </div>
      </Card>

      <Arrow y={760} p={ease(f, at(fps, 58), at(fps, 78))} label="AI MEMPROSES" />

      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 890,
          width: 860,
          height: 470,
          opacity: ease(f, at(fps, 66), at(fps, 92)),
          background: C.dark,
          border: '3px solid ' + C.line,
          borderRadius: 26,
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            height: 64,
            background: C.card,
            borderBottom: '2px solid ' + C.line,
            display: 'flex',
            alignItems: 'center',
            padding: '0 26px',
            gap: 10,
          }}
        >
          <div style={{width: 16, height: 16, borderRadius: '50%', background: C.neon}} />
          <div style={{width: 16, height: 16, borderRadius: '50%', background: C.line}} />
          <div style={{width: 16, height: 16, borderRadius: '50%', background: C.line}} />
          <span style={{...mono, fontSize: 24, color: C.muted, marginLeft: 20}}>
            App.tsx
          </span>
        </div>
        <div style={{padding: '24px 32px'}}>
          {CODE.map((line, i) => (
            <div
              key={i}
              style={{
                ...mono,
                fontSize: 25,
                lineHeight: 1.55,
                color: C.ink,
                opacity: ease(f, at(fps, 86) + i * at(fps, 7), at(fps, 100) + i * at(fps, 7)),
                whiteSpace: 'pre',
              }}
            >
              {line}
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: 540,
          top: 1130,
          width: 430,
          height: 360,
          opacity: preview,
          translate: (1 - preview) * 620 + 'px 0',
          rotate: (1 - preview) * 4 + 'deg',
          background: C.card,
          border: '4px solid ' + C.neon,
          borderRadius: 26,
          boxShadow: '0 20px 60px #0009',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: 78,
            background: C.neon,
            color: C.bg,
            display: 'flex',
            alignItems: 'center',
            paddingLeft: 28,
            ...sans,
            fontWeight: 900,
            fontSize: 32,
          }}
        >
          KASIR
        </div>
        <div style={{padding: '26px 28px'}}>
          {['Kopi Susu  12.00', 'Roti Bakar  8.00', 'Air Mineral  15.00'].map((r, i) => (
            <div
              key={r}
              style={{
                ...mono,
                fontSize: 24,
                color: C.ink,
                padding: '12px 0',
                borderBottom: '2px solid ' + C.line,
                opacity: ease(f, at(fps, 130) + i * at(fps, 8), at(fps, 145) + i * at(fps, 8)),
              }}
            >
              {r}
            </div>
          ))}
          <div
            style={{
              ...sans,
              fontWeight: 900,
              fontSize: 34,
              color: C.neon,
              textAlign: 'right',
              marginTop: 18,
              opacity: ease(f, at(fps, 170), at(fps, 190)),
            }}
          >
            Total 35.00
          </div>
        </div>
      </div>

      <Caption text={text} dur={duration} />
    </>
  );
};

/* ------------------------------ Scene 3 ------------------------------ */
export const Scene3Iteration: React.FC<SceneViewProps> = ({title, text, duration, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const active = f < at(fps, 150) ? 0 : f < at(fps, 300) ? 1 : 2;
  const shake = f > at(fps, 250) && f < at(fps, 320) ? Math.sin(f * 1.1) * 9 : 0;

  return (
    <>
      <Bg />
      <Pill text="1. PROMPT  →  2. CEK  →  3. REVISI" y={170} p={pop(f, fps, at(fps, 0))} />
      <Title
        lines={['REVISI', 'SEPATUTNYA']}
        y={270}
        size={86}
        p={pop(f, fps, at(fps, 6))}
      />
      <Underline y={470} p={ease(f, at(fps, 18), at(fps, 38))} />

      <div style={{position: 'absolute', left: 110, top: 540, display: 'flex', gap: 30}}>
        {['PROMPT', 'CEK HASIL', 'REVISI'].map((s, i) => (
          <div
            key={s}
            style={{
              width: 260,
              height: 90,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 20,
              border: '3px solid ' + (active === i ? C.neon : C.line),
              background: active === i ? C.neon : C.card,
              color: active === i ? C.bg : C.muted,
              ...sans,
              fontWeight: 900,
              fontSize: 30,
              boxShadow: active === i ? '0 0 36px ' + C.neon + '66' : 'none',
            }}
          >
            {i + 1}. {s}
          </div>
        ))}
      </div>

      <Card x={110} y={670} w={860} h={130} p={ease(f, at(fps, 28), at(fps, 50))}>
        <div style={{...mono, fontSize: 22, color: C.neon, marginBottom: 10}}>
          FEEDBACK USER
        </div>
        <div style={{...sans, fontSize: 32, fontWeight: 800, color: C.ink}}>
          {String(text).slice(0, 80)}
        </div>
      </Card>

      <div
        style={{
          position: 'absolute',
          left: 110 + shake,
          top: 840,
          width: 860,
          height: 700,
          opacity: ease(f, at(fps, 60), at(fps, 90)),
          background: C.card,
          border: '4px solid ' + C.neon,
          borderRadius: 28,
          overflow: 'hidden',
          boxShadow: '0 20px 70px #0008',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            height: 96,
            background: C.neon,
            color: C.bg,
            display: 'flex',
            alignItems: 'center',
            paddingLeft: 36,
            ...sans,
            fontWeight: 900,
            fontSize: 40,
          }}
        >
          KASIR · EDIT
        </div>
        <div style={{padding: '36px 40px'}}>
          {[
            ['Kopi Susu', '12.00'],
            ['Roti Bakar', '8.00'],
            ['Air Mineral', '15.00'],
          ].map((row, i) => (
            <div
              key={row[0]}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                ...mono,
                fontSize: 32,
                color: C.ink,
                padding: '18px 0',
                borderBottom: '2px solid ' + C.line,
                opacity: ease(f, at(fps, 96) + i * at(fps, 12), at(fps, 112) + i * at(fps, 12)),
              }}
            >
              <span>{row[0]}</span>
              <span style={{color: C.neon}}>{row[1]}</span>
            </div>
          ))}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 36,
              ...sans,
              fontWeight: 900,
              fontSize: 46,
              color: C.ink,
              opacity: pop(f, fps, at(fps, 210)),
            }}
          >
            <span>Total</span>
            <span style={{color: C.neon}}>35.00</span>
          </div>
          <div style={{display: 'flex', gap: 18, marginTop: 42}}>
            <div
              style={{
                flex: 1,
                height: 92,
                borderRadius: 20,
                background: C.neon,
                color: C.bg,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                ...sans,
                fontWeight: 900,
                fontSize: 32,
              }}
            >
              BAYAR
            </div>
            <div
              style={{
                width: 150,
                height: 92,
                borderRadius: 20,
                border: '3px solid ' + C.line,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                ...mono,
                fontSize: 28,
                color: C.muted,
              }}
            >
              CLEAR
            </div>
          </div>
        </div>
      </div>

      <Caption text={text} dur={duration} />
    </>
  );
};

/* ------------------------------ Scene 4 ------------------------------ */
export const Scene4Tradeoff: React.FC<SceneViewProps> = ({title, text, duration, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p1 = ease(f, at(fps, 22), at(fps, 54));
  const p2 = ease(f, at(fps, 76), at(fps, 110));

  return (
    <>
      <Bg />
      <Pill text="BISA CEPAT PROTOTIPE" y={180} p={pop(f, fps, at(fps, 0))} />
      <Title
        lines={['CEPAT PROTOTIPE,', 'TETAP CEK KODE!']}
        y={300}
        size={76}
        p={pop(f, fps, at(fps, 6))}
      />
      <Underline y={490} p={ease(f, at(fps, 18), at(fps, 38))} />

      <Card
        x={110}
        y={580}
        w={860}
        h={240}
        p={p1}
        shiftX={(1 - p1) * -900}
      >
        <div style={{display: 'flex', gap: 26, alignItems: 'flex-start'}}>
          <div style={{...sans, fontSize: 82, color: C.neon, lineHeight: 1}}>⚡</div>
          <div>
            <div style={{...sans, fontWeight: 900, fontSize: 40, color: C.ink}}>
              + Cepat untuk ide & alat bantu
            </div>
            <div style={{...sans, fontSize: 30, color: C.muted, marginTop: 12}}>
              prototipe jadi dalam hitungan menit
            </div>
          </div>
        </div>
      </Card>

      <Card
        x={110}
        y={860}
        w={860}
        h={280}
        p={p2}
        shiftX={(1 - p2) * 900}
        accent={C.warn}
      >
        <div style={{display: 'flex', gap: 26, alignItems: 'flex-start'}}>
          <div style={{...sans, fontWeight: 900, fontSize: 82, color: C.warn, lineHeight: 1}}>
            !
          </div>
          <div>
            <div style={{...sans, fontWeight: 900, fontSize: 40, color: C.ink}}>
              Wajib cek untuk produksi & data sensitif
            </div>
            <div style={{...sans, fontSize: 30, color: C.muted, marginTop: 12}}>
              AI bisa salah — tetap review kode
            </div>
          </div>
        </div>
      </Card>

      <div
        style={{
          position: 'absolute',
          left: W / 2,
          top: 1210,
          translate: '-50% 0',
          scale: pop(f, fps, at(fps, 150)),
          opacity: pop(f, fps, at(fps, 150)),
          padding: '20px 44px',
          border: '4px solid ' + C.warn,
          borderRadius: 60,
          color: C.warn,
          ...mono,
          fontSize: 28,
          boxShadow: '0 0 34px ' + C.warn + '44',
          whiteSpace: 'nowrap',
        }}
      >
        CAUTION · REVIEW KODE SEBELUM LIVE
      </div>

      <Caption text={text} dur={duration} />
    </>
  );
};

/* ------------------------------ Scene 5 ------------------------------ */
export const Scene5Outro: React.FC<SceneViewProps> = ({title, text, duration, style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const panel = ease(f, at(fps, 20), at(fps, 50));
  const pulse = 1 + Math.sin(f * 0.22) * 0.035;

  return (
    <>
      <Bg />
      <Pill text="TAMPILKAN KOMENTAR" y={200} p={pop(f, fps, at(fps, 0))} />
      <Title
        lines={titleLines(title)}
        y={330}
        size={86}
        p={pop(f, fps, at(fps, 6))}
      />
      <Underline y={650} p={ease(f, at(fps, 18), at(fps, 40))} />
      {style === 'pixel' ? (
        <PixelFx name="confetti" time={f / fps - 0.8} x={300} y={260} scale={2.4} />
      ) : null}
      {style === 'pixel' ? (
        <PixelFx
          name="crt-off"
          time={f / fps - Math.max(0, duration - 2)}
          x={0}
          y={660}
          scale={3.4}
        />
      ) : null}

      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 740,
          width: 860,
          height: 640,
          opacity: panel,
          translate: '0 ' + (1 - panel) * 46 + 'px',
          background: C.card,
          border: '4px solid ' + C.neon,
          borderRadius: 30,
          boxSizing: 'border-box',
          padding: 40,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 30,
            top: 22,
            padding: '6px 18px',
            background: C.bg,
            borderRadius: 12,
          }}
        >
          <Tag x={0} y={0} text="KOMENTAR" color={C.neon} />
        </div>
        <div
          style={{
            marginTop: 70,
            height: 130,
            borderRadius: 24,
            border: '3px solid ' + C.line,
            background: C.dark,
            display: 'flex',
            alignItems: 'center',
            padding: '0 34px',
            ...sans,
            fontSize: 32,
            color: C.muted,
          }}
        >
          Tulis di kolom komentar...
          <span
            style={{
              width: 4,
              height: 40,
              background: C.neon,
              marginLeft: 8,
              opacity: Math.sin(f * 0.3) > 0 ? 1 : 0,
            }}
          />
        </div>
        <div
          style={{
            marginTop: 28,
            height: 96,
            borderRadius: 24,
            background: C.neon,
            color: C.bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            ...sans,
            fontWeight: 900,
            fontSize: 36,
            scale: pulse,
            boxShadow: '0 0 34px ' + C.neon + '55',
          }}
        >
          KIRIM ↓
        </div>
        <div style={{marginTop: 32, display: 'flex', flexDirection: 'column', gap: 16}}>
          {['"Bikin aplikasi catatan!"', '"Dashboard keuangan dong"'].map((c, i) => (
            <div
              key={c}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                opacity: ease(f, at(fps, 70) + i * at(fps, 14), at(fps, 88) + i * at(fps, 14)),
              }}
            >
              <div
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: '50%',
                  background: i === 0 ? C.line : C.neon,
                }}
              />
              <span style={{...sans, fontSize: 27, color: C.ink}}>{c}</span>
            </div>
          ))}
        </div>
      </div>

      <Caption text={text} dur={duration} />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: C.bg,
          opacity: ease(f, at(fps, 192), at(fps, 210)),
        }}
      />
    </>
  );
};
