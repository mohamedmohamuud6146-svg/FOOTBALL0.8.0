import { describe, expect, it } from 'vitest';
import type { PlayerProfile } from '../../src/types/game';
import {
  deriveGoalkeeperAttributes,
  evaluateShotDifficultyAndGkSave,
} from '../../src/game/goalkeeperEngine';
import {
  evaluateDefenderPressure,
  evaluateTackleAndFoul,
} from '../../src/game/physicalDuelEngine';
import { derivePlayerPhysicsProfile } from '../../src/game/movementPhysics';
import { computeDynamicTacticModifiers } from '../../src/game/tacticsSystem';
import { ALL_ANIMATION_STATES } from '../../src/game/animationSystem';

function makePlayer(overrides: Partial<PlayerProfile> = {}): PlayerProfile {
  return {
    id: overrides.id ?? 'p_test',
    name: overrides.name ?? 'Test Player',
    nameAr: overrides.nameAr ?? 'لاعب اختبار',
    shirtName: overrides.shirtName ?? 'TEST',
    number: overrides.number ?? 1,
    position: overrides.position ?? 'GK',
    ovr: overrides.ovr ?? 86,
    rarity: overrides.rarity ?? 'EPIC',
    style: overrides.style ?? 'DEFENSIVE_GK',
    preferredFoot: overrides.preferredFoot ?? 'R',
    heightCm: overrides.heightCm ?? 192,
    skinTone: overrides.skinTone ?? '#d9a47a',
    hairColor: overrides.hairColor ?? '#2b1f18',
    hairStyle: overrides.hairStyle ?? 'short',
    bootColor: overrides.bootColor ?? '#111827',
    club: overrides.club ?? 'Test FC',
    level: overrides.level ?? 1,
    skills: overrides.skills ?? [],
    attrs: {
      pac: 68,
      acc: 74,
      sho: 60,
      pas: 78,
      dri: 72,
      def: 84,
      phy: 84,
      sta: 86,
      cur: 60,
      pos: 88,
      ...(overrides.attrs ?? {}),
    },
    ...(overrides.faceSeed !== undefined ? { faceSeed: overrides.faceSeed } : {}),
    ...(overrides.prototypeId !== undefined ? { prototypeId: overrides.prototypeId } : {}),
    ...(overrides.facialHair !== undefined ? { facialHair: overrides.facialHair } : {}),
  };
}

