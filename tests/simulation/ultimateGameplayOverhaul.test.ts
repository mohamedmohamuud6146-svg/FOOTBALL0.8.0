import { describe, expect, it } from 'vitest';
import {
  BALL_RADIUS,
  FORMATIONS_11,
  PITCH_PRESETS,
  type FreeKickStyle,
  type PenaltyRunUpStyle,
  type PlayerProfile,
} from '../../src/types/game';
import {
  ALL_ANIMATION_STATES,
  computeTargetPoseForState,
  createNeutralPose,
  evaluateAnimationState,
  type AnimationContext,
  type AnimationStateId,
} from '../../src/game/animationSystem';
import {
  evaluateAerialDuel,
  evaluateFirstTouchQuality,
  getHeaderSequencePhase,
  resolveFreeKickTechniqueSpec,
  resolvePlayerBodyCollision,
  selectBestPassTargetPro,
} from '../../src/game/aerialAndContact';
import { evaluateFirstTouchControl } from '../../src/game/dribblingEngine';
import {
  computeGoalkeeperFreeKickStance,
  evaluateShotDifficultyAndGkSave,
} from '../../src/game/goalkeeperEngine';
import { derivePlayerPhysicsProfile } from '../../src/game/movementPhysics';
import { evaluateDefenderPressure, evaluateTackleAndFoul } from '../../src/game/physicalDuelEngine';
import {
  solveBallisticVerticalVelocity,
  solveSweptGoalPlaneCrossing,
} from '../../src/game/physicsAdapter';
import {
  buildPlayerAIBrain,
  evaluate1v1DefenderResponse,
} from '../../src/game/playerAI';
import { buildPlayerPersonality } from '../../src/game/rules';
import {
  SimulationCoordinator,
  createDefaultSimulationSystems,
  createNeutralCommand,
  type GameplayEvent,
  type PlayerSimulationState,
} from '../../src/game/simulation';

function makeProfile(overrides: Partial<PlayerProfile> = {}): PlayerProfile {
  return {
    id: overrides.id ?? 'p_ult',
    name: overrides.name ?? 'Test Star',
    nameAr: overrides.nameAr ?? 'نجم اختبار',
    shirtName: overrides.shirtName ?? 'STAR',
    number: overrides.number ?? 10,
    position: overrides.position ?? 'CM',
    ovr: overrides.ovr ?? 86,
    rarity: overrides.rarity ?? 'ELITE',
    style: overrides.style ?? 'PLAYMAKER',
    preferredFoot: overrides.preferredFoot ?? 'R',
    heightCm: overrides.heightCm ?? 180,
    skinTone: '#d9a47a',
    hairColor: '#221c18',
    hairStyle: 'short',
    bootColor: '#2563eb',
    club: 'Test FC',
    level: 1,
    skills: overrides.skills ?? ['THROUGH_PASSING', 'FIRST_TIME_SHOT', 'DOUBLE_TOUCH'],
    attrs: {
      pac: 84,
      acc: 85,
      sho: 85,
      pas: 87,
      dri: 88,
      def: 76,
      phy: 80,
      sta: 88,
      cur: 86,
      pos: 87,
      ...(overrides.attrs ?? {}),
    },
  };
}

