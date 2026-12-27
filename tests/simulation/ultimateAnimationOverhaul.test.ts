import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  ALL_ANIMATION_STATES,
  blendAndApplyRigPose,
  computeDynamicBlendSpeed,
  computeTargetPoseForState,
  createNeutralPose,
  derivePlayerAnimStyle,
  evaluateAnimationState,
  fillPlayerAnimStyle,
  pollAnimationEvents,
  solveFootPlacementY,
  solveTwoBoneLegIK,
  type AnimationContext,
  type AnimationStateId,
  type PlayerAnimStyle,
} from '../../src/game/animationSystem';
import { auditAnimationCoverage } from '../../src/game/animationLibrary';
import {
  derivePlayerPhysicsProfile,
  stepCharacterLocomotion,
  type LocomotionState,
} from '../../src/game/movementPhysics';
import { evaluateFirstTouchControl } from '../../src/game/dribblingEngine';
import type { PlayerRig } from '../../src/game/models';
import type { PlayerProfile } from '../../src/types/game';

function makePlayer(overrides: Partial<PlayerProfile> = {}): PlayerProfile {
  return {
    id: 'ult_anim_p',
    name: 'Test Player',
    nameAr: 'لاعب اختبار',
    shirtName: 'TEST',
    number: 10,
    position: 'CAM',
    ovr: 88,
    club: 'Pro FC',
    style: 'PROLIFIC_WINGER',
    preferredFoot: 'R',
    heightCm: 177,
    rarity: 'ELITE',
    attrs: {
      pac: 86,
      acc: 88,
      sho: 84,
      pas: 90,
      dri: 92,
      def: 52,
      phy: 70,
      sta: 88,
      cur: 87,
      pos: 89,
    },
    skills: ['DOUBLE_TOUCH', 'THROUGH_PASSING'],
    skinTone: '#c68642',
    hairStyle: 'fade',
    hairColor: '#1a1a1a',
    bootColor: '#facc15',
    level: 1,
    ...overrides,
  };
}

function makeCtx(overrides: Partial<AnimationContext> = {}): AnimationContext {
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
    hasBall: false,
    dribbleMode: 'NORMAL_RUN',
    gait: 'IDLE',
    turnType: 'NONE',
    speed: 0,
    sprintSpeed: 9.6,
    stamina: 92,
    leanPitch: 0,
    leanBank: 0,
    stridePhase: 0.75,
    raiseHand: false,
    nearOppThreat: false,
    clockSec: 4.2,
    slotIndex: 1,
    ...overrides,
  };
}

function createMinimalRig(): PlayerRig {
  const g = () => new THREE.Group();
  return {
    root: g(),
    body: g(),
    torso: g(),
    head: g(),
    leftArm: g(),
    rightArm: g(),
    leftForearm: g(),
    rightForearm: g(),
    leftLeg: g(),
    rightLeg: g(),
    leftShin: g(),
    rightShin: g(),
  } as unknown as PlayerRig;
}

