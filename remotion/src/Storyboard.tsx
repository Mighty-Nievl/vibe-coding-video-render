import React from 'react';
import {Audio} from '@remotion/media';
import {Sequence, staticFile} from 'remotion';
import {Fonts} from './Fonts';
import {
  Scene1Hook,
  Scene2Concept,
  Scene3Iteration,
  Scene4Tradeoff,
  Scene5Outro,
} from './scenes';
import {Progress} from './ui';
import {SCENES} from './theme';

const COMPONENTS = [
  Scene1Hook,
  Scene2Concept,
  Scene3Iteration,
  Scene4Tradeoff,
  Scene5Outro,
];

export const Storyboard: React.FC = () => (
  <>
    <Fonts />
    <Audio src={staticFile('voiceover.mp3')} />
    {SCENES.map((scene, i) => {
      const Scene = COMPONENTS[i];
      return (
        <Sequence key={i} from={scene.from} durationInFrames={scene.dur}>
          <Scene />
        </Sequence>
      );
    })}
    <Progress />
  </>
);
