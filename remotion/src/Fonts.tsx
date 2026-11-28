import React from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';

export const Fonts: React.FC = () => {
  const [handle] = React.useState(() => delayRender('memuat font'));

  React.useEffect(() => {
    Promise.all([
      document.fonts.load('900 92px Inter'),
      document.fonts.load('400 28px JBM'),
    ]).then(() => continueRender(handle));
  }, [handle]);

  return (
    <style>{`
      @font-face {
        font-family: Inter;
        src: url('${staticFile('fonts/Inter-700.woff2')}') format('woff2');
        font-weight: 100 900;
      }
      @font-face {
        font-family: JBM;
        src: url('${staticFile('fonts/JetBrainsMono-400.woff2')}') format('woff2');
        font-weight: 400;
      }
    `}</style>
  );
};
