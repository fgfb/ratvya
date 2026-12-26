import type {
  BodyAnchors,
  FrameSize,
  OrnamentAdapter,
  OrnamentAsset,
  Placement,
} from '../types';

/**
 * Necklace adapter (Phase 1 — the only implemented category).
 *
 * Placement maths:
 * - Neck sides sit just inside the shoulder points.
 * - Scale comes from shoulder span, using ~40 cm as a typical adult
 *   shoulder width, giving pixels-per-cm at the customer's distance.
 * - Chain drop derives from the real chain length: a worn necklace
 *   hangs roughly (chainLength / 2 − neckHalfWidth) below the neck base.
 * - Pendant is drawn at its true millimetre size at that scale.
 *
 * Coordinates returned are display pixels for a mirrored selfie view.
 */
const TYPICAL_SHOULDER_WIDTH_CM = 40;
const NECK_HALF_WIDTH_CM = 6;

export const necklaceAdapter: OrnamentAdapter = {
  category: 'necklace',
  anchorDescription: 'neck and upper chest',
  guidePrompt: 'Fit your face, shoulders and neck inside the frame',
  implemented: true,

  computePlacement(
    asset: OrnamentAsset,
    anchors: BodyAnchors,
    frame: FrameSize,
  ): Placement {
    const { leftShoulder, rightShoulder } = anchors;
    if (!leftShoulder || !rightShoulder) {
      return { points: {}, pxPerCm: 0, rotationRad: 0, visible: false };
    }

    // Mirror x for selfie display.
    const mirror = (x: number) => (1 - x) * frame.width;
    const ls = { x: mirror(leftShoulder.x), y: leftShoulder.y * frame.height };
    const rs = { x: mirror(rightShoulder.x), y: rightShoulder.y * frame.height };

    const shoulderSpanPx = Math.abs(rs.x - ls.x);
    const pxPerCm = shoulderSpanPx / TYPICAL_SHOULDER_WIDTH_CM;

    const neckCentre = { x: (ls.x + rs.x) / 2, y: (ls.y + rs.y) / 2 };
    const neckHalfPx = NECK_HALF_WIDTH_CM * pxPerCm;
    const tilt = Math.atan2(rs.y - ls.y, rs.x - ls.x);

    // Placement only: the jewellery's size and shape are never changed.
    // The whole piece is anchored higher, with its top ends tucked at
    // the sides of the neck, so it sits on the neck/collarbone area
    // instead of floating lower on the chest.
    const neckBaseY = neckCentre.y - 2.5 * pxPerCm;
    const leftNeck = {
      x: neckCentre.x - neckHalfPx,
      y: neckBaseY - Math.sin(tilt) * neckHalfPx,
    };
    const rightNeck = {
      x: neckCentre.x + neckHalfPx,
      y: neckBaseY + Math.sin(tilt) * neckHalfPx,
    };

    const chainLengthCm = asset.dimensions.chainLengthCm ?? 45;
    const dropCm = Math.max(4, chainLengthCm / 2 - NECK_HALF_WIDTH_CM);
    const pendantCentre = {
      x: neckCentre.x,
      y: neckBaseY + dropCm * pxPerCm,
    };

    return {
      points: { leftNeck, rightNeck, neckCentre, pendantCentre },
      pxPerCm,
      rotationRad: tilt,
      visible: true,
    };
  },
};
