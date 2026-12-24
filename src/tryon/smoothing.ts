import type { Placement } from './types';

/** Exponential smoothing so the ornament glides instead of jittering. */
export class PlacementSmoother {
  private current: Placement | null = null;

  constructor(private readonly alpha = 0.35) {}

  reset(): void {
    this.current = null;
  }

  smooth(next: Placement): Placement {
    if (!this.current || !next.visible) {
      this.current = next;
      return next;
    }
    const a = this.alpha;
    const points: Placement['points'] = {};
    for (const [key, p] of Object.entries(next.points)) {
      const prev = this.current.points[key] ?? p;
      points[key] = {
        x: prev.x + (p.x - prev.x) * a,
        y: prev.y + (p.y - prev.y) * a,
      };
    }
    const smoothed: Placement = {
      points,
      pxPerCm: this.current.pxPerCm + (next.pxPerCm - this.current.pxPerCm) * a,
      rotationRad:
        this.current.rotationRad + (next.rotationRad - this.current.rotationRad) * a,
      visible: next.visible,
    };
    this.current = smoothed;
    return smoothed;
  }
}
