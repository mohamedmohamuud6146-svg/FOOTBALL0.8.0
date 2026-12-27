import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyUpperBodyLookAndShieldLayer,
  computeDynamicBlendSpeed,
  computeFootLockStabilization,
  computeTargetPoseForState,
  createFootLockState,
  createNeutralPose,
  evaluateAnimationState,
  pollAnimationEvents,
  refineLocomotionWithBlendSpace,
  sampleLocomotionBlendSpace,
  updateFootLock,
  type AnimationContext,
  type AnimationEvent,
} from '../game/animationSystem';
import { updateFacialExpressionAndEyeTracking } from '../game/realisticCharacters';
import { SKILL_MOVE_SPECS, type ProSkillMoveId } from '../game/dribblingEngine';
import { buildVictoryTrophyProp, type PlayerRig } from '../game/models';
import { assignTeamAttackingSupportPlan, type TeamPlayerSnapshot } from '../game/teamSpacingAI';
import { evaluateHandballViolation } from '../game/aerialAndContact';
import { evaluateTackleAndFoul } from '../game/physicalDuelEngine';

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
    hasBall: false,
    dribbleMode: 'NORMAL_RUN',
    gait: 'IDLE',
    turnType: 'NONE',
    speed: 0,
    sprintSpeed: 9.6,
    stamina: 95,
    leanPitch: 0,
    leanBank: 0,
    stridePhase: 1.0,
    raiseHand: false,
    nearOppThreat: false,
    clockSec: 2.0,
    slotIndex: 3,
    ...overrides,
  };
}

function makeMockRig(): PlayerRig {
  return {
    root: new THREE.Group(),
    body: new THREE.Group(),
    torso: new THREE.Group(),
    head: new THREE.Group(),
    leftArm: new THREE.Group(),
    rightArm: new THREE.Group(),
    leftForearm: new THREE.Group(),
    rightForearm: new THREE.Group(),
    leftLeg: new THREE.Group(),
    rightLeg: new THREE.Group(),
    leftShin: new THREE.Group(),
    rightShin: new THREE.Group(),
    leftEye: new THREE.Mesh(),
    rightEye: new THREE.Mesh(),
    browRidge: new THREE.Mesh(),
    mouthMesh: new THREE.Mesh(),
    jerseyHem: new THREE.Mesh(),
    totalHeightScale: 1.33,
    legLengthMult: 1.0,
    prototypeId: 'PLAYMAKER_BALANCED',
    activeRing: new THREE.Mesh(),
    chevron: new THREE.Mesh(),
    shadow: new THREE.Mesh(),
    powerSprite: new THREE.Sprite(),
    powerCanvasCtx: {} as CanvasRenderingContext2D,
    powerTexture: {} as THREE.CanvasTexture,
    nameTag: new THREE.Sprite(),
  };
}

