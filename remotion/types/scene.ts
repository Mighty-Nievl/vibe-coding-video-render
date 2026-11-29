export type LeftActorAction = 'idle' | 'watering' | 'pointing';
export type CenterPropState = 'seed_only' | 'root_sprout' | 'deep_roots' | 'full_tree';

export type RightActor = {
  visible: boolean;
  expression: 'neutral' | 'laughing';
  calloutText?: string;
};

/** Kontrak eksplisit tiap adegan. Frame adalah satu-satunya satuan durasi. */
export type SceneSpec = {
  durationInFrames: number;
  narration: string;
  badgeText?: string;
  leftActorAction?: LeftActorAction;
  rightActor?: RightActor;
  centerPropState: CenterPropState;
  referenceMediaUrl?: string;
};

/** Kompatibilitas dengan props lama yang memakai {text, duration} detik. */
export type LegacyScene = {
  text?: string;
  duration?: number;
  durationInFrames?: number;
  narration?: string;
  badgeText?: string;
  leftActorAction?: LeftActorAction;
  rightActor?: RightActor;
  centerPropState?: CenterPropState;
  referenceMediaUrl?: string;
};