describe('CARTOON FOOTBALL — Ultimate Animation Overhaul Verification', () => {
  it('1. Expanded catalog has 185+ unique states with zero duplicates and finite poses', () => {
    const audit = auditAnimationCoverage();
    expect(audit.hasDuplicates).toBe(false);
    expect(audit.totalStates).toBeGreaterThanOrEqual(185);
    expect(audit.uniqueCount).toBe(ALL_ANIMATION_STATES.length);

    const out = createNeutralPose();
    for (const state of ALL_ANIMATION_STATES) {
      computeTargetPoseForState(
        state,
        makeCtx({
          actionAnimState: state,
          actionAnimTimer: 0.16,
          controlTouchAnim: state,
          controlTouchTimer: 0.14,
          kickAnimTimer: 0.18,
          diveTimer: 0.24,
          gkAnimTimer: 0.24,
          bicycleTimer: 0.22,
          headerTimer: 0.2,
          standingTackleTimer: 0.16,
          slideTimer: 0.2,
          contactLeanTimer: 0.15,
          staggerTimer: 0.2,
          recoveryTimer: 0.2,
          skillTimer: 0.2,
          skillType: 'MCGEADY_SPIN',
          proSkillId: 'MCGEADY_SPIN',
          speed: 5.5,
        }),
        out,
      );
      for (const v of Object.values(out)) {
        expect(Number.isFinite(v)).toBe(true);
      }
    }
  });

  it('2. Foot IK and solveFootPlacementY calibrate strictly to PlayerRig (0.945 / 0.455 / 0.471) with zero turf sink', () => {
    const neutral = createNeutralPose();
    const yNeutral = solveFootPlacementY(neutral);
    expect(Math.abs(yNeutral)).toBeLessThan(0.05);

    const stridePose = createNeutralPose();
    stridePose.leftLegRotX = 0.65;
    stridePose.rightLegRotX = -0.58;
    stridePose.leftShinRotX = 0.45;
    stridePose.rightShinRotX = 0.18;
    const bodyY = solveFootPlacementY(stridePose);

    const leftFootY =
      0.945 +
      bodyY -
      0.455 * Math.cos(stridePose.leftLegRotX) -
      0.471 * Math.cos(stridePose.leftLegRotX + stridePose.leftShinRotX);
    const rightFootY =
      0.945 +
      bodyY -
      0.455 * Math.cos(stridePose.rightLegRotX) -
      0.471 * Math.cos(stridePose.rightLegRotX + stridePose.rightShinRotX);

    expect(Math.min(leftFootY, rightFootY)).toBeGreaterThanOrEqual(-0.001);

    const ik = solveTwoBoneLegIK(0.24, 0.76);
    expect(ik.reachable).toBe(true);
    expect(ik.kneeRotX).toBeGreaterThan(0);
    expect(Number.isFinite(ik.hipRotX)).toBe(true);
  });

  it('3. Locomotion & 360° turns: curved runs, sprint recovery, pressured TURN_SLOW, sharp high-speed TURN_SHARP', () => {
    const phys = derivePlayerPhysicsProfile(makePlayer(), 95);
    const makeLocoState = (): LocomotionState => ({
      vx: 0,
      vz: 0,
      yaw: 0,
      targetYaw: 0,
      stridePhase: 0,
      turnAccumDeg: 0,
      turnSign: 0,
      stopTimer: 0,
      leanPitch: 0,
      leanBank: 0,
    });
    const freeState = makeLocoState();
    const pressuredState = makeLocoState();

    // Build sprint momentum first (integrating step output just like live engine)
    for (let i = 0; i < 45; i++) {
      const r1 = stepCharacterLocomotion(
        freeState,
        {
          moveX: 0,
          moveZ: 1,
          mag: 1,
          sprint: true,
          closeControl: false,
          jockey: false,
          hasBall: true,
          underPressure: false,
          tempoMult: 1,
        },
        phys,
        1 / 60,
      );
      freeState.vx = r1.vx;
      freeState.vz = r1.vz;
      freeState.yaw = r1.yaw;
      freeState.targetYaw = r1.targetYaw;
      freeState.stridePhase = (freeState.stridePhase + r1.strideDelta) % (Math.PI * 2);
      freeState.leanPitch = r1.leanPitch;
      freeState.leanBank = r1.leanBank;

      const r2 = stepCharacterLocomotion(
        pressuredState,
        {
          moveX: 0,
          moveZ: 1,
          mag: 0.45,
          sprint: false,
          closeControl: true,
          jockey: false,
          hasBall: true,
          underPressure: true,
          tempoMult: 1,
        },
        phys,
        1 / 60,
      );
      pressuredState.vx = r2.vx;
      pressuredState.vz = r2.vz;
      pressuredState.yaw = r2.yaw;
      pressuredState.targetYaw = r2.targetYaw;
      pressuredState.stridePhase = (pressuredState.stridePhase + r2.strideDelta) % (Math.PI * 2);
      pressuredState.leanPitch = r2.leanPitch;
      pressuredState.leanBank = r2.leanBank;
    }

    // Smooth continuous 360° turn progression (no instant 180-deg teleport snap)
    const sharpStep = stepCharacterLocomotion(
      freeState,
      {
        moveX: 1,
        moveZ: -0.2,
        mag: 1,
        sprint: true,
        closeControl: false,
        jockey: false,
        hasBall: true,
        underPressure: false,
        tempoMult: 1,
      },
      phys,
      1 / 60,
    );
    expect(sharpStep.turnType).toBe('TURN_SHARP');
    expect(Math.abs(freeState.yaw)).toBeLessThan(Math.PI * 0.45);

    const slowStep = stepCharacterLocomotion(
      pressuredState,
      {
        moveX: 1,
        moveZ: 0.4,
        mag: 0.65,
        sprint: false,
        closeControl: true,
        jockey: false,
        hasBall: true,
        underPressure: true,
        tempoMult: 1,
      },
      phys,
      1 / 60,
    );
    expect(slowStep.turnType).toBe('TURN_SLOW');
    expect(evaluateAnimationState(makeCtx({ gait: 'SPRINT_RECOVERY', speed: 5.1 }))).toBe('LOCO_SPRINT_RECOVERY');
    expect(evaluateAnimationState(makeCtx({ gait: 'CURVED_RUN', speed: 7.4 }))).toBe('LOCO_CURVED_RUN');
    expect(evaluateAnimationState(makeCtx({ turnType: 'TURN_SHARP', speed: 7.2 }))).toBe('TURN_SHARP');
    expect(evaluateAnimationState(makeCtx({ turnType: 'TURN_SLOW', speed: 2.1, hasBall: true }))).toBe('TURN_SLOW');
  });

  it('4. Ball control states differentiate directional touches, pressure cushions, and left/right kickFoot', () => {
    const controlStates: AnimationStateId[] = [
      'CTRL_FIRST_TOUCH_FWD',
      'CTRL_FIRST_TOUCH_SIDE',
      'CTRL_FIRST_TOUCH_BACK',
      'CTRL_FIRST_TOUCH_PRESSURE',
      'CTRL_FOOT_TO_FOOT',
    ];
    for (const st of controlStates) {
      expect(evaluateAnimationState(makeCtx({ controlTouchAnim: st, controlTouchTimer: 0.14 }))).toBe(st);
    }

    const phys = derivePlayerPhysicsProfile(makePlayer(), 95);
    const ftPressured = evaluateFirstTouchControl({
      incomingY: 0.18,
      incomingVx: 12,
      incomingVz: 0,
      playerYaw: Math.PI / 2,
      desireDirX: 1,
      desireDirZ: 0,
      hasMoveInput: true,
      phys,
      isIntendedReceiver: true,
      nearestDefenderDist: 1.4,
      preferredFoot: 'R',
    });
    expect(ftPressured.cushionQuality).toBeGreaterThan(0);

    const leftTouch = createNeutralPose();
    const rightTouch = createNeutralPose();
    computeTargetPoseForState('CTRL_FIRST_TOUCH_FWD', makeCtx({ controlTouchTimer: 0.14, kickFoot: -1 }), leftTouch);
    computeTargetPoseForState('CTRL_FIRST_TOUCH_FWD', makeCtx({ controlTouchTimer: 0.14, kickFoot: 1 }), rightTouch);
    expect(leftTouch.leftLegRotX).not.toBeCloseTo(rightTouch.leftLegRotX, 2);

    const f2fA = createNeutralPose();
    const f2fB = createNeutralPose();
    computeTargetPoseForState('CTRL_FOOT_TO_FOOT', makeCtx({ controlTouchTimer: 0.14, clockSec: 1.0 }), f2fA);
    computeTargetPoseForState('CTRL_FOOT_TO_FOOT', makeCtx({ controlTouchTimer: 0.14, clockSec: 1.15 }), f2fB);
    expect(f2fA.leftLegRotZ).not.toBeCloseTo(f2fB.leftLegRotZ, 2);
  });

  it('5. Dribbling & skill moves show real poses and attribute-driven poise/fatigue differences', () => {
    const dribStates: AnimationStateId[] = [
      'DRIB_SHOULDER_FEINT',
      'DRIB_LA_CROQUETA',
      'DRIB_STOP_AND_GO',
      'DRIB_SUDDEN_ACCEL',
      'DRIB_ONE_ON_ONE',
    ];
    const poses = dribStates.map((st) => {
      const p = createNeutralPose();
      computeTargetPoseForState(
        st,
        makeCtx({ hasBall: true, actionAnimState: st, actionAnimTimer: 0.18, skillTimer: 0.18, speed: 6.2 }),
        p,
      );
      return p;
    });
    expect(poses[0].bodyRotZ).not.toBeCloseTo(poses[1].bodyRotZ, 2);

    const skilledStyle = derivePlayerAnimStyle({ heightCm: 173, pac: 88, acc: 92, phy: 66, dri: 96, stamina: 95 });
    const tiredClumsyStyle = derivePlayerAnimStyle({ heightCm: 192, pac: 64, acc: 62, phy: 88, dri: 55, stamina: 20 });

    const skilledPose = createNeutralPose();
    const clumsyPose = createNeutralPose();
    computeTargetPoseForState(
      'DRIB_LA_CROQUETA',
      makeCtx({ skillTimer: 0.18, style: skilledStyle, clockSec: 1.5, stamina: 95 }),
      skilledPose,
    );
    computeTargetPoseForState(
      'DRIB_LA_CROQUETA',
      makeCtx({ skillTimer: 0.18, style: tiredClumsyStyle, clockSec: 1.5, stamina: 20 }),
      clumsyPose,
    );
    expect(Math.abs(clumsyPose.torsoRotX)).not.toBeCloseTo(Math.abs(skilledPose.torsoRotX), 2);
  });

  it('6. Passing & Shooting cover backheel symmetry, lob/first-time through, running & off-balance shots', () => {
    const bhLeft = createNeutralPose();
    const bhRight = createNeutralPose();
    computeTargetPoseForState('PASS_BACKHEEL', makeCtx({ kickAnimTimer: 0.16, kickFoot: -1 }), bhLeft);
    computeTargetPoseForState('PASS_BACKHEEL', makeCtx({ kickAnimTimer: 0.16, kickFoot: 1 }), bhRight);
    expect(bhLeft.leftLegRotX).toBeGreaterThan(bhRight.leftLegRotX);
    expect(bhRight.rightLegRotX).toBeGreaterThan(bhLeft.rightLegRotX);

    const passStates: AnimationStateId[] = ['PASS_TWO_TOUCH', 'PASS_FIRST_TIME_THROUGH', 'PASS_LOB'];
    for (const st of passStates) {
      const p = createNeutralPose();
      computeTargetPoseForState(st, makeCtx({ kickAnimTimer: 0.16, actionAnimState: st, actionAnimTimer: 0.16 }), p);
      expect(p.rightLegRotX).not.toBe(0);
    }

    const shootRun = createNeutralPose();
    const shootOffBal = createNeutralPose();
    computeTargetPoseForState(
      'SHOOT_RUNNING',
      makeCtx({ kickAnimTimer: 0.18, actionAnimState: 'SHOOT_RUNNING', actionAnimTimer: 0.2, speed: 7.5 }),
      shootRun,
    );
    computeTargetPoseForState(
      'SHOOT_OFF_BALANCE',
      makeCtx({ kickAnimTimer: 0.18, actionAnimState: 'SHOOT_OFF_BALANCE', actionAnimTimer: 0.2, contactLeanDir: 1 }),
      shootOffBal,
    );
    expect(Math.abs(shootOffBal.bodyRotZ)).toBeGreaterThan(Math.abs(shootRun.bodyRotZ));
  });

  it('7. Defending active jockey stepping vs static stance, plus mid-air contact, GK extended save & distribution throw', () => {
    const jockeyA = createNeutralPose();
    const jockeyB = createNeutralPose();
    computeTargetPoseForState('DEF_JOCKEY', makeCtx({ gait: 'JOCKEY', speed: 3.4, stridePhase: 0.4 }), jockeyA);
    computeTargetPoseForState('DEF_JOCKEY', makeCtx({ gait: 'JOCKEY', speed: 3.4, stridePhase: 2.2 }), jockeyB);
    expect(jockeyA.leftLegRotX).not.toBeCloseTo(jockeyB.leftLegRotX, 2);

    const midAir = createNeutralPose();
    computeTargetPoseForState('CONTACT_MIDAIR', makeCtx({ contactLeanTimer: 0.16, contactLeanDir: 1 }), midAir);
    expect(midAir.bodyY).toBeGreaterThan(0.2);

    expect(
      evaluateAnimationState(makeCtx({ isGK: true, gkAnim: 'FULL_EXTENSION_SAVE', diveTimer: 0.3, gkAnimTimer: 0.3 })),
    ).toBe('GK_FULL_EXTENSION_SAVE');
    expect(
      evaluateAnimationState(makeCtx({ isGK: true, gkAnim: 'THROW_DIST', gkAnimTimer: 0.28 })),
    ).toBe('GK_THROW_DIST');

    const throwPose = createNeutralPose();
    const puntPose = createNeutralPose();
    computeTargetPoseForState('GK_THROW_DIST', makeCtx({ isGK: true, gkAnim: 'THROW_DIST', gkAnimTimer: 0.25 }), throwPose);
    computeTargetPoseForState('GK_THROW_PUNT', makeCtx({ isGK: true, gkAnim: 'THROW_PUNT', gkAnimTimer: 0.25 }), puntPose);
    expect(Math.abs(throwPose.rightArmRotX)).toBeGreaterThan(Math.abs(puntPose.rightArmRotX));
  });

  it('8. Match reaction states (frustration, injury, sub) & smooth exponential blending without popping', () => {
    const reactStates: AnimationStateId[] = ['REACT_FRUSTRATION', 'REACT_INJURY', 'REACT_SUB'];
    for (const st of reactStates) {
      const p = createNeutralPose();
      computeTargetPoseForState(st, makeCtx({ actionAnimState: st, actionAnimTimer: 0.4 }), p);
      expect(p.torsoRotX).not.toBe(0);
    }

    const rig = createMinimalRig();
    const current = createNeutralPose();
    const target = createNeutralPose();
    computeTargetPoseForState('SHOOT_POWER', makeCtx({ kickAnimTimer: 0.18 }), target);

    const blendSpeed = computeDynamicBlendSpeed('IDLE_BREATHE', 'SHOOT_POWER', 12);
    const prevRightLeg = current.rightLegRotX;
    blendAndApplyRigPose(rig, current, target, blendSpeed, 1 / 60);
    const delta = Math.abs(current.rightLegRotX - prevRightLeg);
    expect(delta).toBeGreaterThan(0.01);
    expect(delta).toBeLessThan(Math.abs(target.rightLegRotX - prevRightLeg));

    const events = pollAnimationEvents(0.05, 0.22, 'SHOOT_POWER', 'IDLE_BREATHE');
    expect(events.some((e) => e.type === 'BALL_STRIKE')).toBe(true);
  });

  it('9. Zero-GC fillPlayerAnimStyle & 22-player x 600-frame full-match animation benchmark runs fast cleanly', () => {
    const reusedStyle: PlayerAnimStyle = {
      archetype: 'BALANCED',
      strideScale: 1,
      leanScale: 1,
      armFlare: 0.1,
      kneeLift: 1,
      cadenceScale: 1,
      skillTempoScale: 1,
      tightControlBias: 0.5,
      weakFootFluidity: 0.82,
      fatigueHeave: 0,
    };

    const players = Array.from({ length: 22 }, (_, i) => ({
      rig: createMinimalRig(),
      current: createNeutralPose(),
      target: createNeutralPose(),
      style: { ...reusedStyle },
      ctx: makeCtx({
        slotIndex: i,
        isGK: i === 0 || i === 11,
        gait: i % 3 === 0 ? 'SPRINT' : i % 3 === 1 ? 'JOCKEY' : 'CURVED_RUN',
        speed: i % 3 === 0 ? 8.6 : 4.2,
        hasBall: i === 9,
      }),
      prevState: 'IDLE_BREATHE' as AnimationStateId,
    }));

    const start = performance.now();
    for (let frame = 0; frame < 600; frame++) {
      const clock = frame * (1 / 60);
      for (let i = 0; i < players.length; i++) {
        const pl = players[i];
        pl.ctx.clockSec = clock;
        pl.ctx.stridePhase += 0.14;
        fillPlayerAnimStyle(
          { heightCm: 178, pac: 85, acc: 84, phy: 76, dri: 82, stamina: 90 - (frame % 40) },
          pl.style,
        );
        pl.ctx.style = pl.style;
        const st = evaluateAnimationState(pl.ctx);
        computeTargetPoseForState(st, pl.ctx, pl.target);
        const speed = computeDynamicBlendSpeed(pl.prevState, st, 9);
        blendAndApplyRigPose(pl.rig, pl.current, pl.target, speed, 1 / 60);
        pl.prevState = st;
      }
    }
    const elapsedMs = performance.now() - start;
    // 22 players x 600 frames = 13,200 full rig evaluations should finish well under 350ms
    expect(elapsedMs).toBeLessThan(350);
  });
});
