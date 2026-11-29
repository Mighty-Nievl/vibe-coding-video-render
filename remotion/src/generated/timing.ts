export type VoiceoverCue = {
  start: number;
  duration: number;
  text: string;
  id?: string;
  durationInFrames?: number;
};

/** Di-generate oleh make_remotion_voice.py saat workflow render. */
export const VOICEOVER_TIMING: VoiceoverCue[] = [];
