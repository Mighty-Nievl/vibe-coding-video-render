import React from 'react';
import {Composition} from 'remotion';
import {Storyboard} from './Storyboard';
import {DURATION, FPS, H, W} from './theme';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Storyboard"
    component={Storyboard}
    durationInFrames={DURATION}
    fps={FPS}
    width={W}
    height={H}
  />
);
