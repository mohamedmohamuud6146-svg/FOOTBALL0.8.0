import { describe, expect, it } from 'vitest';
import { assignTeamDefensiveRoles, type DefensiveUnitState, type OpponentUnitState } from '../game/defensiveAI';
import { computeArchetypeOffBallOffset, evaluateMidfielderAI } from '../game/playerAI';
import {
  assignTeamAttackingSupportPlan,
  computeSmartLabelLayout,
  evaluateTeamShapeMetrics,
  isPassingLaneOpen,
  POSITION_TACTICAL_PROFILES,
  type OpponentSnapshotLite,
  type TeamPlayerSnapshot,
} from '../game/teamSpacingAI';
import { FORMATIONS_11, type Position } from '../types/game';

const PITCH_HALF_L = 52.5;
const PITCH_HALF_W = 34;

function buildFormationTeam(
  formation: '4-3-3' | '4-4-2' | '4-2-3-1',
  prefix: string,
  carrierIdx = 5,
  overrideVis?: number,
): TeamPlayerSnapshot[] {
  const slots = FORMATIONS_11[formation];
  return slots.map((slot, i) => ({
    id: `${prefix}_${i}`,
    position: slot.role as Position,
    x: slot.nx * PITCH_HALF_L + 10,
    z: slot.nz * PITCH_HALF_W,
    vx: 0,
    vz: 0,
    homeNx: slot.nx,
    homeNz: slot.nz,
    baseTargetX: slot.nx * PITCH_HALF_L + 12,
    baseTargetZ: slot.nz * PITCH_HALF_W,
    stamina: 90,
    pac: 84,
    vis: overrideVis ?? 85,
    pas: 84,
    def: 76,
    ovr: overrideVis ?? 85,
    isGK: slot.role === 'GK',
    sentOff: false,
    hasBall: i === carrierIdx,
  }));
}

function buildOpponents(prefix = 'opp'): OpponentSnapshotLite[] {
  return [
    { id: `${prefix}_gk`, x: 49, z: 0, isGK: true },
    { id: `${prefix}_cb1`, x: 26, z: -6, isGK: false },
    { id: `${prefix}_cb2`, x: 26, z: 6, isGK: false },
    { id: `${prefix}_lb`, x: 22, z: -20, isGK: false },
    { id: `${prefix}_rb`, x: 22, z: 20, isGK: false },
    { id: `${prefix}_cm1`, x: 8, z: -4, isGK: false },
    { id: `${prefix}_cm2`, x: 8, z: 5, isGK: false },
    { id: `${prefix}_st`, x: -8, z: 0, isGK: false },
  ];
}