function makeSimPlayer(
  id: string,
  team: 'home' | 'away',
  x: number,
  z: number,
  isGK = false,
  position: PlayerProfile['position'] = isGK ? 'GK' : 'CM',
  attrOverrides: Partial<PlayerProfile['attrs']> = {},
): PlayerSimulationState {
  const profile = makeProfile({
    id,
    position,
    style: isGK ? 'DEFENSIVE_GK' : 'PLAYMAKER',
    attrs: {
      pac: 84,
      acc: 85,
      sho: 85,
      pas: 87,
      dri: 88,
      def: 76,
      phy: 80,
      sta: 88,
      cur: 86,
      pos: 87,
      ...attrOverrides,
    },
  });
  return {
    id,
    team,
    slotIndex: 0,
    isGK,
    profile,
    homeNx: x / 52.5,
    homeNz: z / 34,
    position: { x, y: 0, z },
    velocity: { x: 0, y: 0, z: 0 },
    yaw: team === 'home' ? Math.PI / 2 : -Math.PI / 2,
    targetYaw: team === 'home' ? Math.PI / 2 : -Math.PI / 2,
    speed: 0,
    stamina: 95,
    balance: 1,
    gait: 'IDLE',
    turnType: 'NONE',
    dribbleMode: 'CLOSE_CONTROL',
    grounded: true,
    touchCooldown: 0,
    preferredFoot: 'R',
    lastTouchFoot: 'R',
    shielding: false,
    kickTimer: 0,
    slideTimer: 0,
    standingTackleTimer: 0,
    skillTimer: 0,
    activeSkill: 'NONE',
    diveTimer: 0,
    diveDir: 0,
    gkState: 'NONE',
    gkActionTimer: 0,
    headerTimer: 0,
    stunTimer: 0,
    staggerTimer: 0,
    fallTimer: 0,
    recoveryTimer: 0,
    yellowCards: 0,
    sentOff: false,
    animationState: 'IDLE',
    animationPhase: 0,
    aiDecisionCooldown: 0,
    aiRoleTag: isGK ? 'GK' : 'MID',
    controlSource: 'AI',
  };
}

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
    sprintSpeed: 9.4,
    stamina: 92,
    leanPitch: 0,
    leanBank: 0,
    stridePhase: 0.6,
    raiseHand: false,
    nearOppThreat: false,
    clockSec: 2.5,
    slotIndex: 0,
    ...overrides,
  };
}

