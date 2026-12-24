import type { AlignmentResult, BodyAnchors } from './types';

/**
 * Guide-frame alignment: the customer moves the phone closer or farther
 * until face, shoulders and neck sit inside the frame. Only then is the
 * ornament placed — no recommendations, no face-shape analysis.
 *
 * Target: shoulders span roughly 45–70% of frame width, nose near centre.
 */
export function evaluateAlignment(anchors: BodyAnchors): AlignmentResult {
  const { nose, leftShoulder, rightShoulder } = anchors;
  if (!leftShoulder || !rightShoulder) {
    return {
      state: 'no-person',
      prompt: 'Position your face, shoulders and neck inside the frame',
      score: 0,
    };
  }

  const shoulderSpan = Math.abs(rightShoulder.x - leftShoulder.x);
  const centreX = (leftShoulder.x + rightShoulder.x) / 2;
  const tilt = Math.abs(leftShoulder.y - rightShoulder.y);

  if (shoulderSpan < 0.42) {
    return { state: 'move-closer', prompt: 'Move the phone a little closer', score: 0.4 };
  }
  if (shoulderSpan > 0.78) {
    return { state: 'move-farther', prompt: 'Move the phone a little farther away', score: 0.4 };
  }
  if (Math.abs(centreX - 0.5) > 0.12 || (nose && Math.abs(nose.x - 0.5) > 0.16)) {
    return { state: 'centre-yourself', prompt: 'Centre yourself in the frame', score: 0.6 };
  }
  if (tilt > 0.06) {
    return { state: 'straighten', prompt: 'Keep your shoulders level', score: 0.75 };
  }
  return { state: 'aligned', prompt: 'Perfect — hold still', score: 1 };
}