describe('AAA Gameplay Overhaul — Goalkeeper, Physics, Pressure, Referee & Tactics', () => {
  it('derives 12 distinct Goalkeeper attributes and separates elite vs weaker keepers', () => {
    const elite = deriveGoalkeeperAttributes(
      makePlayer({ id: 'gk_elite', ovr: 93, heightCm: 199, rarity: 'LEGEND', attrs: { pac: 70, acc: 86, sho: 60, pas: 86, dri: 72, def: 90, phy: 92, sta: 88, cur: 55, pos: 94 } }),
    );
    const average = deriveGoalkeeperAttributes(
      makePlayer({ id: 'gk_avg', ovr: 72, heightCm: 184, rarity: 'STANDARD', attrs: { pac: 55, acc: 64, sho: 45, pas: 64, dri: 58, def: 70, phy: 72, sta: 76, cur: 40, pos: 70 } }),
    );
    expect(Object.keys(elite)).toHaveLength(12);
    expect(elite.reflexes).toBeGreaterThan(average.reflexes);
    expect(elite.positioning).toBeGreaterThan(average.positioning);
    expect(elite.handling).toBeGreaterThan(average.handling);
    expect(elite.aerial).toBeGreaterThan(average.aerial);
    expect(elite.distribution).toBeGreaterThan(average.distribution);
  });

  it('saves ordinary central shots to a positioned GK far more reliably than corner shots, while still allowing central goals under chaos', () => {
    const gk = makePlayer({ id: 'gk_1', ovr: 86 });
    const base = {
      gkProfile: gk,
      gkZ: 0,
      gkX: 50.5,
      gkDiving: false,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 38,
      ballY: 1.1,
      ballZ: 0,
      ballVx: 24,
      ballVy: 1.2,
      ballVz: 0,
      ballSpinY: 0,
      ballTopspin: 1.0,
      shotDist: 14.5,
      isScreened: false,
      isDeflected: false,
      isOneOnOne: false,
      isHeader: false,
      isVolley: false,
      isCloseRange: false,
      isKnuckleball: false,
      isCurved: false,
      isLowDriven: false,
      difficultyReflex: 0.72,
      rng: () => 0.5,
    };

    const central = evaluateShotDifficultyAndGkSave(base);
    const topCorner = evaluateShotDifficultyAndGkSave({
      ...base,
      gkZ: -0.6,
      ballVz: 21,
      ballVy: 5.5,
      ballVx: 28,
      isCurved: true,
    });
    const centralMisposDeflected = evaluateShotDifficultyAndGkSave({
      ...base,
      gkZ: 2.8,
      ballVx: 33,
      isScreened: true,
      isDeflected: true,
      isCloseRange: true,
      shotDist: 6.5,
      rng: () => 0.85,
    });

    expect(central.isCentralShot).toBe(true);
    expect(central.saved).toBe(true);
    expect(central.saveProbability).toBeGreaterThan(topCorner.saveProbability);
    expect(topCorner.shotDifficulty).toBeGreaterThan(central.shotDifficulty);
    // Central shot MUST still be able to score under bad positioning / deflection / screening!
    expect(centralMisposDeflected.isCentralShot).toBe(true);
    expect(centralMisposDeflected.saved).toBe(false);
    expect(centralMisposDeflected.outcome).toBe('GOAL_BEATEN');
  });

  it('produces varied biomechanical GK save outcomes (catch, foot, tip-post, punch, spill)', () => {
    const gk = makePlayer({ id: 'gk_var', ovr: 85 });
    const common = {
      gkProfile: gk,
      gkX: 50.5,
      gkDiving: true,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 46,
      ballY: 0.3,
      ballZ: 0.9,
      ballVx: 25,
      ballVy: 0.1,
      ballVz: 0,
      ballSpinY: 0,
      ballTopspin: 0.5,
      shotDist: 10,
      isScreened: false,
      isDeflected: false,
      isOneOnOne: false,
      isHeader: false,
      isVolley: false,
      isCloseRange: false,
      isKnuckleball: false,
      isCurved: false,
      isLowDriven: true,
      difficultyReflex: 0.8,
      rng: () => 0.12,
    };

    const footSave = evaluateShotDifficultyAndGkSave({ ...common, gkZ: 0.1 });
    expect(footSave.outcome).toBe('SAVE_FOOT');

    const tipPost = evaluateShotDifficultyAndGkSave({
      ...common,
      gkZ: 1.6,
      ballZ: 3.1,
      ballY: 2.15,
      ballVy: 0.4,
      isLowDriven: false,
      isCurved: true,
    });
    expect(tipPost.outcome).toBe('SAVE_TIP_POST');

    const spill = evaluateShotDifficultyAndGkSave({
      ...common,
      gkZ: 0.9,
      ballVx: 30,
      isLowDriven: false,
      isKnuckleball: true,
      rng: () => 0.05,
    });
    expect(['SAVE_SPILL_REBOUND', 'SAVE_BODY_BLOCK', 'SAVE_TWO_HAND']).toContain(spill.outcome);
  });

  it('keeps 99 PAC vs 75 PAC meaningfully faster without bullet-like multipliers', () => {
    const fast = derivePlayerPhysicsProfile(
      makePlayer({ position: 'LW', heightCm: 175, attrs: { pac: 99, acc: 98, dri: 92, phy: 68, sho: 86, pas: 82, def: 42, sta: 88, cur: 84, pos: 88 } }),
      95,
    );
    const medium = derivePlayerPhysicsProfile(
      makePlayer({ position: 'CM', heightCm: 182, attrs: { pac: 75, acc: 74, dri: 82, phy: 76, sho: 74, pas: 86, def: 72, sta: 88, cur: 78, pos: 84 } }),
      95,
    );
    const ratio = fast.sprintSpeed / medium.sprintSpeed;
    expect(ratio).toBeGreaterThan(1.07);
    expect(ratio).toBeLessThan(1.18);

    const tired = derivePlayerPhysicsProfile(
      makePlayer({ position: 'LW', heightCm: 175, attrs: { pac: 99, acc: 98, dri: 92, phy: 68, sho: 86, pas: 82, def: 42, sta: 88, cur: 84, pos: 88 } }),
      25,
    );
    expect(tired.sprintSpeed).toBeLessThan(fast.sprintSpeed * 0.92);
    // Tactical non-sprint pacing: jogging without Sprint held stays markedly slower than sprinting
    expect(medium.jogSpeed).toBeLessThan(medium.sprintSpeed * 0.58);
    expect(medium.walkSpeed).toBeLessThan(2.2);
  });

  it('evaluates contextual defender pressure levels and attacker resistance', () => {
    const tank = makePlayer({ id: 'att_tank', position: 'ST', attrs: { pac: 80, acc: 80, dri: 86, phy: 95, sho: 90, pas: 74, def: 45, sta: 90, cur: 70, pos: 90 } });
    const lightDef = makePlayer({ id: 'def_l', position: 'RB', attrs: { pac: 82, acc: 82, dri: 70, phy: 66, sho: 55, pas: 72, def: 68, sta: 84, cur: 55, pos: 72 } });
    const strongCB = makePlayer({ id: 'def_cb', position: 'CB', attrs: { pac: 78, acc: 78, dri: 64, phy: 92, sho: 45, pas: 68, def: 91, sta: 88, cur: 48, pos: 90 } });

    const none = evaluateDefenderPressure({
      attacker: tank, attackerX: 0, attackerZ: 0, attackerVx: 4, attackerVz: 0, attackerYaw: Math.PI / 2, attackerStamina: 95, attackerShielding: false,
      nearbyDefenders: [{ profile: lightDef, x: 10, z: 0, vx: 0, vz: 0, isSliding: false }],
    });
    expect(none.level).toBe('NONE');

    const shoulder = evaluateDefenderPressure({
      attacker: tank, attackerX: 0, attackerZ: 0, attackerVx: 4, attackerVz: 0, attackerYaw: Math.PI / 2, attackerStamina: 95, attackerShielding: true,
      nearbyDefenders: [{ profile: lightDef, x: 0.4, z: 1.4, vx: 3.5, vz: -2.0, isSliding: false }],
    });
    expect(shoulder.level).toBe('SHOULDER_PRESSURE');
    expect(shoulder.attackerResisted).toBe(true);

    const frontalBlock = evaluateDefenderPressure({
      attacker: lightDef, attackerX: 0, attackerZ: 0, attackerVx: 5, attackerVz: 0, attackerYaw: Math.PI / 2, attackerStamina: 90, attackerShielding: false,
      nearbyDefenders: [{ profile: strongCB, x: 1.35, z: 0.1, vx: -1.5, vz: 0, isSliding: false }],
    });
    expect(frontalBlock.attackerResisted).toBe(false);
    expect(frontalBlock.speedMult).toBeLessThan(0.86);

    const dbl = evaluateDefenderPressure({
      attacker: tank, attackerX: 0, attackerZ: 0, attackerVx: 4, attackerVz: 0, attackerYaw: Math.PI / 2, attackerStamina: 95, attackerShielding: false,
      nearbyDefenders: [
        { profile: lightDef, x: 1.6, z: 0.5, vx: 0, vz: 0, isSliding: false },
        { profile: lightDef, x: -1.4, z: -0.9, vx: 0, vz: 0, isSliding: false },
      ],
    });
    expect(dbl.level).toBe('DOUBLE_TEAM');
  });

  it('applies FIFA Law 12 foul decisions, advantage rule, second yellow & DOGSO red', () => {
    const clean = evaluateTackleAndFoul({
      distToBall: 0.8, ballPlayedFirst: true, isSlide: true, isShoulderCharge: false,
      contactSpeed: 6.0, tacklerFromBehind: false, inPenaltyBox: false, isLastDefender: false,
      stopsPromisingAttack: false, tacklerExistingYellows: 0, victimRetainsPossession: false,
      hasSlideSkill: true, tacklerDefAttr: 88,
    });
    expect(clean.isFoul).toBe(false);
    expect(clean.decision).toBe('CLEAN_TACKLE');

    const advantage = evaluateTackleAndFoul({
      distToBall: 2.0, ballPlayedFirst: false, isSlide: false, isShoulderCharge: false,
      contactSpeed: 6.2, tacklerFromBehind: false, inPenaltyBox: false, isLastDefender: false,
      stopsPromisingAttack: false, tacklerExistingYellows: 0, victimRetainsPossession: true,
      hasSlideSkill: false, tacklerDefAttr: 72,
    });
    expect(advantage.isFoul).toBe(true);
    expect(advantage.decision).toBe('PLAY_ON_ADVANTAGE');
    expect(advantage.advantagePlayed).toBe(true);

    const secondYellow = evaluateTackleAndFoul({
      distToBall: 1.9, ballPlayedFirst: false, isSlide: true, isShoulderCharge: false,
      contactSpeed: 5.8, tacklerFromBehind: false, inPenaltyBox: false, isLastDefender: false,
      stopsPromisingAttack: true, tacklerExistingYellows: 1, victimRetainsPossession: false,
      hasSlideSkill: false, tacklerDefAttr: 72,
    });
    expect(secondYellow.yellowCard).toBe(true);
    expect(secondYellow.redCard).toBe(true);
    expect(secondYellow.decision).toBe('SECOND_YELLOW_RED');

    const dogso = evaluateTackleAndFoul({
      distToBall: 2.6, ballPlayedFirst: false, isSlide: true, isShoulderCharge: false,
      contactSpeed: 9.2, tacklerFromBehind: true, inPenaltyBox: false, isLastDefender: true,
      stopsPromisingAttack: true, tacklerExistingYellows: 0, victimRetainsPossession: false,
      hasSlideSkill: false, tacklerDefAttr: 72,
    });
    expect(dogso.redCard).toBe(true);
    expect(dogso.decision).toBe('STRAIGHT_RED');
  });

  it('shifts team tactics dynamically by scoreline, clock, red cards, and fatigue', () => {
    const chasing = computeDynamicTacticModifiers({ scoreDiff: -1, matchProgress: 0.88, avgStamina: 74, sentOffCount: 0 });
    expect(chasing.mentalityShift).toBe('ATTACK');
    expect(chasing.lineHeightDelta).toBeGreaterThan(0);

    const protecting = computeDynamicTacticModifiers({ scoreDiff: 1, matchProgress: 0.90, avgStamina: 72, sentOffCount: 0 });
    expect(protecting.mentalityShift).toBe('DEFEND');
    expect(protecting.lineHeightDelta).toBeLessThan(0);

    const tenMenTired = computeDynamicTacticModifiers({ scoreDiff: 0, matchProgress: 0.78, avgStamina: 38, sentOffCount: 1 });
    expect(tenMenTired.lineHeightDelta).toBeLessThan(-10);
    expect(tenMenTired.aggressionDelta).toBeLessThan(-10);
  });

  it('contains unique, comprehensive procedural animation states across all football categories', () => {
    const unique = new Set(ALL_ANIMATION_STATES);
    expect(unique.size).toBe(ALL_ANIMATION_STATES.length);
    expect(ALL_ANIMATION_STATES.length).toBeGreaterThanOrEqual(160);
    expect(ALL_ANIMATION_STATES).toContain('GK_CLOSE_REACTION');
    expect(ALL_ANIMATION_STATES).toContain('DEF_SHOULDER_CHALLENGE');
    expect(ALL_ANIMATION_STATES).toContain('SHOOT_KNUCKLE');
    expect(ALL_ANIMATION_STATES).toContain('CTRL_SHIELD_BALL');
  });

  it('switches GK handling to punch/parry/rebound realism on wet rain or snow pitches', () => {
    const gk = makePlayer({ id: 'gk_wet', ovr: 86 });
    const dry = evaluateShotDifficultyAndGkSave({
      gkProfile: gk,
      gkZ: 0,
      gkX: 50.5,
      gkDiving: false,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 38,
      ballY: 1.7,
      ballZ: 0,
      ballVx: 24.5,
      ballVy: 0.4,
      ballVz: 0,
      ballSpinY: 0,
      ballTopspin: 1.0,
      shotDist: 14.5,
      isScreened: false,
      isDeflected: false,
      isOneOnOne: false,
      isHeader: false,
      isVolley: false,
      isCloseRange: false,
      isKnuckleball: false,
      isCurved: false,
      isLowDriven: false,
      isWetSurface: false,
      difficultyReflex: 0.72,
      rng: () => 0.4,
    });
    const wet = evaluateShotDifficultyAndGkSave({
      gkProfile: gk,
      gkZ: 0,
      gkX: 50.5,
      gkDiving: false,
      goalX: 52.5,
      goalWidth: 7.32,
      goalHeight: 2.44,
      ballX: 38,
      ballY: 1.7,
      ballZ: 0,
      ballVx: 24.5,
      ballVy: 0.4,
      ballVz: 0,
      ballSpinY: 0,
      ballTopspin: 1.0,
      shotDist: 14.5,
      isScreened: false,
      isDeflected: false,
      isOneOnOne: false,
      isHeader: false,
      isVolley: false,
      isCloseRange: false,
      isKnuckleball: false,
      isCurved: false,
      isLowDriven: false,
      isWetSurface: true,
      difficultyReflex: 0.72,
      rng: () => 0.4,
    });
    expect(dry.caught).toBe(true);
    expect(wet.saved).toBe(true);
    expect(wet.caught).toBe(false);
    expect(['SAVE_PUNCH', 'SAVE_BODY_BLOCK', 'SAVE_TWO_HAND', 'SAVE_SPILL_REBOUND']).toContain(wet.outcome);
  });
});
