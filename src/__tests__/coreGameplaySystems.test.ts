import { describe, expect, it } from 'vitest';
import {
  derivePlayerPhysicsProfile,
  stepCharacterLocomotion,
  type LocomotionState,
} from '../game/movementPhysics';
import { evaluateFirstTouchControl } from '../game/dribblingEngine';
import { resolvePlayerID } from '../game/playerID';
import type { PlayerProfile } from '../types/game';

function makePlayer(
  overrides: Omit<Partial<PlayerProfile>, 'attrs'> & { attrs?: Partial<PlayerProfile['attrs']> },
): PlayerProfile {
  const baseAttrs = {
    pac: 80,
    acc: 80,
    sho: 80,
    pas: 80,
    dri: 80,
    def: 60,
    phy: 75,
    sta: 82,
    cur: 78,
    pos: 80,
  };
  return {
    id: 'test-player',
    name: 'Test Player',
    nameAr: 'لاعب تجريبي',
    shirtName: 'TEST',
    number: 10,
    position: 'CAM',
    rarity: 'STANDARD',
    ovr: 82,
    heightCm: 178,
    preferredFoot: 'R',
    style: 'PLAYMAKER',
    skills: [],
    skinTone: '#c68642',
    hairColor: '#1c1917',
    hairStyle: 'short',
    bootColor: '#ffffff',
    club: 'Test FC',
    level: 1,
    ...overrides,
    attrs: { ...baseAttrs, ...(overrides.attrs ?? {}) },
  };
}

function makeLocoState(partial?: Partial<LocomotionState>): LocomotionState {
  return {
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
    ...partial,
  };
}

