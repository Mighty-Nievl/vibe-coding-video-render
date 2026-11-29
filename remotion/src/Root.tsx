import React from 'react';
import {CalculateMetadataFunction, Composition} from 'remotion';
import {clampDuration, defaultProps, dimensionsOf, VideoProps} from './props';
import {Storyboard} from './Storyboard';
import {FPS} from './theme';

const calculateMetadata: CalculateMetadataFunction<VideoProps> = ({props}) => {
  const [width, height] = dimensionsOf(props.aspect);
  return {
    width,
    height,
    durationInFrames: clampDuration(props.duration) * FPS,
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
