/**
 * Slot koordinat baku untuk kanvas 1080x1920.
 * Semua komponen visual wajib menghitung posisi dari konstanta ini.
 */
export const GROUND_Y = 1220;
export const LEFT_ACTOR_X = 280;
export const CENTER_PROP_X = 540;
export const RIGHT_ACTOR_X = 800;

export const PIP_SLOT = {
  x: 740,
  y: 120,
  width: 280,
  height: 420,
} as const;

export const SUBTITLE_SAFE_Y = 1580;

/* Turunan resmi dari anchor di atas — bukan angka piksel bebas di komponen. */
export const ACTOR_FOOT_OFFSET = 168;
export const ACTOR_STAND_Y = GROUND_Y - ACTOR_FOOT_OFFSET;
export const RIGHT_ACTOR_HEAD_OFFSET_Y = -108;
export const RIGHT_ACTOR_HEAD_Y = ACTOR_STAND_Y + RIGHT_ACTOR_HEAD_OFFSET_Y;
export const SPEECH_BUBBLE_OFFSET_Y = -80;
export const SPEECH_BUBBLE_Y = RIGHT_ACTOR_HEAD_Y + SPEECH_BUBBLE_OFFSET_Y;
export const LEFT_ACTOR_SHOULDER = {x: 70, y: -20} as const;
export const RIGHT_ACTOR_SHOULDER = {x: -64, y: -20} as const;
export const CENTER_PROP_Y = GROUND_Y + 180;
export const WATER_SOURCE = {x: LEFT_ACTOR_X + 300, y: GROUND_Y - 160} as const;
export const WATER_TARGET = {x: CENTER_PROP_X, y: GROUND_Y + 110} as const;
export const SUBTITLE_HEIGHT = 260;
