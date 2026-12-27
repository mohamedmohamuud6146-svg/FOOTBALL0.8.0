import { describe, expect, it } from 'vitest';
import {
  GOALKEEPER_SAVE_LIBRARY,
  clampGoalkeeperPoseToTurf,
  getGoalkeeperSavePhaseLabel,
  sampleGoalkeeperSavePose,
  type GoalkeeperSaveAnimId,
} from '../game/goalkeeperSaveAnimations';
import {
  ALL_ANIMATION_STATES,
  computeDynamicBlendSpeed,
  computeTargetPoseForState,
  createNeutralPose,
  evaluateAnimationState,
  pollAnimationEvents,
  type AnimationContext,
} from '../game/animationSystem';
import { getAnimationClipMeta } from '../game/animationLibrary';

function makeGkCtx(overrides: Partial<AnimationContext> = {}): AnimationContext {
  return {
    isGK: true,
    gkAnim: 'READY',
    gkAnimTimer: 0.4,
    diveTimer: 0.4,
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
    hasBall: false,
    dribbleMode: 'DIRECTIONAL_DRIBBLE',
    gait: 'IDLE',
    turnType: 'NONE',
    speed: 0,
    sprintSpeed: 8.5,
    stamina: 95,
    leanPitch: 0,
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

describe('Goalkeeper Save Animations Integration', () => {
  const saveIds: GoalkeeperSaveAnimId[] = [
    'top-corner-fly',
    'low-ground-dive',
    'kick-split-block',
    'high-cross-claim',
    'double-reflex-save',
    'one-hand-power-tip',
    'chest-cushion-scoop',
    'penalty-kick-save',
  ];

  it('samples all 8 biomechanical saves smoothly with safe turf ground clamping', () => {
    const pose = createNeutralPose();
    for (const id of saveIds) {
      const spec = GOALKEEPER_SAVE_LIBRARY[id];
      expect(spec.keyframes.length).toBeGreaterThanOrEqual(5);
      for (const t of [0, 0.2, 0.38, 0.52, 0.76, 1.0]) {
        sampleGoalkeeperSavePose(id, t, 1, pose);
        expect(Number.isFinite(pose.bodyY)).toBe(true);
        expect(Number.isFinite(pose.bodyRotZ)).toBe(true);
        const minSafeY = -0.36 + Math.abs(Math.sin(pose.bodyRotZ)) * 0.4;
        expect(pose.bodyY).toBeGreaterThanOrEqual(minSafeY - 1e-6);
      }
    }
  });

  it('applies top-hand crossover reach fix on top-corner-fly at peak extension', () => {
    const poseRight = createNeutralPose();
    sampleGoalkeeperSavePose('top-corner-fly', 0.52, 1, poseRight);
    expect(poseRight.bodyY).toBeGreaterThan(0.8);
    expect(poseRight.bodyRotZ).toBeGreaterThan(1.2);
    // Upper/trailing arm (left when diving right) extends fully overhead past -3.0 rad
    expect(poseRight.leftArmRotX).toBeLessThanOrEqual(-3.0);

    // Mirrored dive left swaps leading/trailing sides cleanly
    const poseLeft = createNeutralPose();
    sampleGoalkeeperSavePose('top-corner-fly', 0.52, -1, poseLeft);
    expect(poseLeft.bodyRotZ).toBeCloseTo(-poseRight.bodyRotZ, 5);
    expect(poseLeft.rightArmRotX).toBeCloseTo(poseRight.leftArmRotX, 5);
  });

  it('clamps unsafe deep lateral dive pelvis heights above turf', () => {
    const pose = createNeutralPose();
    pose.bodyRotZ = Math.PI * 0.48;
    pose.bodyY = -0.25;
    clampGoalkeeperPoseToTurf(pose);
    expect(pose.bodyY).toBeGreaterThanOrEqual(0.03);
  });

  it('separates peak extension, descent, and safe landing phase labels', () => {
    expect(getGoalkeeperSavePhaseLabel('top-corner-fly', 0.52, 'ar')).toContain('ذروة الامتداد');
    expect(getGoalkeeperSavePhaseLabel('top-corner-fly', 0.76, 'ar')).toContain('بداية الهبوط');
    expect(getGoalkeeperSavePhaseLabel('top-corner-fly', 1.0, 'ar')).toContain('الهبوط الآمن');
  });

  it('registers the 5 new GK states across state machine, catalog, blend speed, and events', () => {
    const added: Array<{ token: string; state: (typeof ALL_ANIMATION_STATES)[number]; dur: number }> = [
      { token: 'TOP_CORNER_FLY', state: 'GK_TOP_CORNER_FLY', dur: 0.62 },
      { token: 'PENALTY_SAVE', state: 'GK_PENALTY_SAVE', dur: 0.6 },
      { token: 'DOUBLE_REFLEX', state: 'GK_DOUBLE_REFLEX', dur: 0.78 },
      { token: 'SPLIT_BLOCK', state: 'GK_SPLIT_BLOCK', dur: 0.5 },
      { token: 'CHEST_SCOOP', state: 'GK_CHEST_SCOOP', dur: 0.52 },
    ];

    for (const item of added) {
      expect(ALL_ANIMATION_STATES).toContain(item.state);
      expect(evaluateAnimationState(makeGkCtx({ gkAnim: item.token }))).toBe(item.state);
      expect(getAnimationClipMeta(item.state).durationSec).toBeCloseTo(item.dur, 2);
      expect(computeDynamicBlendSpeed('GK_READY', item.state, 0)).toBe(24);
      const events = pollAnimationEvents(0, 0, item.state, 'GK_READY');
      expect(events.some((e) => e.type === 'SAVE_CONTACT')).toBe(true);

      const pose = createNeutralPose();
      computeTargetPoseForState(item.state, makeGkCtx({ gkAnim: item.token, diveTimer: 0.3, gkAnimTimer: 0.3 }), pose);
      expect(Number.isFinite(pose.bodyY)).toBe(true);
    }
  });

  it('produces dynamic non-frozen motion across t=0..1 in studio playback and cloned clips', async () => {
    const { configurePreviewContextForState, sampleEngineStateToCustomClip } = await import(
      '../services/animationStudioStore'
    );
    const clip = sampleEngineStateToCustomClip('GK_TOP_CORNER_FLY');
    expect(clip.keyframes.length).toBeGreaterThanOrEqual(7);
    const ys = clip.keyframes.map((k) => k.pose.bodyY);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(0.75);

    const ctxStart = makeGkCtx();
    const ctxPeak = makeGkCtx();
    configurePreviewContextForState(ctxStart, 'GK_TOP_CORNER_FLY', 0.0, 0.62, 1);
    configurePreviewContextForState(ctxPeak, 'GK_TOP_CORNER_FLY', 0.52, 0.62, 1);
    const pStart = createNeutralPose();
    const pPeak = createNeutralPose();
    computeTargetPoseForState('GK_TOP_CORNER_FLY', ctxStart, pStart);
    computeTargetPoseForState('GK_TOP_CORNER_FLY', ctxPeak, pPeak);
    expect(pPeak.bodyY).toBeGreaterThan(pStart.bodyY + 0.7);
  });

  it('triggers PENALTY_SAVE, DOUBLE_REFLEX, and wide TOP_CORNER_FLY deflections in goalkeeperEngine', async () => {
    const { evaluateShotDifficultyAndGkSave } = await import('../game/goalkeeperEngine');
    const mockProfile = {
      id: 'gk-test-1',
      name: 'Keeper Pro',
      nameAr: 'حارس محترف',
      shirtName: 'KEEPER',
      number: 1,
      position: 'GK' as const,
      ovr: 90,
      rarity: 'EPIC' as const,
      style: 'OFFENSIVE_GK' as const,
      preferredFoot: 'R' as const,
      heightCm: 193,
      skinTone: '#d7a178',
      hairColor: '#1c1917',
      hairStyle: 'short' as const,
      bootColor: '#22c55e',
      club: 'Pro FC',
      attrs: { pac: 72, sho: 45, pas: 78, dri: 60, def: 86, phy: 88, acc: 80, pos: 91, sta: 85, cur: 52 },
      skills: [],
      level: 1,
    };

    const baseInput = {
      gkProfile: mockProfile,
      gkZ: 0.4,
      gkX: 48,
      gkDiving: true,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 47.5,
      ballY: 1.9,
      ballZ: 2.8,
      ballVx: 24,
      ballVy: 0.5,
      ballVz: 1.2,
      ballSpinY: 8,
      ballTopspin: 2,
      shotDist: 16,
      isScreened: false,
      isDeflected: false,
      isOneOnOne: false,
      isHeader: false,
      isVolley: false,
      isCloseRange: false,
      isKnuckleball: false,
      isCurved: true,
      isLowDriven: false,
      difficultyReflex: 0.85,
      rng: () => 0.1,
    };

    const cornerRes = evaluateShotDifficultyAndGkSave(baseInput);
    expect(cornerRes.saved).toBe(true);
    expect(cornerRes.gkAnim).toBe('TOP_CORNER_FLY');
    expect(Math.abs(cornerRes.reboundVz)).toBeGreaterThan(12);

    const penRes = evaluateShotDifficultyAndGkSave({ ...baseInput, isPenalty: true });
    expect(penRes.saved).toBe(true);
    expect(penRes.gkAnim).toBe('PENALTY_SAVE');

    const doubleRes = evaluateShotDifficultyAndGkSave({ ...baseInput, isReboundSave: true });
    expect(doubleRes.saved).toBe(true);
    expect(doubleRes.gkAnim).toBe('DOUBLE_REFLEX');
  });
});
