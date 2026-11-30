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

export type UniversalLeftAvatar = 'elder' | 'person' | 'fox' | 'robot' | 'none';
export type UniversalLeftAction = 'idle' | 'working' | 'pointing' | 'sad';
export type UniversalRightAvatar = 'neighbor' | 'person' | 'turtle' | 'boss' | 'none';
export type UniversalRightAction = 'idle' | 'laughing' | 'cheering';
export type UniversalCenterPropType =
  | 'none'
  | 'plant_stage_1'
  | 'plant_stage_2'
  | 'plant_stage_3'
  | 'chart_up'
  | 'trophy'
  | 'custom_image';

/** Makhluk bebas dari LLM — renderer generik, tanpa daftar karakter hardcoded. */
export type CharacterTraits = {
  name?: string;
  body?: 'round' | 'slim' | 'tall' | 'small' | 'wide';
  ears?: 'pointed' | 'long' | 'round' | 'none';
  tail?: 'long' | 'short' | 'none';
  horn?: boolean;
  coat?: string;
  accent?: string;
  marking?: 'spots' | 'stripes' | 'none';
};

/** Objek/latar bebas dari LLM — renderer generik, tanpa daftar prop hardcoded. */
export type PropTraits = {
  kind?: string;
  name?: string;
  shape?: 'round' | 'tall' | 'wide' | 'flat' | 'triangle';
  color?: string;
  accent?: string;
  size?: 'small' | 'medium' | 'large';
  bars?: {label: string; value: number}[];
};

export type SettingTraits = {
  kind?: string;
  top?: string;
  bottom?: string;
};

/** Kontrak cerita umum: tidak terikat pada cerita bambu/kucing. */
export type UniversalScene = {
  id: string;
  durationInFrames: number;
  narration: string;
  /** Versi pendek untuk subtitle; narration tetap utuh untuk voiceover. */
  captionText?: string;
  badgeText?: string;
  leftActor?: {
    avatar: UniversalLeftAvatar;
    action: UniversalLeftAction;
    speech?: string;
    character?: CharacterTraits;
  };
  rightActor?: {
    avatar: UniversalRightAvatar;
    action: UniversalRightAction;
    speech?: string;
    character?: CharacterTraits;
  };
  centerProp?: {
    type: UniversalCenterPropType;
    imageUrl?: string;
    label?: string;
    traits?: PropTraits;
  };
  setting?: SettingTraits;
  /** Kriteria/dasar penjelasan, terutama untuk pertanyaan "mana yang terbaik". */
  basis?: string;
  referenceMediaUrl?: string;
};
