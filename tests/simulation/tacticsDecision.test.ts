import { describe, expect, it } from 'vitest';
import { getCoachById } from '../../src/data/coaches';
import {
  computeDynamicTacticModifiers,
  computeTacticalAnchorTarget,
  resolveEffectiveTeamTactics,
  resolveTacticFromDecision,
  TACTIC_STYLE_DEFAULTS,
  type TacticalDecisionAnswers,
} from '../../src/game/tacticsSystem';
import type { GameSettings, PitchSpec } from '../../src/types/game';

const TEST_SPEC: PitchSpec = {
  mode: '11v11',
  length: 105,
  width: 68,
  halfL: 52.5,
  halfW: 34,
  goalWidth: 7.32,
  goalHeight: 2.44,
  goalDepth: 2.0,
  penAreaLength: 16.5,
  penAreaWidth: 40.3,
  goalAreaLength: 5.5,
  goalAreaWidth: 18.3,
  penaltySpot: 11,
  centerRadius: 9.15,
  cornerRadius: 1,
  runoffX: 4,
  runoffZ: 4,
};

function makeSettings(overrides: Partial<GameSettings> = {}): GameSettings {
  return {
    tacticStyle: 'BALANCED',
    ...overrides,
  } as GameSettings;
}

describe('Possession build-up, baiting, and counter-press tactics', () => {
  it('prioritizes possession build-up and patient triangles in default styles', () => {
    expect(TACTIC_STYLE_DEFAULTS.BALANCED.buildUp).toBe('POSSESSION');
    expect(TACTIC_STYLE_DEFAULTS.BALANCED.chanceCreation).toBe('PATIENT');
    expect(TACTIC_STYLE_DEFAULTS.BALANCED.cdmDropBetweenCBs).toBe(true);
    expect(TACTIC_STYLE_DEFAULTS.HIGH_PRESS.buildUp).toBe('POSSESSION');
    expect(TACTIC_STYLE_DEFAULTS.TIKI_TAKA.pressingMode).toBe('CONSTANT_PRESS');

    const coach = getCoachById('coach_possession');
    const effBal = resolveEffectiveTeamTactics(makeSettings(), 'BALANCED', coach);
    const effLong = resolveEffectiveTeamTactics(makeSettings({ tacticStyle: 'LONG_BALL' }), 'BALANCED', coach);
    expect(effBal.triangleSupportRadius).toBeLessThan(effLong.triangleSupportRadius);
  });

  it('drops ST deeper to drag defenders out during possession build-up', () => {
    const coach = getCoachById('coach_possession');
    const possTactics = resolveEffectiveTeamTactics(makeSettings({ tacticStyle: 'BALANCED' }), 'BALANCED', coach);
    const directTactics = resolveEffectiveTeamTactics(makeSettings({ tacticStyle: 'BALANCED' }), 'BALANCED', coach, {
      buildUp: 'LONG_DIRECT',
      chanceCreation: 'DIRECT_PASSES',
    });

    const stPoss = computeTacticalAnchorTarget({
      role: 'ST',
      homeNx: -0.1,
      homeNz: 0,
      attackDir: 1,
      hasTeamPossession: true,
      ballX: -8,
      ballZ: 2,
      spec: TEST_SPEC,
      tactics: possTactics,
    });
    const stDirect = computeTacticalAnchorTarget({
      role: 'ST',
      homeNx: -0.1,
      homeNz: 0,
      attackDir: 1,
      hasTeamPossession: true,
      ballX: -8,
      ballZ: 2,
      spec: TEST_SPEC,
      tactics: directTactics,
    });

    expect(stPoss.targetX).toBeLessThan(stDirect.targetX);
  });

  it('aggressively surges pressing toward the ball on counterattack transitions', () => {
    const coach = getCoachById('coach_possession');
    const tactics = resolveEffectiveTeamTactics(makeSettings({ tacticStyle: 'BALANCED' }), 'BALANCED', coach);

    const cmNormal = computeTacticalAnchorTarget({
      role: 'CM',
      homeNx: -0.35,
      homeNz: -0.25,
      attackDir: 1,
      hasTeamPossession: false,
      ballX: 8,
      ballZ: 12,
      spec: TEST_SPEC,
      tactics,
      counterTransitionActive: false,
    });
    const cmCounterPress = computeTacticalAnchorTarget({
      role: 'CM',
      homeNx: -0.35,
      homeNz: -0.25,
      attackDir: 1,
      hasTeamPossession: false,
      ballX: 8,
      ballZ: 12,
      spec: TEST_SPEC,
      tactics,
      counterTransitionActive: true,
    });

    const distNormal = Math.hypot(cmNormal.targetX - 8, cmNormal.targetZ - 12);
    const distCounter = Math.hypot(cmCounterPress.targetX - 8, cmCounterPress.targetZ - 12);
    expect(distCounter).toBeLessThan(distNormal);
  });

  it('boosts aggression and press height on counterattack transitions when healthy with 11 men', () => {
    const base = computeDynamicTacticModifiers({
      scoreDiff: 0,
      matchProgress: 0.4,
      avgStamina: 78,
      sentOffCount: 0,
      counterTransitionActive: false,
    });
    const counter = computeDynamicTacticModifiers({
      scoreDiff: 0,
      matchProgress: 0.4,
      avgStamina: 78,
      sentOffCount: 0,
      counterTransitionActive: true,
    });
    expect(counter.aggressionDelta).toBeGreaterThan(base.aggressionDelta);
    expect(counter.lineHeightDelta).toBeGreaterThan(base.lineHeightDelta);
    expect(counter.widthDelta).toBeLessThan(base.widthDelta);

    // Exhausted or red-carded squad skips aggressive counter-press surge
    const downMan = computeDynamicTacticModifiers({
      scoreDiff: 0,
      matchProgress: 0.4,
      avgStamina: 78,
      sentOffCount: 1,
      counterTransitionActive: true,
    });
    const exhausted = computeDynamicTacticModifiers({
      scoreDiff: 0,
      matchProgress: 0.4,
      avgStamina: 25,
      sentOffCount: 0,
      counterTransitionActive: true,
    });
    expect(downMan.aggressionDelta).toBeLessThan(counter.aggressionDelta);
    expect(exhausted.aggressionDelta).toBeLessThan(counter.aggressionDelta);
  });

  it('maps Gemini Decision 2 calibrated responses into concrete live instructions', () => {
    const makeAnswers = (
      choice: string,
      dragProb: number,
      pressProb: number,
      intensityNorm: number,
    ): TacticalDecisionAnswers => ({
      shouldDragOpponents: { probability: dragProb, confidence: 0.9 },
      shouldHighPressCounter: { probability: pressProb, confidence: 0.88 },
      recommendedPhase: { choice, confidence: 0.82, probabilities: { [choice]: 0.82 } },
      pressingIntensity: {
        score: intensityNorm * 3,
        normalized: intensityNorm,
        confidence: 0.8,
        label: 'Test',
        legend: {},
        probabilities: {},
      },
    });

    const bait = resolveTacticFromDecision(makeAnswers('possession_bait', 0.85, 0.72, 0.75));
    expect(bait.style).toBe('TIKI_TAKA');
    expect(bait.instructions.buildUp).toBe('POSSESSION');
    expect(bait.instructions.pressingMode).toBe('CONSTANT_PRESS');

    const press = resolveTacticFromDecision(makeAnswers('counter_press', 0.35, 0.9, 0.95));
    expect(press.style).toBe('HIGH_PRESS');
    expect(press.mentality).toBe('ATTACKING');
    expect(press.instructions.pressingMode).toBe('CONSTANT_PRESS');

    const compact = resolveTacticFromDecision(makeAnswers('compact_reset', 0.3, 0.2, 0.15));
    expect(compact.style).toBe('LOW_BLOCK');
    expect(compact.mentality).toBe('DEFENSIVE');
    expect(compact.instructions.pressingMode).toBe('DROP_BACK');
  });
});
