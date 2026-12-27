import { describe, expect, it } from 'vitest';
import { PLAYER_DATABASE } from '../../src/data/players';
import { FORMATIONS_11, type DifficultyLevel, type Formation11Id, type PlayerProfile } from '../../src/types/game';
import {
  ADAPTIVE_DIFFICULTY_PROFILES,
  buildPlayerAIBrain,
  clearPlayerAIBrainCache,
  evaluate1v1DefenderResponse,
  evaluateGameSituationBehavior,
  evaluateNaturalHumanError,
  queryEntitiesInRadius,
  scorePassCandidateWithMemory,
} from '../../src/game/playerAI';
import { buildPlayerPersonality } from '../../src/game/rules';
import { assignTeamAttackingSupportPlan, type TeamPlayerSnapshot } from '../../src/game/teamSpacingAI';
import { assignTeamDefensiveRoles, type DefensiveUnitState } from '../../src/game/defensiveAI';

function getStar(id: string): PlayerProfile {
  const found = PLAYER_DATABASE.find((p) => p.id === id);
  if (!found) {
    throw new Error(`Expected player ${id} in PLAYER_DATABASE`);
  }
  return found;
}

function buildFormationSquad(formation: Formation11Id): TeamPlayerSnapshot[] {
  const slots = FORMATIONS_11[formation];
  return slots.map((slot, idx) => ({
    id: `${formation}_p_${idx}`,
    position: slot.role,
    x: slot.nx * 52.5,
    z: slot.nz * 34,
    vx: 0,
    vz: 0,
    homeNx: slot.nx,
    homeNz: slot.nz,
    baseTargetX: slot.nx * 52.5,
    baseTargetZ: slot.nz * 34,
    stamina: 88,
    pac: 80,
    vis: 80,
    pas: 80,
    def: 76,
    ovr: 84,
    isGK: slot.role === 'GK',
    sentOff: false,
    hasBall: idx === Math.min(7, slots.length - 1),
  }));
}