describe('CARTOON FOOTBALL — AI Overhaul Verification Suite', () => {
  it('1. 4-3-3 vs 4-4-2 prevents player crowding and guarantees zero duplicate tactical destinations', () => {
    const team433 = buildFormationTeam('4-3-3', 'h', 5); // CM carrying
    // Intentionally bunch several teammates near the carrier to simulate a crowded state!
    team433[6].x = team433[5].x + 1.5;
    team433[6].z = team433[5].z + 1.2;
    team433[7].x = team433[5].x + 2.0;
    team433[7].z = team433[5].z - 1.0;

    const opps = buildOpponents('a');
    const plan = assignTeamAttackingSupportPlan({
      teammates: team433,
      opponents: opps,
      ballX: team433[5].x,
      ballZ: team433[5].z,
      attackDir: 1,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      tacticStyle: 'BALANCED',
      isCounterAttack: false,
    });

    const roles = new Set<string>();
    for (const a of plan.assignments.values()) roles.add(a.role);
    expect(roles.has('CARRIER')).toBe(true);
    expect(roles.has('PRIMARY_SUPPORT')).toBe(true);
    expect(roles.has('BACKWARD_OPTION')).toBe(true);
    expect(roles.has('DEFENSIVE_COVER')).toBe(true);

    const mapped = team433.map((p) => {
      const a = plan.assignments.get(p.id);
      return { ...p, targetX: a?.targetX, targetZ: a?.targetZ };
    });
    const metrics = evaluateTeamShapeMetrics({ teammates: mapped, opponents: opps });
    expect(metrics.duplicateDestinationCount).toBe(0);
    expect(metrics.widthSpread).toBeGreaterThan(25);
  });

  it('2. 4-2-3-1 vs 4-3-3 assigns distinct support, overlap/underlap, and third-man run roles', () => {
    const team = buildFormationTeam('4-2-3-1', 'h', 9); // RW/attacker on right side carrying
    const carrier = team[9];
    carrier.x = 6;
    carrier.z = 14;
    const opps = buildOpponents('a');

    const plan = assignTeamAttackingSupportPlan({
      teammates: team,
      opponents: opps,
      ballX: carrier.x,
      ballZ: carrier.z,
      attackDir: 1,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      tacticStyle: 'TIKI_TAKA',
      isCounterAttack: false,
    });

    const roles = Array.from(plan.assignments.values()).map((a) => a.role);
    expect(roles).toContain('PRIMARY_SUPPORT');
    expect(roles).toContain('SECONDARY_SUPPORT');
    expect(roles).toContain('BACKWARD_OPTION');
    expect(roles).toContain('DEFENSIVE_COVER');
    expect(roles.some((r) => r === 'OVERLAP_RUN' || r === 'UNDERLAP_RUN' || r === 'WIDE_OPTION')).toBe(true);
  });

  it('3. Tactical spacing adapts cleanly between TIKI_TAKA (compact triangles) and COUNTER (stretched width)', () => {
    const team = buildFormationTeam('4-3-3', 'h', 5);
    const opps = buildOpponents('a');
    const tiki = assignTeamAttackingSupportPlan({
      teammates: team,
      opponents: opps,
      ballX: team[5].x,
      ballZ: team[5].z,
      attackDir: 1,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      tacticStyle: 'TIKI_TAKA',
      isCounterAttack: false,
    });
    const counter = assignTeamAttackingSupportPlan({
      teammates: team,
      opponents: opps,
      ballX: team[5].x,
      ballZ: team[5].z,
      attackDir: 1,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      tacticStyle: 'COUNTER',
      isCounterAttack: true,
    });
    expect(counter.minSpacingEnforced).toBeGreaterThan(tiki.minSpacingEnforced);
  });

  it('4. Two Center Backs defending one striker never duplicate-mark the same opponent', () => {
    const defs: DefensiveUnitState[] = [
      { id: 'cb1', position: 'CB', x: -30, z: -4, vx: 0, vz: 0, homeX: -32, homeZ: -6, stamina: 92, pac: 78, def: 86, phy: 85, isGK: false, sentOff: false },
      { id: 'cb2', position: 'CB', x: -30, z: 4, vx: 0, vz: 0, homeX: -32, homeZ: 6, stamina: 92, pac: 78, def: 85, phy: 84, isGK: false, sentOff: false },
      { id: 'cdm', position: 'CDM', x: -16, z: 0, vx: 0, vz: 0, homeX: -20, homeZ: 0, stamina: 92, pac: 80, def: 84, phy: 80, isGK: false, sentOff: false },
      { id: 'lb', position: 'LB', x: -28, z: -18, vx: 0, vz: 0, homeX: -30, homeZ: -20, stamina: 92, pac: 85, def: 79, phy: 76, isGK: false, sentOff: false },
      { id: 'rb', position: 'RB', x: -28, z: 18, vx: 0, vz: 0, homeX: -30, homeZ: 20, stamina: 92, pac: 85, def: 79, phy: 76, isGK: false, sentOff: false },
    ];
    const opps: OpponentUnitState[] = [
      { id: 'cm_carrier', position: 'CM', x: -4, z: 0, vx: 0, vz: 0, hasBall: true },
      { id: 'st_only', position: 'ST', x: -24, z: 0.5, vx: 0, vz: 0, hasBall: false },
    ];

    const plan = assignTeamDefensiveRoles({
      defenders: defs,
      opponents: opps,
      ballX: -4,
      ballZ: 0,
      ownGoalX: -PITCH_HALF_L,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      pressRadiusMeters: 20,
      allowDoublePress: true,
    });

    const cbMarks = [plan.assignments.get('cb1')?.markOpponentId, plan.assignments.get('cb2')?.markOpponentId].filter(Boolean);
    expect(new Set(cbMarks).size).toBe(cbMarks.length);
    // In open central midfield, SECONDARY_SUPPORT holds cover instead of blindly double-pressing!
    const secondary = plan.secondarySupportId ? plan.assignments.get(plan.secondarySupportId) : null;
    if (secondary) {
      expect(secondary.shouldApproachBall).toBe(false);
    }
  });

  it('5. Winger off-ball offset stays strictly on its assigned flank (no sinusoidal flipping)', () => {
    const rightFlankEarly = computeArchetypeOffBallOffset('PROLIFIC_WINGER', -10, 0, PITCH_HALF_L, PITCH_HALF_W, 1, true, 0.5, 9, 1);
    const rightFlankLater = computeArchetypeOffBallOffset('PROLIFIC_WINGER', -10, 0, PITCH_HALF_L, PITCH_HALF_W, 1, true, 3.8, 9, 1);
    expect(rightFlankEarly.dz).toBeGreaterThan(0);
    expect(rightFlankLater.dz).toBeGreaterThan(0);

    const leftFlankEarly = computeArchetypeOffBallOffset('PROLIFIC_WINGER', -10, 0, PITCH_HALF_L, PITCH_HALF_W, 1, true, 0.5, 10, -1);
    const leftFlankLater = computeArchetypeOffBallOffset('PROLIFIC_WINGER', -10, 0, PITCH_HALF_L, PITCH_HALF_W, 1, true, 3.8, 10, -1);
    expect(leftFlankEarly.dz).toBeLessThan(0);
    expect(leftFlankLater.dz).toBeLessThan(0);
  });

  it('6. Player awareness reflects actual vision, overall rating, and fatigue', () => {
    const elite = buildFormationTeam('4-3-3', 'h', 5, 94);
    const lowIq = buildFormationTeam('4-3-3', 'l', 5, 58).map((p) => ({ ...p, stamina: 20 }));
    const opps = buildOpponents('a');
    const pElite = assignTeamAttackingSupportPlan({ teammates: elite, opponents: opps, ballX: 0, ballZ: 0, attackDir: 1, halfL: PITCH_HALF_L, halfW: PITCH_HALF_W, tacticStyle: 'BALANCED', isCounterAttack: false });
    const pLow = assignTeamAttackingSupportPlan({ teammates: lowIq, opponents: opps, ballX: 0, ballZ: 0, attackDir: 1, halfL: PITCH_HALF_L, halfW: PITCH_HALF_W, tacticStyle: 'BALANCED', isCounterAttack: false });
    const eliteAw = pElite.assignments.get(pElite.primarySupportId!)!.awareness;
    const lowAw = pLow.assignments.get(pLow.primarySupportId!)!.awareness;
    expect(eliteAw).toBeGreaterThan(lowAw + 0.25);
  });

  it('7. Smart screen-space player labels prevent overlap and avoid hiding the ball', () => {
    const resolved = computeSmartLabelLayout({
      candidates: [
        { id: 'active', name: 'Salah', shirtNumber: 11, team: 'home', screenX: 0.50, screenY: 0.50, isActive: true, isCarrier: true, distanceScale: 1, worldDist: 0 },
        { id: 'near_crowd', name: 'Saka', shirtNumber: 7, team: 'away', screenX: 0.51, screenY: 0.505, isActive: false, isCarrier: false, distanceScale: 0.96, worldDist: 2 },
        { id: 'on_ball', name: 'Rice', shirtNumber: 41, team: 'away', screenX: 0.62, screenY: 0.52, isActive: false, isCarrier: false, distanceScale: 0.92, worldDist: 4 },
        { id: 'clear_mate', name: 'Pedri', shirtNumber: 8, team: 'home', screenX: 0.28, screenY: 0.44, isActive: false, isCarrier: false, distanceScale: 0.9, worldDist: 9 },
      ],
      ballScreenX: 0.62,
      ballScreenY: 0.52,
      maxLabels: 4,
    });

    const ids = resolved.map((r) => r.id);
    expect(ids).toContain('active');
    expect(ids).toContain('clear_mate');
    expect(ids).not.toContain('near_crowd'); // culled because stacked on active label
    expect(ids).not.toContain('on_ball'); // culled because covering the ball
  });

  it('8. Full 22-player coordinated AI planning loop meets real-time CPU budget (600 ticks)', () => {
    const home = buildFormationTeam('4-3-3', 'h', 5);
    const away = buildFormationTeam('4-4-2', 'a', 99);
    const homeOpps = away.map((p) => ({ id: p.id, x: p.x, z: p.z, isGK: p.isGK }));
    const awayOpps = home.map((p) => ({ id: p.id, x: p.x, z: p.z, isGK: p.isGK }));

    const t0 = performance.now();
    for (let i = 0; i < 600; i++) {
      assignTeamAttackingSupportPlan({
        teammates: home,
        opponents: homeOpps,
        ballX: home[5].x,
        ballZ: home[5].z,
        attackDir: 1,
        halfL: PITCH_HALF_L,
        halfW: PITCH_HALF_W,
        tacticStyle: 'BALANCED',
        isCounterAttack: false,
      });
      assignTeamAttackingSupportPlan({
        teammates: away,
        opponents: awayOpps,
        ballX: home[5].x,
        ballZ: home[5].z,
        attackDir: -1,
        halfL: PITCH_HALF_L,
        halfW: PITCH_HALF_W,
        tacticStyle: 'COUNTER',
        isCounterAttack: false,
      });
    }
    const elapsed = performance.now() - t0;
    expect(elapsed).toBeLessThan(250);
  });

  it('9. All 11 tactical positions expose distinct positional profiles', () => {
    expect(POSITION_TACTICAL_PROFILES.CB.centralProtect).toBeGreaterThan(POSITION_TACTICAL_PROFILES.RW.centralProtect);
    expect(POSITION_TACTICAL_PROFILES.RW.holdWidth).toBeGreaterThan(POSITION_TACTICAL_PROFILES.CB.holdWidth);
    expect(POSITION_TACTICAL_PROFILES.ST.offsideAwareness).toBeGreaterThan(POSITION_TACTICAL_PROFILES.GK.offsideAwareness);
    expect(POSITION_TACTICAL_PROFILES.CDM.restDefense).toBe(true);
    expect(POSITION_TACTICAL_PROFILES.CAM.forwardDrive).toBeGreaterThan(POSITION_TACTICAL_PROFILES.CDM.forwardDrive);
  });

  it('10. Wing attack in final third assigns distinct NEAR_POST_RUN and BACK_POST_RUN roles', () => {
    const team = buildFormationTeam('4-3-3', 'h', 9); // RW carrying near right touchline
    const rw = team[9];
    rw.x = 34;
    rw.z = 22;
    const opps = buildOpponents('a');

    const plan = assignTeamAttackingSupportPlan({
      teammates: team,
      opponents: opps,
      ballX: rw.x,
      ballZ: rw.z,
      attackDir: 1,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      tacticStyle: 'BALANCED',
      isCounterAttack: false,
    });

    const roles = Array.from(plan.assignments.values()).map((a) => a.role);
    expect(roles.some((r) => r === 'NEAR_POST_RUN' || r === 'BACK_POST_RUN')).toBe(true);
  });

  it('11. Tightly marked striker triggers CHECKING_RUN toward ball carrier instead of standing hidden', () => {
    const team = buildFormationTeam('4-3-3', 'h', 5); // CM carrying around midfield
    team[5].x = -2;
    team[5].z = 0;
    const st = team.find((p) => p.position === 'ST')!;
    st.x = 18;
    st.z = 0;
    const opps: OpponentSnapshotLite[] = [
      { id: 'gk', x: 49, z: 0, isGK: true },
      { id: 'cb_tight', x: st.x + 1.2, z: st.z + 0.5, isGK: false },
      { id: 'cb2', x: 24, z: -8, isGK: false },
    ];
    const plan = assignTeamAttackingSupportPlan({
      teammates: team,
      opponents: opps,
      ballX: -2,
      ballZ: 0,
      attackDir: 1,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      tacticStyle: 'TIKI_TAKA',
      isCounterAttack: false,
    });
    expect(plan.assignments.get(st.id)?.role).toBe('CHECKING_RUN');
  });

  it('12. Mid-attack tactical change (HIGH_PRESS vs TIKI_TAKA vs COUNTER) cleanly updates spacing with zero NaN', () => {
    const team = buildFormationTeam('4-3-3', 'h', 5);
    const opps = buildOpponents('a');
    for (const style of ['HIGH_PRESS', 'TIKI_TAKA', 'COUNTER', 'BALANCED'] as const) {
      const plan = assignTeamAttackingSupportPlan({
        teammates: team,
        opponents: opps,
        ballX: 12,
        ballZ: -6,
        attackDir: 1,
        halfL: PITCH_HALF_L,
        halfW: PITCH_HALF_W,
        tacticStyle: style,
        isCounterAttack: style === 'COUNTER',
      });
      for (const a of plan.assignments.values()) {
        expect(Number.isFinite(a.targetX)).toBe(true);
        expect(Number.isFinite(a.targetZ)).toBe(true);
        expect(Math.abs(a.targetX)).toBeLessThanOrEqual(PITCH_HALF_L);
        expect(Math.abs(a.targetZ)).toBeLessThanOrEqual(PITCH_HALF_W);
      }
    }
  });

  it('13. Defensive backline stays horizontally synchronized within 4.4m (no lone trailing defender)', () => {
    const defs: DefensiveUnitState[] = [
      { id: 'cb1', position: 'CB', x: -30, z: -6, vx: 0, vz: 0, homeX: -32, homeZ: -6, stamina: 90, pac: 78, def: 86, phy: 85, isGK: false, sentOff: false },
      { id: 'cb2', position: 'CB', x: -36, z: 6, vx: 0, vz: 0, homeX: -32, homeZ: 6, stamina: 90, pac: 76, def: 84, phy: 84, isGK: false, sentOff: false },
      { id: 'lb', position: 'LB', x: -29, z: -20, vx: 0, vz: 0, homeX: -30, homeZ: -20, stamina: 90, pac: 85, def: 79, phy: 76, isGK: false, sentOff: false },
      { id: 'rb', position: 'RB', x: -28, z: 20, vx: 0, vz: 0, homeX: -30, homeZ: 20, stamina: 90, pac: 85, def: 79, phy: 76, isGK: false, sentOff: false },
      { id: 'cdm', position: 'CDM', x: -16, z: 0, vx: 0, vz: 0, homeX: -20, homeZ: 0, stamina: 90, pac: 80, def: 85, phy: 82, isGK: false, sentOff: false },
    ];
    const opps: OpponentUnitState[] = [
      { id: 'opp_cm', position: 'CM', x: 0, z: 4, vx: 0, vz: 0, hasBall: true },
      { id: 'opp_st', position: 'ST', x: -24, z: 5, vx: 0, vz: 0, hasBall: false },
      { id: 'opp_lw', position: 'LW', x: -19, z: -18, vx: 0, vz: 0, hasBall: false },
    ];
    const plan = assignTeamDefensiveRoles({
      defenders: defs,
      opponents: opps,
      ballX: 0,
      ballZ: 4,
      ownGoalX: -PITCH_HALF_L,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      pressRadiusMeters: 18,
      allowDoublePress: false,
    });
    const lineXs = ['cb1', 'cb2', 'lb', 'rb']
      .map((id) => plan.assignments.get(id))
      .filter((a): a is NonNullable<typeof a> => Boolean(a && a.role !== 'PRIMARY_PRESSER' && a.role !== 'RECOVERY_RUNNER'))
      .map((a) => a.targetX);
    expect(Math.max(...lineXs) - Math.min(...lineXs)).toBeLessThanOrEqual(4.5);
  });

  it('14. Midfielder AI returns HOLD_SHIELD when tightly pressed with no nearby passing option', () => {
    const decision = evaluateMidfielderAI(
      {
        playerId: 'cm_test',
        archetype: 'PLAYMAKER',
        signatureLabel: 'Playmaker',
        signatureLabelAr: 'صانع ألعاب',
        personality: { riskTaking: 0.4, passBias: 0.6, shootRange: 24, pressTendency: 0.5, runFrequency: 0.5, composure: 0.85, sweeperRadius: 2.5, widthBias: 0.4 },
        cutInsideBias: 0.4,
        finesseBias: 0.6,
        oneTouchBias: 0.0,
        crossBias: 0.2,
        dribbleSkillBias: 0.5,
        tacticalIQ: 0.85,
        reactionSpeed: 0.85,
        aerialAggression: 0.4,
        staminaDiscipline: 0.7,
        mental: {
          vision: 88,
          awareness: 86,
          decisions: 85,
          reactions: 82,
          anticipation: 82,
          composure: 85,
          positioning: 83,
          teamwork: 86,
          aggression: 65,
          workRate: 78,
        },
      },
      {
        roleGroup: 'MID',
        position: 'CM',
        gkOffLineDist: 1.5,
        ownGoalDist: 56,
        distToGoal: 34,
        distNearestOpp: 2.8,
        distNearestMate: 15.0,
        isPressured: true,
        isInOwnHalf: false,
        isCounterAttack: false,
        isWideZone: false,
        staminaPct: 80,
        scoreDiff: 0,
        difficulty: 'NORMAL',
        hasClearShotLane: false,
      },
    );
    expect(decision?.action).toBe('HOLD_SHIELD');
  });

  it('15. Ball carrier always maintains open passing options under coordinated 4-3-3 spacing', () => {
    const team = buildFormationTeam('4-3-3', 'h', 5);
    const opps = buildOpponents('a');
    const plan = assignTeamAttackingSupportPlan({
      teammates: team,
      opponents: opps,
      ballX: team[5].x,
      ballZ: team[5].z,
      attackDir: 1,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      tacticStyle: 'TIKI_TAKA',
      isCounterAttack: false,
    });
    const positioned = team.map((p) => {
      const a = plan.assignments.get(p.id);
      return {
        ...p,
        x: a ? a.targetX : p.x,
        z: a ? a.targetZ : p.z,
      };
    });
    const metrics = evaluateTeamShapeMetrics({ teammates: positioned, opponents: opps });
    expect(metrics.passingOptionsCount).toBeGreaterThanOrEqual(3);
    expect(metrics.clusterCount).toBe(0);
  });

  it('16. computeArchetypeOffBallOffset has zero time-based sine oscillation across all attacking archetypes', () => {
    const styles = ['GOAL_POACHER', 'FOX_IN_BOX', 'PLAYMAKER', 'HOLE_PLAYER', 'BOX_TO_BOX', 'PROLIFIC_WINGER'] as const;
    for (const style of styles) {
      const a = computeArchetypeOffBallOffset(style, 10, 8, PITCH_HALF_L, PITCH_HALF_W, 1, true, 1.0, 2, 1);
      const b = computeArchetypeOffBallOffset(style, 10, 8, PITCH_HALF_L, PITCH_HALF_W, 1, true, 7.3, 2, 1);
      expect(a.dx).toBe(b.dx);
      expect(a.dz).toBe(b.dz);
      expect(a.linePushBonus).toBe(b.linePushBonus);
    }
  });

  it('17. Forward runners stay strictly onside even after spacing repulsion', () => {
    const team = buildFormationTeam('4-3-3', 'h', 5);
    const opps: OpponentSnapshotLite[] = [
      { id: 'gk', x: PITCH_HALF_L - 2, z: 0, isGK: true },
      { id: 'cb1', x: 18, z: -6, isGK: false },
      { id: 'cb2', x: 18, z: 6, isGK: false },
      { id: 'lb', x: 18, z: -18, isGK: false },
      { id: 'rb', x: 18, z: 18, isGK: false },
    ];
    // Cluster attackers near the defensive line to trigger repulsion
    team[8].baseTargetX = 17.5;
    team[9].baseTargetX = 17.5;
    team[10].baseTargetX = 17.5;
    team[8].x = 17;
    team[9].x = 17;
    team[10].x = 17;
    const plan = assignTeamAttackingSupportPlan({
      teammates: team,
      opponents: opps,
      ballX: 4,
      ballZ: 0,
      attackDir: 1,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      tacticStyle: 'COUNTER',
      isCounterAttack: true,
    });
    const safeLimit = 18 - 0.50;
    for (const a of plan.assignments.values()) {
      if (['FORWARD_RUN', 'THIRD_MAN_RUN', 'CHANNEL_RUN', 'OVERLAP_RUN', 'UNDERLAP_RUN', 'NEAR_POST_RUN', 'BACK_POST_RUN'].includes(a.role)) {
        expect(a.targetX).toBeLessThanOrEqual(safeLimit + 0.001);
      }
    }
  });

  it('18. CBs prioritize central strikers while FBs mark wide wingers', () => {
    const defs: DefensiveUnitState[] = [
      { id: 'cb1', position: 'CB', x: -30, z: -4, vx: 0, vz: 0, homeX: -36, homeZ: -6, stamina: 90, pac: 75, def: 85, phy: 84, isGK: false, sentOff: false },
      { id: 'cb2', position: 'CB', x: -30, z: 4, vx: 0, vz: 0, homeX: -36, homeZ: 6, stamina: 90, pac: 75, def: 85, phy: 84, isGK: false, sentOff: false },
      { id: 'rb', position: 'RB', x: -29, z: 18, vx: 0, vz: 0, homeX: -34, homeZ: 20, stamina: 90, pac: 84, def: 79, phy: 76, isGK: false, sentOff: false },
      { id: 'cdm', position: 'CDM', x: -19, z: 0, vx: 0, vz: 0, homeX: -22, homeZ: 0, stamina: 90, pac: 76, def: 82, phy: 80, isGK: false, sentOff: false },
    ];
    const opps: OpponentUnitState[] = [
      { id: 'carrier', position: 'CM', x: -14, z: -2, vx: 0, vz: 0, hasBall: true },
      { id: 'st', position: 'ST', x: -28, z: 2, vx: 0, vz: 0, hasBall: false },
      { id: 'rw', position: 'RW', x: -27, z: 22, vx: 0, vz: 0, hasBall: false },
    ];
    const plan = assignTeamDefensiveRoles({
      defenders: defs,
      opponents: opps,
      ballX: -14,
      ballZ: -2,
      ownGoalX: -PITCH_HALF_L,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      pressRadiusMeters: 18,
      allowDoublePress: false,
    });
    const cbMarks = [plan.assignments.get('cb1')?.markOpponentId, plan.assignments.get('cb2')?.markOpponentId];
    expect(cbMarks).not.toContain('rw');
    expect(plan.assignments.get('rb')?.markOpponentId).toBe('rw');
  });

  it('19. Secondary support suppresses box double-press when another attacker is left completely open near goal', () => {
    const defs: DefensiveUnitState[] = [
      { id: 'cb1', position: 'CB', x: -41, z: 1, vx: 0, vz: 0, homeX: -36, homeZ: -6, stamina: 90, pac: 75, def: 84, phy: 84, isGK: false, sentOff: false },
      { id: 'cb2', position: 'CB', x: -39, z: -6, vx: 0, vz: 0, homeX: -36, homeZ: 6, stamina: 90, pac: 75, def: 84, phy: 84, isGK: false, sentOff: false },
    ];
    const opps: OpponentUnitState[] = [
      { id: 'carrier', position: 'ST', x: -42, z: 0, vx: 0, vz: 0, hasBall: true },
      { id: 'open_att', position: 'RW', x: -43, z: 10, vx: 0, vz: 0, hasBall: false },
    ];
    const plan = assignTeamDefensiveRoles({
      defenders: defs,
      opponents: opps,
      ballX: -42,
      ballZ: 0,
      ownGoalX: -PITCH_HALF_L,
      halfL: PITCH_HALF_L,
      halfW: PITCH_HALF_W,
      pressRadiusMeters: 18,
      allowDoublePress: true,
    });
    const sec = plan.assignments.get('cb2');
    expect(sec?.role).toBe('SECONDARY_SUPPORT');
    expect(sec?.shouldApproachBall).toBe(false);
  });

  it('20. isPassingLaneOpen accurately detects defenders intercepting the passing segment', () => {
    const blocked = isPassingLaneOpen(0, 0, 20, 0, [{ x: 10, z: 0.5, isGK: false }], 1.9);
    const open = isPassingLaneOpen(0, 0, 20, 0, [{ x: 10, z: 5.5, isGK: false }], 1.9);
    expect(blocked).toBe(false);
    expect(open).toBe(true);
  });
});