describe('CARTOON FOOTBALL — Ultimate Full Game Animation Overhaul Verification', () => {
  it('1. Bespoke DRIB_SKILL_EXEC signatures differentiate Elastico, Reverse Elastico, Nutmeg, Heel-to-Heel, Stop-and-Go, Outside & Inside touches', () => {
    const skills: ProSkillMoveId[] = [
      'ELASTICO',
      'REVERSE_ELASTICO',
      'NUTMEG',
      'HEEL_TO_HEEL',
      'STOP_AND_GO',
      'OUTSIDE_FOOT_TOUCH',
      'INSIDE_FOOT_TOUCH',
    ];
    const poses = skills.map((id) => {
      const pose = createNeutralPose();
      computeTargetPoseForState(
        'DRIB_SKILL_EXEC',
        makeAnimCtx({
          hasBall: true,
          skillTimer: SKILL_MOVE_SPECS[id].duration * 0.52,
          skillType: id,
          proSkillId: id,
          skillPhase: 'EXECUTION',
        }),
        pose,
      );
      for (const v of Object.values(pose)) {
        expect(Number.isFinite(v)).toBe(true);
      }
      return pose;
    });

    // Elastico vs Reverse Elastico invert lateral swing polarity
    expect(poses[0].rightLegRotZ).not.toBeCloseTo(poses[1].rightLegRotZ, 2);
    // Heel-to-heel drives trailing leg backward with hip snap distinct from Nutmeg
    expect(poses[3].rightLegRotX).toBeGreaterThan(poses[2].rightLegRotX);
    // Stop-and-go lowers center of mass on Phase 1 sole-brake hesitation and drives forward on Phase 2 burst
    const stopAndGoBrake = createNeutralPose();
    computeTargetPoseForState(
      'DRIB_SKILL_EXEC',
      makeAnimCtx({
        hasBall: true,
        skillTimer: SKILL_MOVE_SPECS.STOP_AND_GO.duration * 0.72,
        skillType: 'STOP_AND_GO',
        proSkillId: 'STOP_AND_GO',
        skillPhase: 'START',
      }),
      stopAndGoBrake,
    );
    expect(stopAndGoBrake.bodyY).toBeLessThan(0);
    expect(poses[4].torsoRotX).toBeGreaterThan(0);
    // Outside vs inside foot touches differ visibly in hip abduction/yaw
    expect(poses[5].rightLegRotZ).not.toBeCloseTo(poses[6].rightLegRotZ, 2);
  });

  it('2. AIR_LANDING_RECOVERY produces progressive knee cushioning across early vs late recoveryTimer', () => {
    const early = createNeutralPose();
    const late = createNeutralPose();
    computeTargetPoseForState('AIR_LANDING_RECOVERY', makeAnimCtx({ recoveryTimer: 0.28 }), early);
    computeTargetPoseForState('AIR_LANDING_RECOVERY', makeAnimCtx({ recoveryTimer: 0.04 }), late);

    expect(early.bodyY).toBeLessThan(late.bodyY);
    expect(early.leftShinRotX).toBeGreaterThan(late.leftShinRotX);
    expect(early.torsoRotX).toBeGreaterThan(late.torsoRotX);
  });

  it('3. 2D locomotion blend-space modulation transitions continuously from walk to sprint without snap', () => {
    const walkPose = createNeutralPose();
    const sprintPose = createNeutralPose();

    const walkBs = sampleLocomotionBlendSpace(0.22, 0, 0, false);
    const sprintBs = sampleLocomotionBlendSpace(0.95, 0, 0, true);
    expect(sprintBs.dribbleWeight).toBeGreaterThan(0.9);

    refineLocomotionWithBlendSpace(walkPose, walkBs, Math.PI * 0.45);
    refineLocomotionWithBlendSpace(sprintPose, sprintBs, Math.PI * 0.45);

    expect(Math.abs(sprintPose.leftLegRotX)).toBeGreaterThan(Math.abs(walkPose.leftLegRotX));
    expect(Math.abs(sprintPose.rightLegRotX)).toBeGreaterThan(Math.abs(walkPose.rightLegRotX));
  });

  it('4. Upper-body LookAt & Shield layer swivels head toward focus, shields under pressure, and raises call arm off-ball', () => {
    const shielded = createNeutralPose();
    applyUpperBodyLookAndShieldLayer(shielded, {
      playerYaw: 0,
      targetYawToFocus: 0.9,
      nearOppThreat: true,
      raiseHand: false,
      hasBall: true,
      clockSec: 12.0,
      slotIndex: 5,
    });
    expect(Math.abs(shielded.headRotY)).toBeGreaterThan(0.2);
    expect(shielded.leftArmRotZ).toBeGreaterThanOrEqual(0.6);

    const calling = createNeutralPose();
    applyUpperBodyLookAndShieldLayer(calling, {
      playerYaw: 0,
      targetYawToFocus: -0.5,
      nearOppThreat: false,
      raiseHand: true,
      hasBall: false,
      clockSec: 4.5,
      slotIndex: 9,
    });
    expect(calling.rightArmRotX).toBeLessThan(-1.5);
  });

  it('5. FootLock anchor tracks planted cleat & computeFootLockStabilization clamps root offset strictly within maxCorrectionM', () => {
    const lock = createFootLockState();
    updateFootLock(lock, 10, 5, 0, 4.8, 1.8);
    expect(lock.leftLocked || lock.rightLocked).toBe(true);

    // Simulate large drift and verify anti-skate correction is safely clamped
    const delta = computeFootLockStabilization(lock, 12.0, 7.0, 0, 0.05);
    expect(Math.hypot(delta.dx, delta.dz)).toBeLessThanOrEqual(0.05001);
  });

  it('6. Zero-GC pollAnimationEvents reuses outBuffer and emits footsteps, dribble touches, passes, GK saves & landings', () => {
    const scratch: AnimationEvent[] = [];

    const footEvents = pollAnimationEvents(2.9, 3.3, 'DRIB_CLOSE', 'DRIB_CLOSE', scratch);
    expect(footEvents).toBe(scratch);
    expect(footEvents.some((e) => e.type === 'FOOT_PLANT_L' || e.type === 'FOOT_PLANT_R')).toBe(true);
    expect(footEvents.some((e) => e.type === 'DRIBBLE_TOUCH')).toBe(true);

    const passEvents = pollAnimationEvents(1.0, 1.0, 'PASS_THROUGH', 'DRIB_CLOSE', scratch);
    expect(passEvents.some((e) => e.type === 'PASS_RELEASE')).toBe(true);

    const saveEvents = pollAnimationEvents(0.5, 0.6, 'GK_DIVE_HIGH', 'GK_READY', scratch);
    expect(saveEvents.some((e) => e.type === 'SAVE_CONTACT')).toBe(true);

    const gkShuffleFoot = pollAnimationEvents(3.0, 3.2, 'GK_SIDE_STEP', 'GK_SIDE_STEP', scratch);
    expect(gkShuffleFoot.some((e) => e.type === 'FOOT_PLANT_L' || e.type === 'FOOT_PLANT_R')).toBe(true);
  });

  it('7. Facial expression system supports staggered periodic blinking, surprise eye/brow flare, and low-stamina breathing dilation', () => {
    const rigA = makeMockRig();
    const rigB = makeMockRig();

    // At clockSec=0.07 with slotSeed=0, rigA blinks while slotSeed=1 (offset 1.37s) remains wide open
    updateFacialExpressionAndEyeTracking(rigA, {
      expression: 'FOCUSED',
      lookTargetX: 5,
      lookTargetY: 0.2,
      lookTargetZ: 5,
      playerX: 0,
      playerZ: 0,
      playerYaw: 0,
      clockSec: 0.07,
      lod: 'HIGH',
      slotSeed: 0,
      isSurprised: false,
      stamina: 85,
    });
    updateFacialExpressionAndEyeTracking(rigB, {
      expression: 'FOCUSED',
      lookTargetX: 5,
      lookTargetY: 0.2,
      lookTargetZ: 5,
      playerX: 0,
      playerZ: 0,
      playerYaw: 0,
      clockSec: 0.07,
      lod: 'HIGH',
      slotSeed: 1,
      isSurprised: true,
      stamina: 20,
    });

    expect(rigA.leftEye!.scale.y).toBeLessThan(0.35);
    expect(rigB.leftEye!.scale.y).toBeGreaterThan(1.0);
    expect(rigB.browRidge!.position.y).toBeGreaterThan(rigA.browRidge!.position.y);
    expect(rigB.mouthMesh!.scale.y).toBeGreaterThan(1.5);
  });

  it('8. Dynamic blend speeds prioritize crisp GK dive/reaction responsiveness over casual idle settles', () => {
    expect(computeDynamicBlendSpeed('GK_READY', 'GK_DIVE_LEFT', 2.0)).toBe(24);
    expect(computeDynamicBlendSpeed('GK_DIVE_LEFT', 'GK_GET_UP', 0.5)).toBe(11.5);
    expect(computeDynamicBlendSpeed('DRIB_CLOSE', 'SHOOT_FINESSE', 5.2)).toBe(20);
    expect(computeDynamicBlendSpeed('LOCO_JOG', 'IDLE_BREATHE', 1.2)).toBe(8.5);
    expect(evaluateAnimationState(makeAnimCtx({ isGK: true, diveTimer: 0.2, gkAnim: 'DIVE_HIGH' }))).toBe(
      'GK_DIVE_HIGH',
    );
  });

  it('9. Full 22-player per-frame pose evaluation + blend space + LookAt + event polling stays well within frame budget', () => {
    const pose = createNeutralPose();
    const scratch: AnimationEvent[] = [];
    const ctx = makeAnimCtx({ gait: 'SPRINT', speed: 8.6, hasBall: false });

    const t0 = performance.now();
    for (let frame = 0; frame < 60; frame++) {
      for (let p = 0; p < 22; p++) {
        ctx.slotIndex = p;
        ctx.stridePhase = frame * 0.22 + p * 0.3;
        ctx.clockSec = frame * 0.016;
        const st = evaluateAnimationState(ctx);
        computeTargetPoseForState(st, ctx, pose);
        const bs = sampleLocomotionBlendSpace(0.85, 0.08, 0, p === 9);
        refineLocomotionWithBlendSpace(pose, bs, ctx.stridePhase);
        applyUpperBodyLookAndShieldLayer(pose, {
          playerYaw: 0.3,
          targetYawToFocus: 0.65,
          nearOppThreat: p === 9,
          raiseHand: p === 10,
          hasBall: p === 9,
          clockSec: ctx.clockSec,
          slotIndex: p,
        });
        pollAnimationEvents(ctx.stridePhase - 0.22, ctx.stridePhase, st, st, scratch);
      }
    }
    const elapsedMs = performance.now() - t0;
    // 60 frames x 22 players = 1,320 full animation evaluations; should easily complete under 120ms in Node
    expect(elapsedMs).toBeLessThan(120);
  });

  it('10. buildVictoryTrophyProp produces an initially hidden multi-part PBR golden trophy and ceremonial podium', () => {
    const podium = buildVictoryTrophyProp();
    expect(podium.visible).toBe(false);
    expect(podium.children.length).toBeGreaterThanOrEqual(5);
    let meshCount = 0;
    podium.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) meshCount++;
    });
    expect(meshCount).toBeGreaterThanOrEqual(10);
  });

  it('11. assignTeamAttackingSupportPlan deploys automated SPACE_CREATOR decoys, OVERLAP_RUN fullbacks, and THIRD_MAN_RUN midfielders', () => {
    const teammates: TeamPlayerSnapshot[] = [
      { id: 'gk', position: 'GK', x: -32, z: 0, vx: 0, vz: 0, homeNx: -0.9, homeNz: 0, baseTargetX: -32, baseTargetZ: 0, stamina: 95, pac: 55, vis: 70, pas: 65, def: 45, ovr: 84, isGK: true, sentOff: false, hasBall: false },
      { id: 'lb', position: 'LB', x: 2, z: -16, vx: 0, vz: 0, homeNx: -0.4, homeNz: -0.8, baseTargetX: -6, baseTargetZ: -17, stamina: 88, pac: 86, vis: 78, pas: 80, def: 79, ovr: 83, isGK: false, sentOff: false, hasBall: false },
      { id: 'rb', position: 'RB', x: 4, z: 16, vx: 0, vz: 0, homeNx: -0.4, homeNz: 0.8, baseTargetX: -4, baseTargetZ: 17, stamina: 88, pac: 86, vis: 78, pas: 80, def: 79, ovr: 83, isGK: false, sentOff: false, hasBall: false },
      { id: 'cb1', position: 'CB', x: -12, z: -6, vx: 0, vz: 0, homeNx: -0.6, homeNz: -0.3, baseTargetX: -14, baseTargetZ: -6, stamina: 90, pac: 75, vis: 72, pas: 74, def: 86, ovr: 85, isGK: false, sentOff: false, hasBall: false },
      { id: 'cb2', position: 'CB', x: -12, z: 6, vx: 0, vz: 0, homeNx: -0.6, homeNz: 0.3, baseTargetX: -14, baseTargetZ: 6, stamina: 90, pac: 75, vis: 72, pas: 74, def: 86, ovr: 85, isGK: false, sentOff: false, hasBall: false },
      { id: 'cm1', position: 'CM', x: 6, z: 2, vx: 0, vz: 0, homeNx: 0.0, homeNz: 0.0, baseTargetX: 6, baseTargetZ: 0, stamina: 90, pac: 82, vis: 88, pas: 89, def: 75, ovr: 88, isGK: false, sentOff: false, hasBall: true },
      { id: 'cam', position: 'CAM', x: 10, z: -4, vx: 0, vz: 0, homeNx: 0.3, homeNz: -0.2, baseTargetX: 11, baseTargetZ: -4, stamina: 90, pac: 84, vis: 90, pas: 89, def: 58, ovr: 89, isGK: false, sentOff: false, hasBall: false },
      { id: 'cm2', position: 'CM', x: 5, z: 8, vx: 0, vz: 0, homeNx: 0.1, homeNz: 0.3, baseTargetX: 8, baseTargetZ: 8, stamina: 90, pac: 80, vis: 84, pas: 85, def: 76, ovr: 85, isGK: false, sentOff: false, hasBall: false },
      { id: 'lw', position: 'LW', x: 14, z: -12, vx: 0, vz: 0, homeNx: 0.5, homeNz: -0.6, baseTargetX: 15, baseTargetZ: -14, stamina: 88, pac: 90, vis: 82, pas: 82, def: 45, ovr: 87, isGK: false, sentOff: false, hasBall: false },
      { id: 'st1', position: 'ST', x: 18, z: 1, vx: 0, vz: 0, homeNx: 0.65, homeNz: 0.0, baseTargetX: 19, baseTargetZ: 0, stamina: 88, pac: 88, vis: 78, pas: 76, def: 40, ovr: 89, isGK: false, sentOff: false, hasBall: false },
      { id: 'st2', position: 'ST', x: 18, z: -2, vx: 0, vz: 0, homeNx: 0.65, homeNz: -0.1, baseTargetX: 19, baseTargetZ: -2, stamina: 88, pac: 88, vis: 78, pas: 76, def: 40, ovr: 88, isGK: false, sentOff: false, hasBall: false },
    ];
    const opponents = [
      { id: 'ogk', x: 33, z: 0, isGK: true },
      { id: 'ocb1', x: 24, z: -3, isGK: false },
      { id: 'ocb2', x: 24, z: 3, isGK: false },
      { id: 'ocdm', x: 18, z: 1, isGK: false },
    ];
    const plan = assignTeamAttackingSupportPlan({
      teammates,
      opponents,
      ballX: 6,
      ballZ: 2,
      attackDir: 1,
      halfL: 35,
      halfW: 23,
      tacticStyle: 'TIKI_TAKA',
      isCounterAttack: false,
    });
    const roles = Array.from(plan.assignments.values()).map((a) => a.role);
    expect(roles).toContain('OVERLAP_RUN');
    expect(roles).toContain('THIRD_MAN_RUN');
    expect(roles).toContain('SPACE_CREATOR');
  });

  it('12. evaluateHandballViolation distinguishes tucked legal torso blocks from extended forearm blocks & DOGSO', () => {
    const legalTucked = evaluateHandballViolation({
      ballY: 1.22,
      ballLateralOffsetM: 0.20,
      playerHeightM: 1.80,
      armExtended: false,
      isTuckedClose: true,
      ballSpeed: 22,
      reactionDistM: 5,
      inPenaltyBox: true,
      blocksGoalwardShot: true,
      isLastDefender: false,
    });
    expect(legalTucked.isHandball).toBe(false);

    const pointBlankReflex = evaluateHandballViolation({
      ballY: 1.18,
      ballLateralOffsetM: 0.36,
      playerHeightM: 1.80,
      armExtended: false,
      isTuckedClose: false,
      ballSpeed: 28,
      reactionDistM: 1.2,
      inPenaltyBox: true,
      blocksGoalwardShot: true,
      isLastDefender: false,
    });
    expect(pointBlankReflex.isHandball).toBe(false);

    const extendedHand = evaluateHandballViolation({
      ballY: 1.35,
      ballLateralOffsetM: 0.56,
      playerHeightM: 1.80,
      armExtended: true,
      isTuckedClose: false,
      ballSpeed: 20,
      reactionDistM: 7.5,
      inPenaltyBox: true,
      blocksGoalwardShot: true,
      isLastDefender: true,
    });
    expect(extendedHand.isHandball).toBe(true);
    expect(extendedHand.reason).toBe('DOGSO_HANDBALL');
    expect(extendedHand.shouldRed).toBe(true);
  });

  it('13. 90-minute match challenge sweep produces realistic fouls & yellow/red card distribution', () => {
    let fouls = 0;
    let yellows = 0;
    let reds = 0;
    // Simulate 38 contested tackles across 90 minutes spanning clean, late, and rare behind challenges
    for (let i = 0; i < 38; i++) {
      const isSlide = i % 3 === 0;
      const ballFirst = i % 2 === 0;
      const distToBall = 0.7 + (i % 7) * 0.28;
      const contactSpeed = 4.5 + (i % 6) * 1.45;
      const res = evaluateTackleAndFoul({
        distToBall,
        ballPlayedFirst: ballFirst,
        isSlide,
        isShoulderCharge: !isSlide && i % 2 === 1,
        contactSpeed,
        tacklerFromBehind: i % 19 === 0,
        inPenaltyBox: i % 15 === 0,
        isLastDefender: false,
        stopsPromisingAttack: i % 11 === 0,
        tacklerExistingYellows: 0,
        victimRetainsPossession: i % 7 === 0,
        hasSlideSkill: i % 4 === 0,
        tacklerDefAttr: 78,
      });
      if (res.isFoul) fouls++;
      if (res.yellowCard) yellows++;
      if (res.redCard) reds++;
    }
    expect(fouls).toBeGreaterThanOrEqual(8);
    expect(fouls).toBeLessThanOrEqual(20);
    expect(yellows).toBeGreaterThanOrEqual(1);
    expect(yellows).toBeLessThanOrEqual(7);
    expect(reds).toBeLessThanOrEqual(1);
  });
});

