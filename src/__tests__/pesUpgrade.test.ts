import { describe, expect, it } from 'vitest';
import { getPlayerById } from '../data/players';
import {
  applyKitVariantToKit,
  detectKitClash,
  getTeamById,
  resolveTeamKitVariant,
} from '../data/teams';
import {
  computeDynamicBlendSpeed,
  computeTargetPoseForState,
  createNeutralPose,
  type AnimationContext,
} from '../game/animationSystem';
import {
  computeGoalkeeperFreeKickStance,
  evaluateShotDifficultyAndGkSave,
} from '../game/goalkeeperEngine';
import { evaluateDefenderPressure } from '../game/physicalDuelEngine';

function makeAnimCtx(overrides: Partial<AnimationContext> = {}): AnimationContext {
  return {
    isGK: false,
    gkAnim: 'IDLE',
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
    skillType: 'STEP_OVER',
    isChargingShot: false,
    chargePower: 0,
    hasBall: false,
    dribbleMode: 'NORMAL_RUN',
    gait: 'RUN',
    turnType: 'NONE',
    speed: 5.8,
    sprintSpeed: 8.6,
    stamina: 90,
    leanPitch: 0.08,
    leanBank: 0,
    stridePhase: 1.2,
    raiseHand: false,
    nearOppThreat: false,
    clockSec: 12,
    slotIndex: 8,
    dribbleFoot: 1,
    dribbleSurface: 'INSIDE',
    ...overrides,
  };
}

