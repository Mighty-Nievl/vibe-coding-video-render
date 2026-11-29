export type ThemeName = 'pastel-kids' | 'dark-cyber' | 'minimal-clean' | 'pixel';

export type Theme = {
  bgColor: string;
  groundColor: string;
  textColor: string;
  accentColor: string;
  subtitleBg: string;
  subtitleTextColor: string;
  fontFamily: 'Inter' | 'JetBrainsMono';
  usePixelFx: boolean;
};

export const THEMES: Record<ThemeName, Theme> = {
  'pastel-kids': {
    bgColor: '#fdf1e3',
    groundColor: '#b8dc8c',
    textColor: '#3b2b24',
    accentColor: '#f28f6b',
    subtitleBg: 'rgba(59, 43, 36, 0.88)',
    subtitleTextColor: '#fff7ed',
    fontFamily: 'Inter',
    usePixelFx: false,
  },
  'dark-cyber': {
    bgColor: '#0a1020',
    groundColor: '#152643',
    textColor: '#e8f4ff',
    accentColor: '#39e6ff',
    subtitleBg: 'rgba(5, 10, 24, 0.92)',
    subtitleTextColor: '#e8f4ff',
    fontFamily: 'JetBrainsMono',
    usePixelFx: false,
  },
  'minimal-clean': {
    bgColor: '#f7f8fa',
    groundColor: '#e3e8ee',
    textColor: '#1f2933',
    accentColor: '#2f6feb',
    subtitleBg: 'rgba(31, 41, 51, 0.9)',
    subtitleTextColor: '#f7f8fa',
    fontFamily: 'Inter',
    usePixelFx: false,
  },
  pixel: {
    bgColor: '#1b1c2b',
    groundColor: '#3b4a6b',
    textColor: '#f6f2d6',
    accentColor: '#ffd166',
    subtitleBg: 'rgba(12, 14, 24, 0.95)',
    subtitleTextColor: '#f6f2d6',
    fontFamily: 'JetBrainsMono',
    usePixelFx: true,
  },
};

/** Gaya lama dipetakan ke tema baru supaya tidak semua jadi minimal-clean. */
const LEGACY_THEME: Record<string, ThemeName> = {
  cinematic: 'dark-cyber',
  minimal: 'minimal-clean',
  tech: 'dark-cyber',
  story: 'pastel-kids',
  pixel: 'pixel',
};

export const themeOf = (style?: string): Theme => {
  const key = (style && style in THEMES ? style : LEGACY_THEME[style || ''] || 'minimal-clean') as ThemeName;
  return THEMES[key];
};
