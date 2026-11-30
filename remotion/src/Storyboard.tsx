import {Audio} from '@remotion/media';
import React from 'react';
import {Series, staticFile, useVideoConfig} from 'remotion';
import {CartoonStory} from './CartoonStory';
import {Fonts} from './Fonts';
import {styleFilter, VideoProps} from './props';
import {resolveScenes} from './resolveScenes';
import {
  Scene1Hook,
  Scene2Concept,
  Scene3Iteration,
  Scene4Tradeoff,
  Scene5Outro,
} from './scenes';
import {FPS, H, W} from './theme';
import {Progress} from './ui';

const COMPONENTS = [
  Scene1Hook,
  Scene2Concept,
  Scene3Iteration,
  Scene4Tradeoff,
  Scene5Outro,
];

export const Storyboard: React.FC<VideoProps> = (props) => {
  const scenes = resolveScenes(props);
  const filter = styleFilter(props.style);
  const {width, height} = useVideoConfig();
  const scale = Math.min(width / W, height / H);
  const left = (width - W * scale) / 2;
  const top = (height - H * scale) / 2;

  return (
    <div style={{position: 'absolute', inset: 0, background: '#0d1f1a', filter}}>
      <Fonts />
      <Audio src={staticFile('voiceover.mp3')} />
      <div
        style={{
          position: 'absolute',
          left,
          top,
          width: W,
          height: H,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
      >
        {props.template === 'cartoon' ? (
          <CartoonStory {...props} />
        ) : (
          <Series>
            {scenes.map((scene, i) => {
              const Scene = COMPONENTS[i % COMPONENTS.length];
              return (
                <Series.Sequence
                  key={`scene-${i}`}
                  durationInFrames={Math.max(1, scene.durationInFrames)}
                >
                  <Scene
                    title={props.title}
                    text={scene.captionText || scene.narration}
                    duration={scene.durationInFrames / FPS}
                    style={props.style}
                  />
                </Series.Sequence>
              );
            })}
          </Series>
        )}
        {props.template !== 'cartoon' ? <Progress /> : null}
        {props.style === 'pixel' ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background:
                'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0 3px, rgba(0,0,0,0.16) 3px 4px)',
              opacity: 0.38,
            }}
          />
        ) : null}
      </div>
    </div>
  );
};
