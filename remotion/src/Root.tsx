import React from 'react';
import {CalculateMetadataFunction, Composition} from 'remotion';
import {defaultProps, dimensionsOf, VideoProps} from './props';
import {resolveScenes} from './resolveScenes';
import {Storyboard} from './Storyboard';
import {FPS} from './theme';

const calculateMetadata: CalculateMetadataFunction<VideoProps> = ({props}) => {
  const [width, height] = dimensionsOf(props.aspect);
  const scenes = resolveScenes(props);
  const durationInFrames = scenes.reduce(
    (total, scene) => total + Math.max(1, scene.durationInFrames),
    0,
  );
  return {
    width,
    height,
    durationInFrames,
    fps: FPS,
    props,
  };
};

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Storyboard"
    component={Storyboard}
    defaultProps={defaultProps}
    calculateMetadata={calculateMetadata}
  />
);
