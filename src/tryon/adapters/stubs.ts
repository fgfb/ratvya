import type { OrnamentAdapter, Placement } from '../types';

/**
 * Future category adapters. Declared now so the engine, asset schema and
 * e-store plug-in interface are category-agnostic from day one.
 * Each becomes real by implementing computePlacement + its renderer:
 * - earrings:    earlobe anchors from face landmarks, drop in mm
 * - nose pin:    nostril anchor from face landmarks, stud size in mm
 * - finger ring: finger joints from hand landmarks, inner diameter in mm
 * - golden belt: waist anchors from hip landmarks, belt length in cm
 */
const notImplemented = (): Placement => ({
  points: {},
  pxPerCm: 0,
  rotationRad: 0,
  visible: false,
});

export const earringsAdapter: OrnamentAdapter = {
  category: 'earrings',
  anchorDescription: 'earlobes',
  guidePrompt: 'Fit your face inside the frame, hair behind your ears',
  implemented: false,
  computePlacement: notImplemented,
};

export const nosePinAdapter: OrnamentAdapter = {
  category: 'nose-pin',
  anchorDescription: 'nostril',
  guidePrompt: 'Bring your face closer, centred in the frame',
  implemented: false,
  computePlacement: notImplemented,
};

export const fingerRingAdapter: OrnamentAdapter = {
  category: 'finger-ring',
  anchorDescription: 'finger',
  guidePrompt: 'Hold your hand up inside the frame, palm facing you',
  implemented: false,
  computePlacement: notImplemented,
};

export const goldenBeltAdapter: OrnamentAdapter = {
  category: 'golden-belt',
  anchorDescription: 'waist',
  guidePrompt: 'Step back so your waist fits inside the frame',
  implemented: false,
  computePlacement: notImplemented,
};
