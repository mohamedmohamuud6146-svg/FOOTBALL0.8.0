import { describe, expect, it } from 'vitest';
import { ANIMATIONS, POSITIONS, getAnimationMeta, getAnimationsByPosition, getPositionMeta } from '../engine/catalog';
import { buildThreeAnimationClip, evaluate3DAnimation } from '../engine3d/animations3d';

describe('3D Football Animation Bundle (5 Positions, 28 Motions, GK #1 #0891B2)', () => {
  it('defines all 5 positions with GK defaulting to kit #1, #0891B2, and gk_dive_high', () => {
    expect(POSITIONS.map((p) => p.id)).toEqual(['GK', 'DF', 'MF', 'WG', 'ST']);
    const gk = getPositionMeta('GK');
    expect(gk.defaultKit.number).toBe(1);
    expect(gk.defaultKit.jersey).toBe('#0891B2');
    expect(gk.defaultAnimation).toBe('gk_dive_high');
  });

  it('registers all 28 unique motions across the 5 positions', () => {
    expect(ANIMATIONS.length).toBe(28);
    const ids = new Set(ANIMATIONS.map((a) => a.id));
    expect(ids.size).toBe(28);

    for (const pos of POSITIONS) {
      expect(getAnimationsByPosition(pos.id).length).toBeGreaterThanOrEqual(5);
    }

    const gkHigh = getAnimationMeta('gk_dive_high');
    expect(gkHigh.nameAr).toContain('تصدي طائر علوي');
    expect(gkHigh.position).toBe('GK');
    expect(gkHigh.usesGoal).toBe(true);
  });

  it('evaluates finite 3D frames across t=0..1 for all 28 animations', () => {
    for (const anim of ANIMATIONS) {
      for (const t of [0, 0.25, 0.46, 0.76, 1.0]) {
        const frame = evaluate3DAnimation(anim.id, t);
        for (const n of frame.pose.rootPos) expect(Number.isFinite(n)).toBe(true);
        for (const n of frame.pose.rootRot) expect(Number.isFinite(n)).toBe(true);
        for (const n of frame.ball.pos) expect(Number.isFinite(n)).toBe(true);
      }
    }
  });

  it('executes peak upper-corner dive extension on gk_dive_high and exports THREE.AnimationClip', () => {
    const start = evaluate3DAnimation('gk_dive_high', 0);
    const peak = evaluate3DAnimation('gk_dive_high', 0.46);
    const peakPhase = evaluate3DAnimation('gk_dive_high', 0.47);
    expect(peak.pose.rootPos[1]).toBeGreaterThan(start.pose.rootPos[1] + 0.5);
    expect(peak.pose.rootRot[2]).toBeGreaterThan(1.2);
    expect(peak.ball.pos[1]).toBeGreaterThan(1.8);
    expect(peakPhase.phaseLabel).toContain('طيران وامتداد');

    const clip = buildThreeAnimationClip('gk_dive_high');
    expect(clip.name).toBe('gk_dive_high');
    expect(clip.tracks.length).toBe(19);
  });
});
