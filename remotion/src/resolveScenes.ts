import type {
  CenterPropState,
  LeftActorAction,
  RightActor,
  UniversalScene,
} from '../types/scene';
import {VOICEOVER_TIMING} from './generated/timing';
import {splitText, type VideoProps} from './props';
import {FPS} from './theme';

export const SCENE_PADDING_FRAMES = 12;

type BaseScene = {
  id?: string;
  narration: string;
  captionText?: string;
  durationInFrames: number;
  badgeText?: string;
  leftActor?: UniversalScene['leftActor'];
  rightActor?: UniversalScene['rightActor'];
  centerProp?: UniversalScene['centerProp'];
  setting?: UniversalScene['setting'];
  basis?: string;
  referenceMediaUrl?: string;
  legacyLeftAction?: LeftActorAction;
  legacyRightActor?: RightActor;
  legacyCenterState?: CenterPropState;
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
    return {id: `scene-${i}`, narration: text, durationInFrames: frames};
  });
}

const centerFromState = (state?: CenterPropState): UniversalScene['centerProp'] => {
  if (!state) return undefined;
  if (state === 'full_tree' || state === 'deep_roots') return {type: 'plant_stage_3'};
  if (state === 'root_sprout') return {type: 'plant_stage_2'};
  return {type: 'plant_stage_1'};
};

const actionFromLegacy = (action?: LeftActorAction): UniversalScene['leftActor'] => {
  if (!action) return undefined;
  const mapped = action === 'watering' ? 'working' : action;
  return {avatar: 'elder', action: mapped};
};

const rightFromLegacy = (actor?: RightActor): UniversalScene['rightActor'] =>
  actor && (actor.visible || actor.calloutText)
    ? {
      avatar: 'neighbor',
      action: actor.expression === 'laughing' ? 'laughing' : 'idle',
      speech: actor.calloutText,
    }
    : undefined;

/** Semua input (baru atau lama) menjadi UniversalScene[] yang frame-akurat. */
export function resolveScenes(props: VideoProps): UniversalScene[] {
  const supplied: any[] = Array.isArray(props.scenes) ? (props.scenes as any[]) : [];
  let base: BaseScene[];

  if (supplied.length) {
    base = supplied.map((s, i) => {
      const narration = String(s?.narration ?? s?.text ?? '');
      let frames = Number(s?.durationInFrames);
      if (!Number.isFinite(frames) || frames <= 0) {
        const seconds = Number(s?.duration);
        frames = Number.isFinite(seconds) && seconds > 0
          ? Math.round(seconds * FPS)
          : Math.round((props.duration / Math.max(1, supplied.length)) * FPS);
      }
      return {
        id: s?.id ? String(s.id) : `scene-${i}`,
        narration,
        captionText: s?.captionText,
        durationInFrames: frames,
        badgeText: s?.badgeText,
        leftActor: s?.leftActor,
        rightActor: s?.rightActor,
        centerProp: s?.centerProp,
        setting: s?.setting,
        basis: s?.basis,
        referenceMediaUrl: s?.referenceMediaUrl,
        legacyLeftAction: s?.leftActorAction,
        legacyRightActor: s?.rightActorLegacy ?? s?.rightActor,
        legacyCenterState: s?.centerPropState,
      };
    });
  } else if (VOICEOVER_TIMING.length) {
    base = VOICEOVER_TIMING.map((cue, i) => ({
      id: cue.id || `voice-${i}`,
      narration: cue.text,
      durationInFrames: cue.durationInFrames
        ? Math.round(cue.durationInFrames)
        : Math.round(cue.duration * FPS) + SCENE_PADDING_FRAMES,
    }));
  } else {
    base = fromNaskah(props);
  }

  return base.map((scene, i) => ({
    id: scene.id || `scene-${i}`,
    durationInFrames: Math.max(1, Math.round(scene.durationInFrames)),
    narration: scene.narration,
    captionText: scene.captionText,
    badgeText: scene.badgeText,
    leftActor: scene.leftActor ?? actionFromLegacy(scene.legacyLeftAction),
    rightActor: scene.rightActor ?? rightFromLegacy(scene.legacyRightActor),
    centerProp: scene.centerProp ?? centerFromState(scene.legacyCenterState),
    setting: scene.setting,
    basis: scene.basis,
    referenceMediaUrl: scene.referenceMediaUrl,
  }));
}

export function sceneStarts(scenes: UniversalScene[]): number[] {
  const starts: number[] = [];
  let cursor = 0;
  for (const scene of scenes) {
    starts.push(cursor);
    cursor += Math.max(1, scene.durationInFrames);
  }
  return starts;
}
