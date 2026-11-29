import type {
  CenterPropState,
  LeftActorAction,
  RightActor,
  SceneSpec,
} from '../types/scene';
import {VOICEOVER_TIMING} from './generated/timing';
import {splitText, type VideoProps} from './props';
import {FPS} from './theme';

export const SCENE_PADDING_FRAMES = 12;

type BaseScene = {
  narration: string;
  durationInFrames: number;
  badgeText?: string;
  leftActorAction?: LeftActorAction;
  rightActor?: RightActor;
  centerPropState?: CenterPropState;
  referenceMediaUrl?: string;
};

function fromNaskah(props: VideoProps): BaseScene[] {
  const count = props.template === 'showcase' ? 3 : 5;
  const texts = splitText(props.naskah, count);
  const total = Math.max(1, Math.round(props.duration * FPS));
  const weights = texts.map((t) => Math.max(1, t.length));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  let used = 0;
  return texts.map((text, i) => {
    const frames = i === texts.length - 1
      ? Math.max(1, total - used)
      : Math.max(1, Math.round((weights[i] / sum) * total));
    used += frames;
    return {narration: text, durationInFrames: frames};
  });
}

/** Scene lama {text,duration} tetap bisa diputar; frame adalah satu-satunya hasil akhir. */
export function resolveScenes(props: VideoProps): SceneSpec[] {
  const supplied: any[] = Array.isArray(props.scenes) ? (props.scenes as any[]) : [];
  let base: BaseScene[];

  if (supplied.length) {
    base = supplied.map((s) => {
      const narration = String(s?.narration ?? s?.text ?? '');
      let frames = Number(s?.durationInFrames);
      if (!Number.isFinite(frames) || frames <= 0) {
        const seconds = Number(s?.duration);
        frames = Number.isFinite(seconds) && seconds > 0
          ? Math.round(seconds * FPS)
          : Math.round((props.duration / Math.max(1, supplied.length)) * FPS);
      }
      return {...s, narration, durationInFrames: frames};
    });
  } else if (VOICEOVER_TIMING.length) {
    base = VOICEOVER_TIMING.map((cue) => ({
      narration: cue.text,
      durationInFrames: Math.round(cue.duration * FPS) + SCENE_PADDING_FRAMES,
    }));
  } else {
    base = fromNaskah(props);
  }

  return base.map((scene) => ({
    durationInFrames: Math.max(1, Math.round(scene.durationInFrames)),
    narration: scene.narration,
    badgeText: scene.badgeText,
    leftActorAction: (scene.leftActorAction ?? 'idle') as LeftActorAction,
    rightActor: scene.rightActor,
    centerPropState: (scene.centerPropState ?? 'seed_only') as CenterPropState,
    referenceMediaUrl: scene.referenceMediaUrl,
  }));
}

export function sceneStarts(scenes: SceneSpec[]): number[] {
  const starts: number[] = [];
  let cursor = 0;
  for (const scene of scenes) {
    starts.push(cursor);
    cursor += Math.max(1, scene.durationInFrames);
  }
  return starts;
}
