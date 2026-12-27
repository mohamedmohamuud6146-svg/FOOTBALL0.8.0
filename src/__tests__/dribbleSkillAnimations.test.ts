import { describe, expect, it } from 'vitest';
import {
  ALL_ANIMATION_STATES,
  computeDynamicBlendSpeed,
  computeTargetPoseForState,
  createNeutralPose,
  evaluateAnimationState,
  pollAnimationEvents,
  type AnimationContext,
  type AnimationStateId,
} from '../game/animationSystem';
import { getAnimationClipMeta } from '../game/animationLibrary';
import {
  ALL_DRIBBLE_SKILL_ANIMS,
  DRIBBLE_SKILL_LIBRARY,
  getDribbleSkillPhaseLabel,
  mapAnimationStateToDribbleSkillId,
  sampleDribbleSkillBallOffset,
  sampleDribbleSkillPose,
} from '../game/dribbleSkillAnimations';
import {
  BINDABLE_MATCH_STATES,
  configurePreviewContextForState,
  createSamplePreviewContext,
  sampleEngineStateToCustomClip,
} from '../services/animationStudioStore';

function makeAnimCtx(overrides: Partial<AnimationContext> = {}): AnimationContext {
  return {
    isGK: false,
    gkAnim: 'NONE',
    gkAnimTimer: 0,
    diveTimer: 0,
    diveDir: 1,
    isThrowing: false,
    isCelebrating: false,
    acrobaticKind: 'NONE',
    bicycleTimer: 0,
    headerTimer: 0,
    slideTimer: 0,
    standingTackleTimer: 0,
    fallTimer: 0,
    fallKind: 'NONE',
    recoveryTimer: 0,
    staggerTimer: 0,
    contactLeanTimer: 0,
    contactLeanDir: 1,
    blitzAnimTimer: 0,
    crossAnimTimer: 0,
    doubleTouchTimer: 0,
    kickAnimTimer: 0,
    kickFoot: 1,
    actionAnimState: null,
    actionAnimTimer: 0,
    controlTouchAnim: null,
    controlTouchTimer: 0,
    skillTimer: 0,
    skillType: 'NONE',
    isChargingShot: false,
    chargePower: 0,
    hasBall: true,
    dribbleMode: 'DIRECTIONAL_DRIBBLE',
    gait: 'RUN',
    turnType: 'NONE',
    speed: 4.5,
    sprintSpeed: 8.8,
    stamina: 92,
    leanPitch: 0.08,
    leanBank: 0,
    stridePhase: 0,
    raiseHand: false,
    nearOppThreat: false,
    clockSec: 0,
    slotIndex: 0,
    dribbleFoot: 1,
    ...overrides,
  };
}