describe('Advanced PES-Style Player AI System', () => {
  it('derives 10 bounded mental attributes and differentiates real-world star IQ', () => {
    clearPlayerAIBrainCache();
    const messi = getStar('p_cam_legend');
    const haaland = getStar('p_st_1');
    const maldini = getStar('p_cb_legend');
    const rodri = getStar('p_cdm_1');

    const messiBrain = buildPlayerAIBrain(messi, buildPlayerPersonality(messi));
    const haalandBrain = buildPlayerAIBrain(haaland, buildPlayerPersonality(haaland));
    const maldiniBrain = buildPlayerAIBrain(maldini, buildPlayerPersonality(maldini));
    const rodriBrain = buildPlayerAIBrain(rodri, buildPlayerPersonality(rodri));

    for (const b of [messiBrain, haalandBrain, maldiniBrain, rodriBrain]) {
      const vals = Object.values(b.mental);
      expect(vals).toHaveLength(10);
      for (const v of vals) {
        expect(v).toBeGreaterThanOrEqual(40);
        expect(v).toBeLessThanOrEqual(99);
      }
    }

    // Playmaker vs Poacher vs Legendary CB vs Anchor CDM differentiation
    expect(messiBrain.mental.vision).toBeGreaterThan(haalandBrain.mental.vision);
    expect(messiBrain.mental.composure).toBeGreaterThanOrEqual(90);
    expect(maldiniBrain.mental.anticipation).toBeGreaterThan(haalandBrain.mental.anticipation);
    expect(rodriBrain.mental.teamwork).toBeGreaterThanOrEqual(82);
    expect(rodriBrain.mental.decisions).toBeGreaterThanOrEqual(84);
    expect(haalandBrain.aerialAggression).toBeGreaterThan(messiBrain.aerialAggression);
  });

  it('enforces non-cheating adaptive difficulty profiles with zero artificial speed boosts', () => {
    const order: DifficultyLevel[] = ['BEGINNER', 'EASY', 'NORMAL', 'HARD', 'PRO', 'LEGEND'];

    for (const d of order) {
      expect(ADAPTIVE_DIFFICULTY_PROFILES[d].speedCheatMult).toBe(1.0);
    }

    for (let i = 1; i < order.length; i++) {
      const prev = ADAPTIVE_DIFFICULTY_PROFILES[order[i - 1]];
      const curr = ADAPTIVE_DIFFICULTY_PROFILES[order[i]];
      expect(curr.decisionQuality).toBeGreaterThan(prev.decisionQuality);
      expect(curr.reactionWindowSec).toBeLessThan(prev.reactionWindowSec);
      expect(curr.humanErrorBase).toBeLessThan(prev.humanErrorBase);
      expect(curr.anticipationMult).toBeGreaterThan(prev.anticipationMult);
      expect(curr.markingTightness).toBeGreaterThan(prev.markingTightness);
    }
  });

  it('models natural human errors under fatigue, pressure, and lower composure without robot perfection', () => {
    const calmLegend = {
      vision: 96, awareness: 95, decisions: 95, reactions: 92, anticipation: 92,
      composure: 99, positioning: 94, teamwork: 90, aggression: 60, workRate: 80,
    };
    const nervousRookie = {
      vision: 62, awareness: 60, decisions: 58, reactions: 64, anticipation: 60,
      composure: 54, positioning: 62, teamwork: 65, aggression: 70, workRate: 74,
    };

    const restedCalm = evaluateNaturalHumanError(calmLegend, 95, false, 'LEGEND');
    const pressuredTired = evaluateNaturalHumanError(calmLegend, 22, true, 'LEGEND');
    const rookiePressured = evaluateNaturalHumanError(nervousRookie, 30, true, 'NORMAL');

    expect(restedCalm.errorChance).toBeGreaterThan(0);
    expect(pressuredTired.errorChance).toBeGreaterThan(restedCalm.errorChance);
    expect(pressuredTired.aimJitterRad).toBeGreaterThan(restedCalm.aimJitterRad);
    expect(rookiePressured.errorChance).toBeGreaterThan(pressuredTired.errorChance);
    expect(rookiePressured.hesitationSec).toBeGreaterThan(restedCalm.hesitationSec);
  });

  it('selects intelligent 1v1 dribbling defense responses based on lane, cover, pace, and range', () => {
    const defender = getStar('p_cb_legend');
    const mental = buildPlayerAIBrain(defender, buildPlayerPersonality(defender)).mental;
    const base = {
      distToAttacker: 3.4,
      attackerSpeed: 6.2,
      isAttackerFacingGoal: true,
      isAttackerWide: false,
      distNearestCoverMate: 5.5,
      distToOwnGoal: 24,
      defenderDef: 94,
      defenderPac: 86,
      defenderMental: mental,
      difficulty: 'PRO' as DifficultyLevel,
    };

    expect(evaluate1v1DefenderResponse({ ...base, isAttackerWide: true })).toBe('SHOW_OUTSIDE');
    expect(
      evaluate1v1DefenderResponse({
        ...base,
        distNearestCoverMate: 18,
        attackerSpeed: 9.8,
        defenderPac: 70,
        distToOwnGoal: 22,
      }),
    ).toBe('REQUEST_HELP');
    expect(evaluate1v1DefenderResponse({ ...base, distToAttacker: 1.5, distToOwnGoal: 12 })).toBe('STEP_TACKLE');
    expect(
      evaluate1v1DefenderResponse({
        ...base,
        distNearestCoverMate: 15,
        attackerSpeed: 6.8,
        defenderPac: 88,
      }),
    ).toBe('BACK_OFF_COVER');
    expect(
      evaluate1v1DefenderResponse({
        ...base,
        defenderMental: { ...mental, aggression: 84 },
      }),
    ).toBe('PRESS_CLOSE');
    expect(
      evaluate1v1DefenderResponse({
        ...base,
        attackerSpeed: 4.5,
        defenderMental: { ...mental, aggression: 62 },
      }),
    ).toBe('CONTAIN_JOCKEY');
  });

  it('adapts match risk, tempo urgency, possession bias, and safe clearance by game situation', () => {
    const trailingLate = evaluateGameSituationBehavior({
      scoreDiff: -1,
      matchProgress: 0.86,
      ballInOwnHalf: false,
      staminaAvg: 70,
      dangerLevel: 0.25,
    });
    const leadingLateUnderThreat = evaluateGameSituationBehavior({
      scoreDiff: 1,
      matchProgress: 0.88,
      ballInOwnHalf: true,
      staminaAvg: 68,
      dangerLevel: 0.78,
    });

    expect(trailingLate.riskMultiplier).toBeGreaterThan(leadingLateUnderThreat.riskMultiplier);
    expect(trailingLate.tempoUrgency).toBeGreaterThan(leadingLateUnderThreat.tempoUrgency);
    expect(trailingLate.possessionHoldBias).toBeLessThan(leadingLateUnderThreat.possessionHoldBias);
    expect(leadingLateUnderThreat.recommendClearDanger).toBe(true);
    expect(trailingLate.recommendClearDanger).toBe(false);
  });

  it('penalizes repeating recent pass targets to prevent robotic ping-pong loops', () => {
    const messi = getStar('p_cam_legend');
    const mental = buildPlayerAIBrain(messi, buildPlayerPersonality(messi)).mental;

    const repeatedScore = scorePassCandidateWithMemory({
      candidateId: 'mate_a',
      dist: 11,
      dx: 7,
      dz: 4,
      attackDir: 1,
      laneOpen: true,
      minOppDistAtReceiver: 5,
      roleBonus: 5,
      action: 'PASS_SHORT',
      passerMental: mental,
      recentTargetIds: ['mate_a', 'mate_b', 'mate_c'],
    });
    const freshScore = scorePassCandidateWithMemory({
      candidateId: 'mate_fresh',
      dist: 11,
      dx: 7,
      dz: 4,
      attackDir: 1,
      laneOpen: true,
      minOppDistAtReceiver: 5,
      roleBonus: 5,
      action: 'PASS_SHORT',
      passerMental: mental,
      recentTargetIds: ['mate_a', 'mate_b', 'mate_c'],
    });

    expect(freshScore - repeatedScore).toBeCloseTo(7.5, 5);
  });

  it('queries nearby entities within radius without reallocating caller buffer', () => {
    const entities = [
      { id: 'e1', x: 0, z: 0 },
      { id: 'e2', x: 3, z: 4 },
      { id: 'e3', x: 10, z: 0 },
    ];
    const buffer: typeof entities = [];
    const res = queryEntitiesInRadius(entities, 0, 0, 5.1, buffer);

    expect(res).toBe(buffer);
    expect(res.map((e) => e.id)).toEqual(['e1', 'e2']);
  });

  it('maintains valid non-overlapping attacking support & defensive role allocation across 4-3-3, 4-4-2, and 3-5-2', () => {
    const formations: Formation11Id[] = ['4-3-3', '4-4-2', '3-5-2'];
    for (const fmt of formations) {
      const squad = buildFormationSquad(fmt);
      const opponents = [
        { id: 'opp_1', position: 'ST' as const, x: 12, z: 0, vx: 0, vz: 0, isGK: false, hasBall: true },
        { id: 'opp_2', position: 'CB' as const, x: 35, z: -6, vx: 0, vz: 0, isGK: false, hasBall: false },
        { id: 'opp_3', position: 'CB' as const, x: 35, z: 6, vx: 0, vz: 0, isGK: false, hasBall: false },
      ];

      const atkPlan = assignTeamAttackingSupportPlan({
        teammates: squad,
        opponents,
        ballX: squad[7].x,
        ballZ: squad[7].z,
        attackDir: 1,
        halfL: 52.5,
        halfW: 34,
        tacticStyle: 'BALANCED',
        isCounterAttack: false,
      });

      const atkTargets = Array.from(atkPlan.assignments.values());
      expect(atkTargets.length).toBeGreaterThanOrEqual(9);
      for (let i = 0; i < atkTargets.length; i++) {
        for (let j = i + 1; j < atkTargets.length; j++) {
          const gap = Math.hypot(atkTargets[i].targetX - atkTargets[j].targetX, atkTargets[i].targetZ - atkTargets[j].targetZ);
          expect(gap).toBeGreaterThan(2.5);
        }
      }

      const defs: DefensiveUnitState[] = squad.map((p) => ({
        id: p.id,
        position: p.position,
        x: p.x,
        z: p.z,
        vx: 0,
        vz: 0,
        homeX: p.baseTargetX,
        homeZ: p.baseTargetZ,
        stamina: p.stamina,
        pac: p.pac,
        def: p.def,
        phy: 78,
        isGK: p.isGK,
        sentOff: false,
      }));
      const defPlan = assignTeamDefensiveRoles({
        defenders: defs,
        opponents,
        ballX: 12,
        ballZ: 0,
        ownGoalX: -52.5,
        halfL: 52.5,
        halfW: 34,
        pressRadiusMeters: 28,
        allowDoublePress: true,
      });
      const roles = Array.from(defPlan.assignments.values()).map((a) => a.role);
      const pressers = roles.filter((r) => r === 'PRIMARY_PRESSER').length;
      expect(pressers).toBeLessThanOrEqual(1);
      expect(defPlan.assignments.size).toBe(10);
    }
  });
});
