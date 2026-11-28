import {loadFont} from '@remotion/fonts';
import React from 'react';
import {staticFile, useDelayRender} from 'remotion';

export const Fonts: React.FC = () => {
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [handle] = React.useState(() => delayRender('memuat font'));

  React.useEffect(() => {
    Promise.all([
      loadFont({
        family: 'Inter',
        url: staticFile('fonts/Inter-700.woff2'),
        weight: '700 900',
      }),
      loadFont({
        family: 'JBM',
        url: staticFile('fonts/JetBrainsMono-400.woff2'),
        weight: '400',
      }),
    ])
      .then(() => continueRender(handle))
      .catch((error) => cancelRender(error));
  }, [handle, continueRender, cancelRender]);

  return null;
};