describe('PES Gameplay, GK, Defense, Dribble Animation & Kit Upgrade', () => {
  it('positions goalkeeper on the open non-wall post during free kicks', () => {
    const goalX = 52.5;
    const goalWidth = 7.32;
    const stanceNearLeftWall = computeGoalkeeperFreeKickStance({
      spotX: 30,
      spotZ: -6, // wall covers negative-Z near post
      goalX,
      goalWidth,
      positioningAttr: 90,
    });
    expect(stanceNearLeftWall.targetX).toBeLessThan(goalX);
    expect(stanceNearLeftWall.targetZ).toBeGreaterThan(0); // open post on +Z side

    const stanceNearRightWall = computeGoalkeeperFreeKickStance({
      spotX: 30,
      spotZ: 6,
      goalX,
      goalWidth,
      positioningAttr: 90,
    });
    expect(stanceNearRightWall.targetZ).toBeLessThan(0); // open post on -Z side
  });

  it('evaluates low-driven and curled shots with realistic GK save actions', () => {
    const gk = getPlayerById('p_gk_1');
    const lowDrivenClose = evaluateShotDifficultyAndGkSave({
      gkProfile: gk,
      gkX: 51.3,
      gkZ: 0.1,
      gkDiving: false,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 40,
      ballY: 0.24,
      ballZ: 0.2,
      ballVx: 29,
      ballVy: 0.2,
      ballVz: 0.1,
      ballSpinY: 0,
      ballTopspin: 1,
      shotDist: 12.5,
      isScreened: false,
      isDeflected: false,
      isOneOnOne: false,
      isHeader: false,
      isVolley: false,
      isCloseRange: false,
      isKnuckleball: false,
      isCurved: false,
      isLowDriven: true,
      difficultyReflex: 0.85,
      rng: () => 0.15,
    });
    expect(lowDrivenClose.saved).toBe(true);
    expect(['SAVE_FOOT', 'SAVE_KNEE', 'SAVE_SPILL_REBOUND', 'SAVE_TWO_HAND']).toContain(lowDrivenClose.outcome);
    expect(['DIVE_LOW', 'PARRY', 'CATCH_LOW', 'SAVE_TWO_HAND', 'CLOSE_REACTION']).toContain(lowDrivenClose.gkAnim);

    const lowDrivenWide = evaluateShotDifficultyAndGkSave({
      gkProfile: gk,
      gkX: 51.3,
      gkZ: 0.0,
      gkDiving: true,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 40,
      ballY: 0.28,
      ballZ: 1.5,
      ballVx: 27,
      ballVy: 0.2,
      ballVz: 0,
      ballSpinY: 0,
      ballTopspin: 1,
      shotDist: 12.5,
      isScreened: false,
      isDeflected: false,
      isOneOnOne: false,
      isHeader: false,
      isVolley: false,
      isCloseRange: false,
      isKnuckleball: false,
      isCurved: false,
      isLowDriven: true,
      difficultyReflex: 0.85,
      rng: () => 0.15,
    });
    expect(lowDrivenWide.saved).toBe(true);
    expect(lowDrivenWide.gkAnim).toBe('DIVE_LOW');

    const curledCorner = evaluateShotDifficultyAndGkSave({
      gkProfile: gk,
      gkX: 51.3,
      gkZ: -0.4,
      gkDiving: false,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 34,
      ballY: 1.5,
      ballZ: -2.5,
      ballVx: 26,
      ballVy: 3.1,
      ballVz: 4.5,
      ballSpinY: 14,
      ballTopspin: 2.5,
      shotDist: 19,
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
      rng: () => 0.22,
    });
    expect(curledCorner.shotDifficulty).toBeGreaterThan(lowDrivenClose.shotDifficulty * 0.8);
    expect(typeof curledCorner.isCornerPinSave).toBe('boolean');
  });

  it('gives defenders stronger containment and tackle leverage against a solo attacker', () => {
    const attacker = getPlayerById('p_st_1');
    const defender = getPlayerById('p_cb_1');

    const withSupport = evaluateDefenderPressure({
      attacker,
      attackerX: 10,
      attackerZ: 0,
      attackerVx: 5.5,
      attackerVz: 0,
      attackerYaw: Math.PI / 2,
      attackerStamina: 90,
      attackerShielding: false,
      isSoloAttacker: false,
      nearbyDefenders: [
        { profile: defender, x: 11.9, z: 0.1, vx: -1.5, vz: 0, isSliding: false },
      ],
    });

    const soloCharge = evaluateDefenderPressure({
      attacker,
      attackerX: 10,
      attackerZ: 0,
      attackerVx: 5.5,
      attackerVz: 0,
      attackerYaw: Math.PI / 2,
      attackerStamina: 90,
      attackerShielding: false,
      isSoloAttacker: true,
      nearbyDefenders: [
        { profile: defender, x: 11.9, z: 0.1, vx: -1.5, vz: 0, isSliding: false },
      ],
    });

    expect(soloCharge.tackleReadyScore).toBeGreaterThan(withSupport.tackleReadyScore);
    expect(soloCharge.speedMult).toBeLessThanOrEqual(withSupport.speedMult);
    expect(soloCharge.intensity).toBeGreaterThanOrEqual(withSupport.intensity);
  });

  it('generates distinct running-with-ball poses and smooth GK recovery blending', () => {
    const runPose = createNeutralPose();
    computeTargetPoseForState('LOCO_RUN', makeAnimCtx(), runPose);

    const dribPose = createNeutralPose();
    computeTargetPoseForState(
      'DRIB_NORMAL',
      makeAnimCtx({ hasBall: true, dribbleFoot: 1, dribbleSurface: 'OUTSIDE' }),
      dribPose,
    );

    const closeDribPose = createNeutralPose();
    computeTargetPoseForState(
      'DRIB_CLOSE',
      makeAnimCtx({ hasBall: true, dribbleFoot: -1, dribbleSurface: 'INSIDE' }),
      closeDribPose,
    );

    // Ball-carrying poses lean forward over the ball, look down toward the touch, and bend knees slightly lower
    expect(dribPose.torsoRotX).toBeGreaterThan(runPose.torsoRotX);
    expect(dribPose.headRotX).toBeGreaterThan(runPose.headRotX);
    expect(closeDribPose.leftShinRotX).not.toBe(runPose.leftShinRotX);

    const gkRecoveryBlend = computeDynamicBlendSpeed('GK_DIVE_LOW', 'GK_REBOUND_RECOVERY', 18);
    const gkGetUpBlend = computeDynamicBlendSpeed('GK_REBOUND_RECOVERY', 'GK_GET_UP', 18);
    expect(gkRecoveryBlend).toBeGreaterThan(8);
    expect(gkGetUpBlend).toBeGreaterThan(8);
  });

  it('resolves Home/Away/3rd/Custom kits and detects shirt color clashes', () => {
    const madrid = getTeamById('team_real_madrid');
    const marseille = getTeamById('team_marseille');

    const home = resolveTeamKitVariant(madrid, 'HOME');
    const awayWhite = resolveTeamKitVariant(marseille, 'HOME');
    expect(detectKitClash(home, awayWhite)).toBe(true);

    const awayAlt = resolveTeamKitVariant(marseille, 'AWAY');
    const awayThird = resolveTeamKitVariant(marseille, 'THIRD');
    expect(detectKitClash(home, awayAlt) && detectKitClash(home, awayThird)).toBe(false);

    const custom = applyKitVariantToKit(home, 'CUSTOM', {
      primary: '#dc2626',
      shorts: '#111827',
      gkPrimary: '#eab308',
    });
    expect(custom.primary).toBe('#dc2626');
    expect(custom.shorts).toBe('#111827');
    expect(custom.gkPrimary).toBe('#eab308');
  });
});