describe('Core Gameplay Subsystems — Locomotion, First Touch & Player ID', () => {
  it('computes footPlantGrip on sharp turns, sprintTransition on sprint, and slows acceleration during stumble recovery', () => {
    const profile = makePlayer({});
    const phys = derivePlayerPhysicsProfile(profile, 90);
    const dt = 1 / 60;

    // Sharp 90° cut at sprint speed activates foot-planting grip and body orientation offset
    const cut = stepCharacterLocomotion(
      makeLocoState({ vx: 0, vz: 8.5, yaw: 0 }),
      { moveX: 1, moveZ: 0, mag: 1, sprint: true, closeControl: false, jockey: false, hasBall: true, tempoMult: 1 },
      phys,
      dt,
    );
    expect(cut.footPlantGrip).toBeGreaterThan(0.5);
    expect(cut.sprintTransition).toBeGreaterThan(0.3);
    expect(Math.abs(cut.bodyOrientationDeg)).toBeGreaterThan(0);
    expect(cut.isRecoveringBalance).toBe(false);

    // Stumble recovery reduces acceleration & flags isRecoveringBalance
    const cleanAccel = stepCharacterLocomotion(
      makeLocoState({ vx: 0, vz: 2 }),
      { moveX: 0, moveZ: 1, mag: 1, sprint: true, closeControl: false, jockey: false, hasBall: true, tempoMult: 1 },
      phys,
      dt,
    );
    const stumbledAccel = stepCharacterLocomotion(
      makeLocoState({ vx: 0, vz: 2 }),
      { moveX: 0, moveZ: 1, mag: 1, sprint: true, closeControl: false, jockey: false, hasBall: true, tempoMult: 1, stumbleTimer: 0.35 },
      phys,
      dt,
    );
    expect(stumbledAccel.isRecoveringBalance).toBe(true);
    expect(stumbledAccel.speed).toBeLessThan(cleanAccel.speed);
  });

  it('clearly separates 90-control vs 55-control first touch and penalizes behind-the-hip reception angles', () => {
    const elite = makePlayer({ name: 'Lionel Messi', attrs: { dri: 94, pas: 91, pos: 93, acc: 92, pac: 86 } });
    const weak = makePlayer({ name: 'Raw Defender', position: 'CB', attrs: { dri: 55, pas: 56, pos: 58, acc: 64, pac: 66 } });

    const elitePhys = derivePlayerPhysicsProfile(elite, 92);
    const weakPhys = derivePlayerPhysicsProfile(weak, 92);
    const messiId = resolvePlayerID(elite);
    const weakId = resolvePlayerID(weak);

    // Hard incoming pass arriving straight onto player's front foot (vz = -22 toward player facing yaw = 0 -> +Z)
    const eliteFront = evaluateFirstTouchControl({
      incomingVx: 0,
      incomingVz: -22,
      incomingY: 0.25,
      playerYaw: 0,
      desireDirX: 0,
      desireDirZ: 1,
      hasMoveInput: true,
      phys: elitePhys,
      isIntendedReceiver: true,
      nearestDefenderDist: 2.2,
      preferredFoot: 'L',
      playerIdCushionMult: messiId.firstTouchCushionMult,
      fatigueFactor: elitePhys.fatigueFactor,
      randomRoll: 0.1,
    });

    const weakFront = evaluateFirstTouchControl({
      incomingVx: 0,
      incomingVz: -22,
      incomingY: 0.25,
      playerYaw: 0,
      desireDirX: 0,
      desireDirZ: 1,
      hasMoveInput: true,
      phys: weakPhys,
      isIntendedReceiver: true,
      nearestDefenderDist: 2.2,
      preferredFoot: 'R',
      playerIdCushionMult: weakId.firstTouchCushionMult,
      fatigueFactor: weakPhys.fatigueFactor,
      randomRoll: 0.1,
    });

    expect(eliteFront.receptionAngleDeg).toBeLessThan(15);
    expect(eliteFront.cushionQuality).toBeGreaterThan(weakFront.cushionQuality + 0.25);
    expect(weakFront.heavyTouch).toBe(true);
    expect(weakFront.heavyTouchPopDist).toBeGreaterThan(0.5);
    expect(weakFront.touchCooldown).toBeGreaterThan(eliteFront.touchCooldown);

    // Behind-the-hip reception (ball traveling +Z while player faces +Z) degrades cushion quality vs front-foot reception
    const eliteBehind = evaluateFirstTouchControl({
      incomingVx: 0,
      incomingVz: 22,
      incomingY: 0.25,
      playerYaw: 0,
      desireDirX: 0,
      desireDirZ: 1,
      hasMoveInput: true,
      phys: elitePhys,
      isIntendedReceiver: true,
      nearestDefenderDist: 2.2,
      preferredFoot: 'L',
      playerIdCushionMult: messiId.firstTouchCushionMult,
      fatigueFactor: elitePhys.fatigueFactor,
      randomRoll: 0.1,
    });
    expect(eliteBehind.receptionAngleDeg).toBeGreaterThan(150);
    expect(eliteBehind.cushionQuality).toBeLessThan(eliteFront.cushionQuality);
  });

  it('assigns distinct real-world Player ID profiles across Messi, Mbappé, Haaland, and Rodri', () => {
    const messi = resolvePlayerID(makePlayer({ name: 'Lionel Messi', position: 'RW', style: 'PLAYMAKER', attrs: { dri: 94, pac: 85, cur: 93, pas: 91 } }));
    const mbappe = resolvePlayerID(makePlayer({ name: 'Kylian Mbappé', position: 'LW', style: 'GOAL_POACHER', attrs: { pac: 97, acc: 96, dri: 92, sho: 90 } }));
    const haaland = resolvePlayerID(makePlayer({ name: 'Erling Haaland', position: 'ST', heightCm: 195, style: 'FOX_IN_BOX', attrs: { sho: 94, phy: 93, pac: 89, dri: 80 } }));
    const rodri = resolvePlayerID(makePlayer({ name: 'Rodri', position: 'CDM', heightCm: 191, style: 'ANCHOR_MAN', attrs: { def: 89, pas: 88, phy: 86 } }));

    // Messi keeps tightest ball tether; Mbappé leads top speed; Haaland leads shot power; Rodri leads interception reach
    expect(messi.dribbleSeparationMult).toBeLessThan(mbappe.dribbleSeparationMult);
    expect(mbappe.topSpeedMult).toBeGreaterThan(messi.topSpeedMult);
    expect(haaland.shotPowerMult).toBeGreaterThan(messi.shotPowerMult);
    expect(rodri.interceptionReachMult).toBeGreaterThan(mbappe.interceptionReachMult);
  });
});