describe('Dribble, Double Touch (La Croqueta), and Signature Skill Animations', () => {
  it('1. Samples valid finite RigPose keyframes across t=0..1 for all 9 academy moves', () => {
    expect(ALL_DRIBBLE_SKILL_ANIMS.length).toBe(9);
    const pose = createNeutralPose();
    for (const id of ALL_DRIBBLE_SKILL_ANIMS) {
      const spec = DRIBBLE_SKILL_LIBRARY[id];
      expect(ALL_ANIMATION_STATES).toContain(spec.stateId);
      expect(getAnimationClipMeta(spec.stateId).category).toBe('DRIBBLING');
      expect(getAnimationClipMeta(spec.stateId).durationSec).toBeCloseTo(spec.durationSec, 3);
      expect(mapAnimationStateToDribbleSkillId(spec.stateId)).toBe(id);

      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        sampleDribbleSkillPose(id, t, 1, pose);
        for (const v of Object.values(pose)) {
          expect(Number.isFinite(v)).toBe(true);
        }
      }
    }
  });

  it('2. Mirrors lateral roll, yaw spin, torso twist, and ball X offset between right and left foot', () => {
    const rightPose = createNeutralPose();
    const leftPose = createNeutralPose();
    sampleDribbleSkillPose('double-touch', 0.24, 1, rightPose);
    sampleDribbleSkillPose('double-touch', 0.24, -1, leftPose);

    expect(leftPose.bodyRotZ).toBeCloseTo(-rightPose.bodyRotZ, 4);
    expect(leftPose.bodyRotY).toBeCloseTo(-rightPose.bodyRotY, 4);
    expect(leftPose.torsoRotY).toBeCloseTo(-rightPose.torsoRotY, 4);
    expect(leftPose.leftLegRotX).toBeCloseTo(rightPose.rightLegRotX, 4);
    expect(leftPose.rightLegRotX).toBeCloseTo(rightPose.leftLegRotX, 4);

    const bRight = sampleDribbleSkillBallOffset('elastico', 0.32, 1);
    const bLeft = sampleDribbleSkillBallOffset('elastico', 0.32, -1);
    expect(bLeft.x).toBeCloseTo(-bRight.x, 4);
    expect(bLeft.z).toBeCloseTo(bRight.z, 4);
  });

  it('3. Produces biomechanically authentic 3D ball paths including Double Touch glide & Rainbow Flick loft', () => {
    // Double Touch glides laterally from right to left across player front
    const dtStart = sampleDribbleSkillBallOffset('double-touch', 0.0, 1);
    const dtExit = sampleDribbleSkillBallOffset('double-touch', 0.6, 1);
    expect(dtStart.x).toBeGreaterThan(0.15);
    expect(dtExit.x).toBeLessThan(-0.2);
    expect(dtExit.z).toBeGreaterThan(dtStart.z);

    // Rainbow Flick lofts cleanly over the head (y > 1.5m)
    const rfStart = sampleDribbleSkillBallOffset('rainbow-flick', 0.0, 1);
    const rfPeak = sampleDribbleSkillBallOffset('rainbow-flick', 0.78, 1);
    expect(rfStart.y).toBeCloseTo(0.22, 2);
    expect(rfPeak.y).toBeGreaterThan(1.5);

    // Drag Back pulls the ball behind the standing leg (z < 0)
    const dbPull = sampleDribbleSkillBallOffset('drag-back', 0.32, 1);
    expect(dbPull.z).toBeLessThan(0);

    // Roulette spins full 360° (bodyRotY ≈ 2*PI at t=1)
    const rouletteEnd = createNeutralPose();
    sampleDribbleSkillPose('roulette-360', 1.0, 1, rouletteEnd);
    expect(rouletteEnd.bodyRotY).toBeCloseTo(Math.PI * 2, 2);
  });

  it('4. Provides distinct Arabic & English phase labels across start, execution, and recovery', () => {
    const arStart = getDribbleSkillPhaseLabel('double-touch', 0.0, 'ar');
    const arMid = getDribbleSkillPhaseLabel('double-touch', 0.45, 'ar');
    const arEnd = getDribbleSkillPhaseLabel('double-touch', 0.9, 'ar');
    const enMid = getDribbleSkillPhaseLabel('double-touch', 0.45, 'en');

    expect(arStart.length).toBeGreaterThan(4);
    expect(arMid).not.toBe(arStart);
    expect(arEnd).not.toBe(arMid);
    expect(enMid).toMatch(/[A-Za-z]/);
  });

  it('5. State machine routes Double Touch to DRIB_DOUBLE_TOUCH and preserves DRIB_SKILL_EXEC for generic skills', () => {
    expect(
      evaluateAnimationState(makeAnimCtx({ doubleTouchTimer: 0.3, skillType: 'DOUBLE_TOUCH', skillTimer: 0.3 })),
    ).toBe('DRIB_DOUBLE_TOUCH');
    expect(
      evaluateAnimationState(makeAnimCtx({ skillType: 'LA_CROQUETA', skillTimer: 0.3 })),
    ).toBe('DRIB_DOUBLE_TOUCH');
    expect(
      evaluateAnimationState(makeAnimCtx({ skillType: 'ELASTICO', skillTimer: 0.3 })),
    ).toBe('DRIB_SKILL_EXEC');

    const states: AnimationStateId[] = ALL_DRIBBLE_SKILL_ANIMS.map((id) => DRIBBLE_SKILL_LIBRARY[id].stateId);
    for (const st of states) {
      expect(computeDynamicBlendSpeed('DRIB_CLOSE', st, 4.2)).toBe(20);
      const events = pollAnimationEvents(0, 0, st, 'DRIB_CLOSE');
      expect(events.some((e) => e.type === 'DRIBBLE_TOUCH')).toBe(true);
    }
  });

  it('6. Animation Studio exposes all 9 skills, samples 7 keyframes, and animates dynamically across t=0..1', () => {
    for (const id of ALL_DRIBBLE_SKILL_ANIMS) {
      const stateId = DRIBBLE_SKILL_LIBRARY[id].stateId;
      expect(BINDABLE_MATCH_STATES.some((s) => s.id === stateId)).toBe(true);
    }

    const clip = sampleEngineStateToCustomClip('DRIB_DOUBLE_TOUCH');
    expect(clip.keyframes.length).toBe(7);

    const ctxStart = createSamplePreviewContext(0, 0);
    const ctxMid = createSamplePreviewContext(Math.PI, 0.25);
    configurePreviewContextForState(ctxStart, 'DRIB_DOUBLE_TOUCH', 0.0, 0.42, 1);
    configurePreviewContextForState(ctxMid, 'DRIB_DOUBLE_TOUCH', 0.6, 0.42, 1);

    const pStart = createNeutralPose();
    const pMid = createNeutralPose();
    computeTargetPoseForState('DRIB_DOUBLE_TOUCH', ctxStart, pStart);
    computeTargetPoseForState('DRIB_DOUBLE_TOUCH', ctxMid, pMid);

    expect(Math.abs(pMid.bodyRotZ - pStart.bodyRotZ)).toBeGreaterThan(0.2);
    expect(Math.abs(pMid.torsoRotY - pStart.torsoRotY)).toBeGreaterThan(0.15);
  });

  it('7. Animates DRIB_NORMAL and DRIB_SPRINT dynamically and fires GK save impact audio safely', async () => {
    const { FootballAudio } = await import('../game/sound');
    const audio = new FootballAudio();
    for (const kind of ['CATCH', 'PARRY', 'CORNER_FLY', 'SPLIT_BLOCK', 'PENALTY'] as const) {
      expect(() => audio.playGoalkeeperSaveImpact(kind, 0.9)).not.toThrow();
    }

    expect(computeDynamicBlendSpeed('LOCO_RUN', 'DRIB_DOUBLE_TOUCH', 5.0)).toBe(20);
    const pA = createNeutralPose();
    const pB = createNeutralPose();
    computeTargetPoseForState(
      'DRIB_NORMAL',
      makeAnimCtx({ hasBall: true, dribbleMode: 'DIRECTIONAL_DRIBBLE', speed: 4.5, stridePhase: Math.PI * 0.5 }),
      pA,
    );
    computeTargetPoseForState(
      'DRIB_NORMAL',
      makeAnimCtx({ hasBall: true, dribbleMode: 'DIRECTIONAL_DRIBBLE', speed: 4.5, stridePhase: Math.PI * 1.5 }),
      pB,
    );
    expect(pA.torsoRotX).toBeGreaterThan(0.15);
    expect(Math.abs(pA.rightLegRotX - pB.rightLegRotX)).toBeGreaterThan(0.8);

    const pSprintA = createNeutralPose();
    const pSprintB = createNeutralPose();
    computeTargetPoseForState(
      'DRIB_SPRINT',
      makeAnimCtx({ hasBall: true, dribbleMode: 'SPRINT_DRIBBLE', gait: 'SPRINT', speed: 8.2, stridePhase: Math.PI * 0.5 }),
      pSprintA,
    );
    computeTargetPoseForState(
      'DRIB_SPRINT',
      makeAnimCtx({ hasBall: true, dribbleMode: 'SPRINT_DRIBBLE', gait: 'SPRINT', speed: 8.2, stridePhase: Math.PI * 1.5 }),
      pSprintB,
    );
    expect(Math.abs(pSprintA.rightLegRotX - pSprintB.rightLegRotX)).toBeGreaterThan(1.1);
  });
});