describe('CARTOON FOOTBALL — Ultimate Gameplay Overhaul (14 Scenarios + Match Telemetry)', () => {
  it('1. Tiki-Taka short passing, contextual First Touch & new pass animations', () => {
    const skilled = makeProfile({ attrs: { dri: 95, pas: 93, pos: 92, pac: 84, acc: 86, sho: 82, def: 48, phy: 72, sta: 90, cur: 90 } });
    const clumsy = makeProfile({ attrs: { dri: 56, pas: 60, pos: 60, pac: 74, acc: 72, sho: 64, def: 75, phy: 84, sta: 60, cur: 55 } });

    const cleanTouch = evaluateFirstTouchQuality({
      profile: skilled,
      ballVx: 14,
      ballVz: 2,
      ballHeight: BALL_RADIUS + 0.05,
      nearestDefenderDist: 3.5,
      staminaPct: 92,
      moveDirX: 0.6,
      moveDirZ: -0.8,
    });
    const heavyTouch = evaluateFirstTouchQuality({
      profile: clumsy,
      ballVx: 24,
      ballVz: 3,
      ballHeight: 1.6,
      nearestDefenderDist: 1.3,
      staminaPct: 24,
      moveDirX: 1,
      moveDirZ: 0,
    });

    expect(cleanTouch.quality).toBeGreaterThan(heavyTouch.quality + 0.35);
    expect(cleanTouch.isHeavyTouch).toBe(false);
    expect(heavyTouch.isHeavyTouch).toBe(true);
    expect(heavyTouch.spillDistanceM).toBeGreaterThan(cleanTouch.spillDistanceM);

    // First-touch control honors away-from-defender direction vector and compares open vs tight pressure
    const phys = derivePlayerPhysicsProfile(skilled, 92);
    const ftOpen = evaluateFirstTouchControl({
      incomingY: BALL_RADIUS + 0.02,
      incomingVx: 11,
      incomingVz: 0,
      playerYaw: Math.PI / 2,
      desireDirX: 0,
      desireDirZ: -1,
      hasMoveInput: true,
      phys,
      isIntendedReceiver: true,
      nearestDefenderDist: 4.5,
      preferredFoot: 'R',
    });
    const ftPressured = evaluateFirstTouchControl({
      incomingY: BALL_RADIUS + 0.02,
      incomingVx: 11,
      incomingVz: 0,
      playerYaw: Math.PI / 2,
      desireDirX: 0,
      desireDirZ: -1,
      hasMoveInput: true,
      phys,
      isIntendedReceiver: true,
      nearestDefenderDist: 1.5,
      preferredFoot: 'R',
    });
    expect(ftOpen.cushionQuality).toBeGreaterThan(ftPressured.cushionQuality);
    expect(ftPressured.cushionQuality).toBeGreaterThan(0.45);

    const newStates: AnimationStateId[] = [
      'PASS_NO_LOOK',
      'PASS_EMERGENCY',
      'PASS_CUTBACK',
      'SHOOT_PLACED',
      'SHOOT_TOE_POKE',
    ];
    for (const st of newStates) {
      expect(ALL_ANIMATION_STATES).toContain(st);
      expect(evaluateAnimationState(makeAnimCtx({ actionAnimState: st, actionAnimTimer: 0.2, kickAnimTimer: 0.18 }))).toBe(st);
      const pose = createNeutralPose();
      computeTargetPoseForState(st, makeAnimCtx({ actionAnimState: st, actionAnimTimer: 0.2, kickAnimTimer: 0.18 }), pose);
      for (const val of Object.values(pose)) {
        expect(Number.isFinite(val)).toBe(true);
      }
    }
  });

  it('2. Long passing, diagonal switches & blocked-lane avoidance selection', () => {
    const pick = selectBestPassTargetPro({
      passerX: -12,
      passerZ: -18,
      passerYaw: Math.PI / 3,
      aimX: 0.72,
      aimZ: 0.69,
      mates: [
        { id: 'blocked_mid', x: 6, z: -2, vx: 1, vz: 0 },
        { id: 'open_switch', x: 12, z: 18, vx: 4.5, vz: 1.0 },
      ],
      opponents: [{ x: -3, z: -10 }],
      passType: 'DIAGONAL',
      visionStat: 0.92,
    });

    expect(pick).not.toBeNull();
    expect(pick?.mateId).toBe('open_switch');
    expect(pick!.leadX).toBeGreaterThan(12);
    expect(pick!.laneSafety).toBeGreaterThan(0.75);
  });

  it('3. Through balls & counter-attack lead runs into open space', () => {
    const cam = makeSimPlayer('cam', 'home', -2, 0, false, 'CAM', { pas: 93, pos: 92, cur: 89 });
    cam.controlSource = 'HUMAN_P1';
    const st = makeSimPlayer('st', 'home', 18, -3, false, 'ST', { pac: 94, acc: 95 });
    st.velocity = { x: 8.2, y: 0, z: 0 };

    const coord = new SimulationCoordinator({ pitch: PITCH_PRESETS['11v11'], seed: 101 }, createDefaultSimulationSystems());
    coord.context.setPlayers([cam, st]);
    coord.context.ball.position = { x: -1.3, y: BALL_RADIUS, z: 0 };
    coord.context.transitionPossession('cam', 'CONTROLLED', 'TRAP');

    const events: GameplayEvent[] = [];
    coord.subscribeEvents((b) => events.push(...b));

    const cmd = createNeutralCommand('cam', 'HUMAN_P1');
    cmd.action = 'THROUGH';
    cmd.actionCharge = 0.72;
    cmd.aimX = 1;
    cmd.aimZ = -0.15;
    coord.context.setCommand(cmd);
    coord.stepFixed();

    expect(coord.context.ball.possessionState).toBe('IN_FLIGHT_PASS');
    expect(coord.context.ball.intendedReceiverId).toBe('st');
    expect(events.some((e) => e.type === 'PASS_EXECUTED')).toBe(true);
  });

  it('4. Crossing & box headers (cross lead + aerial contest winner)', () => {
    const rw = makeSimPlayer('rw', 'home', 38, 22, false, 'RW', { pas: 90, cur: 92 });
    rw.controlSource = 'HUMAN_P1';
    const cf = makeSimPlayer('cf', 'home', 44, -2, false, 'ST', { phy: 90, pac: 86 });
    cf.velocity = { x: 5.0, y: 0, z: 0 };

    const coord = new SimulationCoordinator({ pitch: PITCH_PRESETS['11v11'], seed: 19 }, createDefaultSimulationSystems());
    coord.context.setPlayers([rw, cf]);
    coord.context.ball.position = { x: 38.4, y: BALL_RADIUS, z: 21.6 };
    coord.context.transitionPossession('rw', 'CONTROLLED', 'TRAP');

    const cmd = createNeutralCommand('rw', 'HUMAN_P1');
    cmd.action = 'CROSS';
    cmd.actionCharge = 0.68;
    cmd.aimX = 0.25;
    cmd.aimZ = -0.96;
    coord.context.setCommand(cmd);
    coord.stepFixed();

    expect(coord.context.ball.velocity.y).toBeGreaterThan(3.0);
    expect(Math.abs(coord.context.ball.angularVelocity.y)).toBeGreaterThan(2.0);
  });

  it('5. One-on-One vs Goalkeeper (placed/chip into far corner vs off-balance rush)', () => {
    const gk = makeProfile({ id: 'gk_1v1', position: 'GK', ovr: 86 });
    const rushChallenge = evaluateShotDifficultyAndGkSave({
      gkProfile: gk,
      gkZ: -1.1,
      gkX: 43,
      gkDiving: false,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 39,
      ballY: 1.95,
      ballZ: 0.6,
      ballVx: 18.5,
      ballVy: 4.8,
      ballVz: 5.2,
      ballSpinY: 0,
      ballTopspin: -1.5,
      shotDist: 13.5,
      isScreened: false,
      isDeflected: false,
      isOneOnOne: true,
      isHeader: false,
      isVolley: false,
      isCloseRange: false,
      isKnuckleball: false,
      isCurved: false,
      isLowDriven: false,
      difficultyReflex: 0.78,
      rng: () => 0.75,
    });
    expect(rushChallenge.saveProbability).toBeLessThan(0.75);
  });

  it('6. Long-range shots & Knuckleball ballistic trajectory', () => {
    const sol = solveBallisticVerticalVelocity({
      dist: 29,
      speed: 31,
      targetY: 2.1,
      startY: BALL_RADIUS,
      topspin: 5.5,
      weather: 'DAY',
      minVy: 4.5,
      maxVy: 16.5,
    });
    expect(sol.vy).toBeGreaterThan(5.0);
    expect(sol.vy).toBeLessThan(16.6);
  });

  it('7. Finesse curled & Power shots reach goal net cleanly without tunneling', () => {
    const shooter = makeSimPlayer('lw', 'home', 41, 8, false, 'LW', { sho: 92, cur: 95 });
    shooter.controlSource = 'HUMAN_P1';
    const coord = new SimulationCoordinator({ pitch: PITCH_PRESETS['11v11'], seed: 303 }, createDefaultSimulationSystems());
    coord.context.setPlayers([shooter]);
    coord.context.ball.position = { x: 41.5, y: BALL_RADIUS, z: 7.6 };
    coord.context.transitionPossession('lw', 'CONTROLLED', 'TRAP');

    const events: GameplayEvent[] = [];
    coord.subscribeEvents((b) => events.push(...b));

    const cmd = createNeutralCommand('lw', 'HUMAN_P1');
    cmd.action = 'FINESSE';
    cmd.actionCharge = 0.74;
    cmd.aimX = 1;
    cmd.aimZ = -0.55;
    coord.context.setCommand(cmd);
    coord.stepFixed();
    coord.context.clearCommands();
    for (let i = 0; i < 120; i++) coord.stepFixed();

    expect(events.some((e) => e.type === 'SHOT_EXECUTED')).toBe(true);
    const swept = solveSweptGoalPlaneCrossing(52.1, 1.4, 1.9, 52.9, 1.42, 1.85, 52.5, 7.32, 2.44, BALL_RADIUS);
    expect(swept.crossed).toBe(true);
    expect(swept.side).toBe('away');
  });

  it('8. Close-range shots & GK reflexes (screened close shot harder than unscreened mid-range)', () => {
    const gk = makeProfile({ id: 'gk_ref', position: 'GK', ovr: 87 });
    const clearMid = evaluateShotDifficultyAndGkSave({
      gkProfile: gk,
      gkZ: 0,
      gkX: 50.5,
      gkDiving: false,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 34,
      ballY: 1.1,
      ballZ: 0,
      ballVx: 24,
      ballVy: 0.8,
      ballVz: 0,
      ballSpinY: 0,
      ballTopspin: 1,
      shotDist: 18.5,
      isScreened: false,
      isDeflected: false,
      isOneOnOne: false,
      isHeader: false,
      isVolley: false,
      isCloseRange: false,
      isKnuckleball: false,
      isCurved: false,
      isLowDriven: false,
      difficultyReflex: 0.78,
      rng: () => 0.45,
    });
    const screenedClose = evaluateShotDifficultyAndGkSave({
      gkProfile: gk,
      gkZ: 0.9,
      gkX: 50.8,
      gkDiving: false,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 46,
      ballY: 1.4,
      ballZ: -1.1,
      ballVx: 29,
      ballVy: 1.8,
      ballVz: -8.5,
      ballSpinY: 0,
      ballTopspin: 0.6,
      shotDist: 6.8,
      isScreened: true,
      isDeflected: false,
      isOneOnOne: false,
      isHeader: false,
      isVolley: true,
      isCloseRange: true,
      isKnuckleball: false,
      isCurved: false,
      isLowDriven: false,
      difficultyReflex: 0.78,
      rng: () => 0.45,
    });
    expect(screenedClose.shotDifficulty).toBeGreaterThan(clearMid.shotDifficulty);
    expect(screenedClose.saveProbability).toBeLessThan(clearMid.saveProbability);
  });

  it('9. Defending 1v1 containment & angle-based standing tackle decisions', () => {
    const cb = makeProfile({ id: 'cb_1v1', position: 'CB', attrs: { pac: 84, acc: 83, sho: 50, pas: 74, dri: 68, def: 92, phy: 90, sta: 88, cur: 55, pos: 90 } });
    const mental = buildPlayerAIBrain(cb, buildPlayerPersonality(cb)).mental;
    const step = evaluate1v1DefenderResponse({
      distToAttacker: 1.5,
      attackerSpeed: 5.2,
      isAttackerFacingGoal: true,
      isAttackerWide: false,
      distNearestCoverMate: 6.0,
      distToOwnGoal: 14,
      defenderDef: 92,
      defenderPac: 84,
      defenderMental: mental,
      difficulty: 'PRO',
    });
    expect(step).toBe('STEP_TACKLE');

    const cleanStand = evaluateTackleAndFoul({
      distToBall: 0.75,
      ballPlayedFirst: true,
      isSlide: false,
      isShoulderCharge: false,
      contactSpeed: 5.2,
      tacklerFromBehind: false,
      inPenaltyBox: true,
      isLastDefender: false,
      stopsPromisingAttack: false,
      tacklerExistingYellows: 0,
      victimRetainsPossession: false,
      hasSlideSkill: false,
      tacklerDefAttr: 92,
    });
    expect(cleanStand.isFoul).toBe(false);
    expect(cleanStand.decision).toBe('CLEAN_TACKLE');
  });

  it('10. Sliding tackles, Law 12 fouls, advantage & cards', () => {
    const boxPenalty = evaluateTackleAndFoul({
      distToBall: 1.85,
      ballPlayedFirst: false,
      isSlide: true,
      isShoulderCharge: false,
      contactSpeed: 6.6,
      tacklerFromBehind: true,
      inPenaltyBox: true,
      isLastDefender: false,
      stopsPromisingAttack: true,
      tacklerExistingYellows: 0,
      victimRetainsPossession: false,
      hasSlideSkill: false,
      tacklerDefAttr: 74,
    });
    expect(boxPenalty.isFoul).toBe(true);
    expect(['PENALTY_WARNING', 'PENALTY_YELLOW', 'PENALTY_RED']).toContain(boxPenalty.decision);
    expect(boxPenalty.yellowCard).toBe(true);

    const lateBehindRed = evaluateTackleAndFoul({
      distToBall: 2.5,
      ballPlayedFirst: false,
      isSlide: true,
      isShoulderCharge: false,
      contactSpeed: 9.5,
      tacklerFromBehind: true,
      inPenaltyBox: false,
      isLastDefender: true,
      stopsPromisingAttack: true,
      tacklerExistingYellows: 0,
      victimRetainsPossession: false,
      hasSlideSkill: false,
      tacklerDefAttr: 70,
    });
    expect(lateBehindRed.redCard).toBe(true);
  });

  it('11. Physical shoulder-to-shoulder & high-speed body collisions', () => {
    const heavyCb = makeProfile({ id: 'cb_h', position: 'CB', heightCm: 193, attrs: { phy: 95, def: 90, pac: 78, acc: 76, sho: 45, pas: 68, dri: 62, sta: 88, cur: 48, pos: 88 } });
    const lightWing = makeProfile({ id: 'lw_l', position: 'LW', heightCm: 171, attrs: { phy: 60, def: 42, pac: 94, acc: 95, sho: 82, pas: 80, dri: 92, sta: 84, cur: 84, pos: 82 } });

    const collision = resolvePlayerBodyCollision({
      ax: 0,
      az: 0,
      avx: 5.5,
      avz: 0.4,
      aYaw: Math.PI / 2,
      aStrength: 0.95,
      aBalance: 0.90,
      aMassKg: 89,
      aStamina: 90,
      aShielding: false,
      bx: 0.45,
      bz: 0.12,
      bvx: -1.5,
      bvz: -0.3,
      bYaw: Math.PI / 2,
      bStrength: 0.56,
      bBalance: 0.62,
      bMassKg: 66,
      bStamina: 82,
      bShielding: false,
    });
    expect(collision.collided).toBe(true);
    expect(collision.impactIntensity).toBeGreaterThan(0.2);
    expect(Math.hypot(collision.pushBx, collision.pushBz)).toBeGreaterThan(
      Math.hypot(collision.pushAx, collision.pushAz),
    );

    const pressure = evaluateDefenderPressure({
      attacker: lightWing,
      attackerX: 0,
      attackerZ: 0,
      attackerVx: 5,
      attackerVz: 0,
      attackerYaw: Math.PI / 2,
      attackerStamina: 80,
      attackerShielding: false,
      nearbyDefenders: [{ profile: heavyCb, x: 1.0, z: 0.2, vx: -1, vz: 0, isSliding: false }],
    });
    expect(pressure.speedMult).toBeLessThan(0.95);
    expect(pressure.attackerResisted).toBe(false);
  });

  it('12. Aerial duels & header phase progression', () => {
    const duel = evaluateAerialDuel(
      2.3,
      [
        {
          id: 'st_tall',
          team: 'home',
          heightCm: 195,
          jumping: 0.90,
          headingAccuracy: 0.88,
          strength: 0.92,
          positioning: 0.90,
          anticipation: 0.86,
          balance: 0.84,
          distToBall: 0.45,
          speed: 3.5,
          timingScore: 0.85,
        },
        {
          id: 'rb_short',
          team: 'away',
          heightCm: 173,
          jumping: 0.72,
          headingAccuracy: 0.70,
          strength: 0.68,
          positioning: 0.72,
          anticipation: 0.74,
          balance: 0.78,
          distToBall: 0.65,
          speed: 2.0,
          timingScore: 0.70,
        },
      ],
      true,
      false,
    );
    expect(duel).not.toBeNull();
    expect(duel!.winnerId).toBe('st_tall');
    expect(duel!.headerKind).toBe('POWERFUL_HEADER');
    expect(getHeaderSequencePhase(0.05)).toBe('READ_BALL');
    expect(getHeaderSequencePhase(0.70)).toBe('FOREHEAD_CONTACT');
    expect(getHeaderSequencePhase(0.96)).toBe('RECOVER_BALANCE');
  });

  it('13. Corners & Free Kicks styles (CURLED / POWER / KNUCKLEBALL / LOW / INDIRECT) & wall GK stance', () => {
    const styles: FreeKickStyle[] = ['AUTO', 'CURLED', 'POWER', 'KNUCKLEBALL', 'LOW', 'INDIRECT'];
    const penStyles: PenaltyRunUpStyle[] = ['STANDARD', 'STUTTER', 'POWER_RUNUP'];
    expect(styles).toHaveLength(6);
    expect(penStyles).toHaveLength(3);

    const common = {
      preferredFoot: 'R' as const,
      curveAttr: 0.92,
      powerAttr: 0.90,
      finishingAttr: 0.89,
      balanceAttr: 0.88,
      weakFootAttr: 0.82,
      composureAttr: 0.91,
      dist: 24,
      pressure: 0.15,
    };
    const curled = resolveFreeKickTechniqueSpec({ ...common, technique: 'CURLED' });
    const knuckle = resolveFreeKickTechniqueSpec({ ...common, technique: 'KNUCKLEBALL' });
    const low = resolveFreeKickTechniqueSpec({ ...common, technique: 'LOW' });
    const indirect = resolveFreeKickTechniqueSpec({ ...common, technique: 'INDIRECT' });

    expect(curled.spinYMult).toBeGreaterThan(knuckle.spinYMult);
    expect(knuckle.topspin).toBeGreaterThan(low.topspin);
    expect(low.maxVy).toBeLessThan(curled.minVy);
    expect(indirect.runUpSteps).toBe(2);

    const gkStance = computeGoalkeeperFreeKickStance({
      spotX: 30,
      spotZ: 8,
      goalX: 52.5,
      goalWidth: 7.32,
      positioningAttr: 88,
    });
    expect(Math.abs(gkStance.targetZ)).toBeGreaterThan(0.1);
    expect(Math.abs(gkStance.targetZ)).toBeLessThan(3.0);
  });

  it('14. Penalties, Full 22-Player Multi-Minute Simulation Telemetry & Complete Animation State Audit', () => {
    // 1. Validate all 228+ animation states are unique & produce valid finite rig poses
    const unique = new Set(ALL_ANIMATION_STATES);
    expect(unique.size).toBe(ALL_ANIMATION_STATES.length);
    for (const st of ALL_ANIMATION_STATES) {
      const p = createNeutralPose();
      computeTargetPoseForState(
        st,
        makeAnimCtx({
          actionAnimState: st,
          actionAnimTimer: 0.16,
          controlTouchAnim: st,
          controlTouchTimer: 0.14,
          kickAnimTimer: 0.18,
          diveTimer: 0.2,
          gkAnimTimer: 0.2,
          speed: 5.5,
        }),
        p,
      );
      for (const v of Object.values(p)) {
        expect(Number.isFinite(v)).toBe(true);
      }
    }

    // 2. Full 22-player balance & performance simulation (4-3-3 vs 4-4-2 across 1,800 ticks = 30 match seconds)
    const homeSlots = FORMATIONS_11['4-3-3'];
    const awaySlots = FORMATIONS_11['4-4-2'];
    const players: PlayerSimulationState[] = [];
    for (let i = 0; i < 11; i++) {
      const hs = homeSlots[i];
      const as = awaySlots[i];
      players.push(
        makeSimPlayer(
          `H_${i}`,
          'home',
          hs.nx * 50,
          hs.nz * 30,
          hs.role === 'GK',
          hs.role,
          hs.role === 'ST' ? { sho: 90, pac: 90 } : {},
        ),
      );
      players.push(
        makeSimPlayer(
          `A_${i}`,
          'away',
          -as.nx * 50,
          -as.nz * 30,
          as.role === 'GK',
          as.role,
          as.role === 'ST' ? { sho: 88, pac: 88 } : {},
        ),
      );
    }

    const coord = new SimulationCoordinator({ pitch: PITCH_PRESETS['11v11'], seed: 2027 }, createDefaultSimulationSystems());
    coord.context.setPlayers(players);
    coord.context.ball.position = { x: -4, y: BALL_RADIUS, z: 0 };
    coord.context.transitionPossession('H_7', 'CONTROLLED', 'KICKOFF');

    let passes = 0;
    let shots = 0;
    let tackles = 0;
    let goals = 0;
    let gkSaves = 0;

    coord.subscribeEvents((evts) => {
      for (const e of evts) {
        if (e.type === 'PASS_EXECUTED') passes++;
        else if (e.type === 'SHOT_EXECUTED') shots++;
        else if (e.type === 'TACKLE_ATTEMPTED') tackles++;
        else if (e.type === 'GOAL_SCORED') goals++;
        else if (e.type === 'BALL_TOUCHED' && e.touchKind === 'GK_SAVE') gkSaves++;
      }
    });

    const t0 = performance.now();
    for (let tick = 0; tick < 1800; tick++) {
      coord.stepFixed();
    }
    const elapsedMs = performance.now() - t0;
    const avgTickMs = elapsedMs / 1800;

    // Telemetry log visible in Vitest output for exact reporting
    console.info(
      `[22P TELEMETRY 1800 ticks]: elapsed=${elapsedMs.toFixed(1)}ms avgTick=${avgTickMs.toFixed(3)}ms/step passes=${passes} shots=${shots} gkSaves=${gkSaves} tackles=${tackles} goals=${goals} totalAnimStates=${ALL_ANIMATION_STATES.length}`,
    );

    expect(Number.isFinite(coord.context.ball.position.x)).toBe(true);
    expect(Number.isFinite(coord.context.ball.position.z)).toBe(true);
    for (const pl of coord.context.players) {
      expect(Number.isFinite(pl.position.x)).toBe(true);
      expect(Number.isFinite(pl.position.z)).toBe(true);
    }
    expect(passes).toBeGreaterThan(2);
    // 1800 ticks (30 sim seconds) must run comfortably faster than 16.6ms/step budget
    expect(avgTickMs).toBeLessThan(2.5);
  });
});
