import type { DifficultyLevel, PlayerProfile, Position } from '../types/game';
import {
  buildPlayerAIBrain,
  computeArchetypeOffBallOffset,
  evaluateRoleOnBallDecision,
  getPlayerRoleGroup,
  type PlayerAIBrain,
  type RoleOnBallContext,
} from './playerAI';
import { buildPlayerPersonality } from './rules';

/**
 * Dynamic coordinated defensive role assigned to each outfield defender.
 * Permanently eliminates the "all 11 players chase the ball carrier" bug.
 */
export type DefensiveRole =
  | 'PRIMARY_PRESSER'
  | 'SECONDARY_SUPPORT'
  | 'PASSING_LANE_BLOCKER'
  | 'CENTRAL_COVER'
  | 'WIDE_COVER'
  | 'DEEP_DEFENSIVE_COVER'
  | 'RECOVERY_RUNNER';

export type ElitePlayerArchetype =
  | 'EXPLOSIVE_WINGER'
  | 'TECHNICAL_DRIBBLER'
  | 'FAST_STRIKER'
  | 'AGILE_PLAYMAKER'
  | 'STRONG_FORWARD'
  | 'CREATIVE_ATTACKER'
  | 'BALL_CARRYING_MIDFIELDER'
  | 'DEFENSIVE_SPECIALIST';

export interface DefensiveUnitState {
  id: string;
  position: Position;
  x: number;
  z: number;
  vx: number;
  vz: number;
  homeX: number;
  homeZ: number;
  stamina: number;
  pac: number;
  def: number;
  phy: number;
  isGK: boolean;
  sentOff: boolean;
}

export interface OpponentUnitState {
  id: string;
  position: Position;
  x: number;
  z: number;
  vx: number;
  vz: number;
  hasBall: boolean;
}

export interface DefensiveAssignment {
  playerId: string;
  role: DefensiveRole;
  targetX: number;
  targetZ: number;
  markOpponentId: string | null;
  pressTriggerActive: boolean;
  staminaDrainMult: number;
  shouldApproachBall: boolean;
}

export interface DefensiveLinePlan {
  assignments: Map<string, DefensiveAssignment>;
  primaryPresserId: string | null;
  secondarySupportId: string | null;
  laneBlockerId: string | null;
  compactnessMeters: number;
  defensiveLineX: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function isDefender(pos: Position): boolean {
  return pos === 'CB' || pos === 'LB' || pos === 'RB';
}

function isWideBack(pos: Position): boolean {
  return pos === 'LB' || pos === 'RB';
}

function isAttacker(pos: Position): boolean {
  return pos === 'ST' || pos === 'LW' || pos === 'RW';
}

/**
 * Classify any player profile into one of the 8 elite gameplay archetypes
 * driving acceleration, close control, feints, space runs, and defensive reading.
 */
export function classifyEliteArchetype(profile: PlayerProfile): ElitePlayerArchetype {
  const { pac, acc, dri, pas, def, phy, sho } = profile.attrs;
  const pos = profile.position;
  if (pos === 'CB' || pos === 'CDM' || (def >= 78 && def >= sho + 12)) {
    return 'DEFENSIVE_SPECIALIST';
  }
  if ((pos === 'LW' || pos === 'RW') && (pac >= 85 || acc >= 85)) {
    return 'EXPLOSIVE_WINGER';
  }
  if (pos === 'ST' && phy >= 82 && phy >= dri) {
    return 'STRONG_FORWARD';
  }
  if (pos === 'ST' && pac >= 83) {
    return 'FAST_STRIKER';
  }
  if ((pos === 'CAM' || pos === 'CM') && pas >= 82 && dri >= 80) {
    return 'AGILE_PLAYMAKER';
  }
  if (pos === 'CM' && dri >= 78 && pac >= 76) {
    return 'BALL_CARRYING_MIDFIELDER';
  }
  if (dri >= 84) {
    return 'TECHNICAL_DRIBBLER';
  }
  return 'CREATIVE_ATTACKER';
}

/**
 * Compute attribute modifiers for each elite archetype without making skillful players invincible.
 */
export function getArchetypeGameplayModifiers(arch: ElitePlayerArchetype): {
  accelMult: number;
  sprintMult: number;
  dribbleControlMult: number;
  feintEffectiveness: number;
  firstTouchMult: number;
  defensiveReadMult: number;
} {
  switch (arch) {
    case 'EXPLOSIVE_WINGER':
      return { accelMult: 1.12, sprintMult: 1.09, dribbleControlMult: 1.05, feintEffectiveness: 1.08, firstTouchMult: 1.03, defensiveReadMult: 0.94 };
    case 'TECHNICAL_DRIBBLER':
      return { accelMult: 1.06, sprintMult: 1.02, dribbleControlMult: 1.14, feintEffectiveness: 1.15, firstTouchMult: 1.12, defensiveReadMult: 0.95 };
    case 'FAST_STRIKER':
      return { accelMult: 1.11, sprintMult: 1.10, dribbleControlMult: 1.01, feintEffectiveness: 1.04, firstTouchMult: 1.02, defensiveReadMult: 0.92 };
    case 'AGILE_PLAYMAKER':
      return { accelMult: 1.04, sprintMult: 1.0, dribbleControlMult: 1.11, feintEffectiveness: 1.09, firstTouchMult: 1.14, defensiveReadMult: 1.02 };
    case 'STRONG_FORWARD':
      return { accelMult: 0.98, sprintMult: 1.02, dribbleControlMult: 0.99, feintEffectiveness: 0.96, firstTouchMult: 1.03, defensiveReadMult: 0.98 };
    case 'CREATIVE_ATTACKER':
      return { accelMult: 1.05, sprintMult: 1.03, dribbleControlMult: 1.08, feintEffectiveness: 1.11, firstTouchMult: 1.08, defensiveReadMult: 0.96 };
    case 'BALL_CARRYING_MIDFIELDER':
      return { accelMult: 1.04, sprintMult: 1.02, dribbleControlMult: 1.07, feintEffectiveness: 1.04, firstTouchMult: 1.07, defensiveReadMult: 1.04 };
    case 'DEFENSIVE_SPECIALIST':
      return { accelMult: 1.01, sprintMult: 1.01, dribbleControlMult: 0.96, feintEffectiveness: 0.92, firstTouchMult: 0.98, defensiveReadMult: 1.14 };
  }
}

/**
 * SYSTEM 08 — COORDINATED DEFENSIVE ASSIGNMENT ALLOCATOR
 * Assigns at most 1 PRIMARY_PRESSER and 1 SECONDARY_SUPPORT near the ball carrier,
 * 1 PASSING_LANE_BLOCKER cutting the most dangerous forward lane,
 * while CBs hold central cover, FBs hold width, CDMs screen the zone ahead of the backline,
 * and attackers/unassigned players recover shape without chasing the ball.
 */
export function assignTeamDefensiveRoles(params: {
  defenders: DefensiveUnitState[];
  opponents: OpponentUnitState[];
  ballX: number;
  ballZ: number;
  ownGoalX: number; // -halfL for home, +halfL for away
  halfL: number;
  halfW: number;
  pressRadiusMeters: number;
  allowDoublePress: boolean;
  lineShiftMeters?: number;
  /** 0..1 intensity when opponent plays Tiki-Taka/Possession baiting, pulling line & pressers out of shape */
  baitIntensity?: number;
  prevPrimaryPresserId?: string | null;
  prevSecondarySupportId?: string | null;
}): DefensiveLinePlan {
  const {
    defenders,
    opponents,
    ballX,
    ballZ,
    ownGoalX,
    halfL,
    halfW,
    pressRadiusMeters,
    allowDoublePress,
    lineShiftMeters = 0,
    baitIntensity = 0,
    prevPrimaryPresserId = null,
    prevSecondarySupportId = null,
  } = params;

  const bait = clamp(baitIntensity, 0, 1);
  const dirForward = ownGoalX < 0 ? 1 : -1;
  const activeDefs = defenders.filter((d) => !d.isGK && !d.sentOff);
  const carrier = opponents.find((o) => o.hasBall) ?? null;
  const threatX = carrier ? carrier.x : ballX;
  const threatZ = carrier ? carrier.z : ballZ;
  const ballDistOwnGoal = Math.hypot(threatX - ownGoalX, threatZ);

  const assignments = new Map<string, DefensiveAssignment>();
  const usedIds = new Set<string>();

  // Pressing trigger: stricter when opponent is deep in their own half; baiting pulls pressers out even higher!
  const ballInOwnHalf = (threatX - ownGoalX) * dirForward < halfL * (1.08 + bait * 0.34);
  const pressTriggerActive = ballInOwnHalf || bait > 0.35 || ballDistOwnGoal < pressRadiusMeters + 14 + bait * 12;

  // Compact defensive line X anchored between ball depth and own box (baiting draws the defensive line forward, opening space behind!)
  const rawLineX = ownGoalX + dirForward * clamp(ballDistOwnGoal * (0.44 + bait * 0.10) + lineShiftMeters + bait * 7.5, 11, halfL * 1.05);
  const defensiveLineX = clamp(rawLineX, -halfL + 9, halfL - 9);
  const compactnessMeters = clamp(12 + (1 - Math.min(1, ballDistOwnGoal / (halfL * 1.5))) * 5.5, 11, 19);

  // 1. Score candidates for PRIMARY_PRESSER (favor nearest suitable midfielder/fullback; avoid pulling CB out unless urgent)
  let primaryPresser: DefensiveUnitState | null = null;
  let bestPresserScore = -1e9;
  for (const d of activeDefs) {
    const dist = Math.hypot(d.x - threatX, d.z - threatZ);
    // Cancel chasing if hopelessly out of position and stamina is critically low (unless last defender)
    const staminaPenalty = d.stamina < 24 ? 6.5 : 0;
    const cbHesitation = d.position === 'CB' && ballDistOwnGoal > 21 ? 5.2 : 0;
    const strikerReluctance = isAttacker(d.position) && ballInOwnHalf && dist > 16 ? 7.0 : 0;
    // Hysteresis prevents rapid presser flipping between adjacent frames
    const keepBonus = d.id === prevPrimaryPresserId && dist < 14 ? 2.6 : 0;
    const paceBonus = (d.pac / 99) * 1.6 + (d.def / 99) * 1.2;
    const score = -dist - staminaPenalty - cbHesitation - strikerReluctance + keepBonus + paceBonus;
    if (score > bestPresserScore) {
      bestPresserScore = score;
      primaryPresser = d;
    }
  }

  if (primaryPresser) {
    usedIds.add(primaryPresser.id);
    // Approach goal-side of carrier (between ball and own goal) instead of blindly diving behind
    const gdx = ownGoalX - threatX;
    const gdz = -threatZ;
    const gd = Math.hypot(gdx, gdz) || 1;
    const pressGoalSideDist = ballDistOwnGoal < 18 ? 0.55 : 1.35;
    assignments.set(primaryPresser.id, {
      playerId: primaryPresser.id,
      role: 'PRIMARY_PRESSER',
      targetX: clamp(threatX + (gdx / gd) * pressGoalSideDist, -halfL + 1.5, halfL - 1.5),
      targetZ: clamp(threatZ + (gdz / gd) * pressGoalSideDist, -halfW + 1.5, halfW - 1.5),
      markOpponentId: carrier?.id ?? null,
      pressTriggerActive,
      staminaDrainMult: pressTriggerActive ? 1.38 : 1.05,
      shouldApproachBall: true,
    });
  }

  // 2. Assign SECONDARY_SUPPORT (cover shoulder behind primary presser; only approaches tightly on double press)
  let secondarySupport: DefensiveUnitState | null = null;
  if (primaryPresser) {
    let bestSupScore = -1e9;
    for (const d of activeDefs) {
      if (usedIds.has(d.id)) continue;
      const dist = Math.hypot(d.x - threatX, d.z - threatZ);
      if (dist > pressRadiusMeters + 16 && !allowDoublePress) continue;
      const rolePref = d.position === 'CDM' || d.position === 'CM' || isWideBack(d.position) ? 2.4 : 0;
      const keepCoverBonus = d.id === prevSecondarySupportId && dist < pressRadiusMeters + 14 ? 2.0 : 0;
      const score = -dist + rolePref + keepCoverBonus + (d.def / 99) * 1.4;
      if (score > bestSupScore) {
        bestSupScore = score;
        secondarySupport = d;
      }
    }
    if (secondarySupport) {
      usedIds.add(secondarySupport.id);
      const gdx = ownGoalX - threatX;
      const gdz = -threatZ;
      const gd = Math.hypot(gdx, gdz) || 1;
      const trappedWideOrBox =
        ballDistOwnGoal < 16 || (Math.abs(threatZ) > halfW * 0.42 && ballDistOwnGoal < 24);
      // Avoid pulling a second defender inside the box if another attacker is left completely open near goal
      const openBoxRunner = opponents.some(
        (o) =>
          !o.hasBall &&
          Math.hypot(o.x - ownGoalX, o.z) < 16 &&
          activeDefs.every((df) => df.id === primaryPresser.id || df.id === secondarySupport!.id || Math.hypot(df.x - o.x, df.z - o.z) > 5.0),
      );
      const commitDouble =
        (allowDoublePress && trappedWideOrBox && !(ballDistOwnGoal < 16 && openBoxRunner)) ||
        (bait > 0.58 && ballDistOwnGoal > 20);
      const supportDepth = commitDouble ? 2.6 : 5.8 - bait * 2.2;
      const sideSign = threatZ >= 0 ? -1 : 1;
      assignments.set(secondarySupport.id, {
        playerId: secondarySupport.id,
        role: 'SECONDARY_SUPPORT',
        targetX: clamp(threatX + (gdx / gd) * supportDepth, -halfL + 2, halfL - 2),
        targetZ: clamp(threatZ + (gdz / gd) * supportDepth + sideSign * (commitDouble ? 2.2 : 3.2 - bait * 0.8), -halfW + 2, halfW - 2),
        markOpponentId: null,
        pressTriggerActive: commitDouble || bait > 0.45,
        staminaDrainMult: commitDouble ? 1.18 : 0.94 + bait * 0.14,
        shouldApproachBall: commitDouble || bait > 0.62,
      });
    }
  }

  // 3. Assign PASSING_LANE_BLOCKER cutting the most dangerous forward opponent lane
  const dangerousReceiver = opponents
    .filter((o) => !o.hasBall)
    .map((o) => {
      const distGoal = Math.hypot(o.x - ownGoalX, o.z);
      const isForwardThreat = (o.x - threatX) * -dirForward > -2.5;
      const laneLen = Math.hypot(o.x - threatX, o.z - threatZ);
      const lanePenalty = laneLen > 32 ? 12 : laneLen < 4.5 ? 8 : 0;
      const dangerScore = distGoal + (isForwardThreat ? -8 : 10) + lanePenalty;
      return { o, dangerScore };
    })
    .sort((a, b) => a.dangerScore - b.dangerScore)[0]?.o ?? null;

  let laneBlocker: DefensiveUnitState | null = null;
  if (dangerousReceiver) {
    const midLaneX = (threatX + dangerousReceiver.x) * 0.5;
    const midLaneZ = (threatZ + dangerousReceiver.z) * 0.5;
    let bestLaneScore = -1e9;
    for (const d of activeDefs) {
      if (usedIds.has(d.id)) continue;
      const dist = Math.hypot(d.x - midLaneX, d.z - midLaneZ);
      const rolePref = d.position === 'CDM' || d.position === 'CM' || d.position === 'CAM' ? 2.8 : 0;
      const score = -dist + rolePref;
      if (score > bestLaneScore) {
        bestLaneScore = score;
        laneBlocker = d;
      }
    }
    if (laneBlocker) {
      usedIds.add(laneBlocker.id);
      assignments.set(laneBlocker.id, {
        playerId: laneBlocker.id,
        role: 'PASSING_LANE_BLOCKER',
        targetX: clamp(midLaneX, -halfL + 3, halfL - 3),
        targetZ: clamp(midLaneZ, -halfW + 2, halfW - 2),
        markOpponentId: dangerousReceiver.id,
        pressTriggerActive: false,
        staminaDrainMult: 0.92,
        shouldApproachBall: false,
      });
    }
  }

  // 4. Assign remaining defenders to structured zonal / marking roles (NEVER chasing the ball!)
  // Process CBs first for central threats, then wide backs for flank threats, then midfield/attack.
  const unmarkedOpps = opponents
    .filter((o) => !o.hasBall && o.id !== dangerousReceiver?.id)
    .sort((a, b) => Math.hypot(a.x - ownGoalX, a.z) - Math.hypot(b.x - ownGoalX, b.z));

  const ballShiftZ = clamp(threatZ * 0.34, -halfW * 0.38, halfW * 0.38);
  const markedOppIds = new Set<string>();
  if (carrier) markedOppIds.add(carrier.id);
  if (dangerousReceiver && laneBlocker) markedOppIds.add(dangerousReceiver.id);

  const orderedDefs = [...activeDefs].sort((a, b) => {
    const rank = (pos: Position) => (pos === 'CB' ? 0 : isWideBack(pos) ? 1 : pos === 'CDM' ? 2 : 3);
    return rank(a.position) - rank(b.position);
  });

  for (const d of orderedDefs) {
    if (usedIds.has(d.id)) continue;

    // Check if player is caught well ahead of the ball during transition -> RECOVERY_RUNNER
    // CBs stay synced to the backline unless drastically stranded (>11m ahead of ball)
    const aheadOfBall = (d.x - threatX) * dirForward > (d.position === 'CB' ? 11.5 : 7.5);
    if (aheadOfBall && !isAttacker(d.position)) {
      assignments.set(d.id, {
        playerId: d.id,
        role: 'RECOVERY_RUNNER',
        targetX: clamp(defensiveLineX + dirForward * (d.position === 'CDM' ? 5.5 : 1.0), -halfL + 4, halfL - 4),
        targetZ: clamp(d.homeZ * 0.72 + ballShiftZ * 0.45, -halfW + 3, halfW - 3),
        markOpponentId: null,
        pressTriggerActive: false,
        staminaDrainMult: 1.08,
        shouldApproachBall: false,
      });
      continue;
    }

    if (d.position === 'CB') {
      // CBs prioritize CENTRAL threats so they never get dragged to the touchline leaving strikers free!
      const oppMark =
        unmarkedOpps.find(
          (o) =>
            !markedOppIds.has(o.id) &&
            Math.abs(o.z) < halfW * 0.54 &&
            Math.abs(o.z - d.z) < 12.5 &&
            Math.hypot(o.x - ownGoalX, o.z) < halfL * 1.15,
        ) ??
        unmarkedOpps.find(
          (o) => !markedOppIds.has(o.id) && Math.abs(o.z) < halfW * 0.65 && Math.abs(o.z - d.z) < 10.5 && Math.hypot(o.x - ownGoalX, o.z) < 26,
        );
      if (oppMark) markedOppIds.add(oppMark.id);
      const isDeepest = ballDistOwnGoal < 24;
      const anchorZ = clamp(d.homeZ * 0.56 + ballShiftZ * 0.75, -halfW * 0.42, halfW * 0.42);
      const leadX = oppMark ? oppMark.x + oppMark.vx * 0.28 : 0;
      const leadZ = oppMark ? oppMark.z + oppMark.vz * 0.28 : 0;
      const targetX = oppMark
        ? clamp((leadX + ownGoalX) * 0.34 + defensiveLineX * 0.66, -halfL + 4, halfL - 4)
        : defensiveLineX - dirForward * (isDeepest ? 1.8 : 0.4);
      const targetZ = oppMark ? clamp(leadZ * 0.65 + anchorZ * 0.35, -halfW * 0.45, halfW * 0.45) : anchorZ;
      assignments.set(d.id, {
        playerId: d.id,
        role: isDeepest ? 'DEEP_DEFENSIVE_COVER' : 'CENTRAL_COVER',
        targetX,
        targetZ,
        markOpponentId: oppMark?.id ?? null,
        pressTriggerActive: false,
        staminaDrainMult: 0.86,
        shouldApproachBall: false,
      });
    } else if (isWideBack(d.position)) {
      const wingSign = d.position === 'LB' ? -1 : 1;
      // Fullbacks strictly prioritize wide wingers on their own flank with velocity lead to block cuts behind
      const oppWinger = unmarkedOpps.find(
        (o) => !markedOppIds.has(o.id) && Math.sign(o.z) === wingSign && Math.abs(o.z) > halfW * 0.34,
      );
      if (oppWinger) markedOppIds.add(oppWinger.id);
      const leadWingerZ = oppWinger ? oppWinger.z + oppWinger.vz * 0.26 : 0;
      const targetZ = oppWinger
        ? clamp(leadWingerZ * 0.72 + wingSign * 1.8, -halfW + 2.5, halfW - 2.5)
        : clamp(wingSign * halfW * 0.64 + ballShiftZ * 0.4, -halfW + 2.5, halfW - 2.5);
      const targetX = clamp(defensiveLineX + dirForward * 1.4, -halfL + 4, halfL - 4);
      assignments.set(d.id, {
        playerId: d.id,
        role: 'WIDE_COVER',
        targetX,
        targetZ,
        markOpponentId: oppWinger?.id ?? null,
        pressTriggerActive: false,
        staminaDrainMult: 0.90,
        shouldApproachBall: false,
      });
    } else if (d.position === 'CDM') {
      // Screen central cover-shadow corridor between ball threat and own goal center
      const shadowZ = clamp(ballShiftZ * 0.55 + threatZ * 0.25, -halfW * 0.32, halfW * 0.32);
      assignments.set(d.id, {
        playerId: d.id,
        role: 'CENTRAL_COVER',
        targetX: clamp(defensiveLineX + dirForward * 7.8, -halfL + 7, halfL - 7),
        targetZ: shadowZ,
        markOpponentId: null,
        pressTriggerActive: false,
        staminaDrainMult: 0.90,
        shouldApproachBall: false,
      });
    } else {
      // Midfielders & attackers protect shape/outlets rather than collapsing onto own box
      const restDepth = isAttacker(d.position) ? compactnessMeters + 12 : compactnessMeters * 0.72;
      assignments.set(d.id, {
        playerId: d.id,
        role: isAttacker(d.position) ? 'PASSING_LANE_BLOCKER' : 'RECOVERY_RUNNER',
        targetX: clamp(defensiveLineX + dirForward * restDepth, -halfL + 8, halfL - 8),
        targetZ: clamp(d.homeZ * 0.65 + ballShiftZ * 0.5, -halfW + 3, halfW - 3),
        markOpponentId: null,
        pressTriggerActive: false,
        staminaDrainMult: 0.84,
        shouldApproachBall: false,
      });
    }
  }

  // Synchronize backline depth across non-pressing CB/LB/RB so no lone defender breaks the offside line
  const backlineAssigns: DefensiveAssignment[] = [];
  for (const d of activeDefs) {
    if (d.position !== 'CB' && !isWideBack(d.position)) continue;
    const a = assignments.get(d.id);
    if (!a || a.role === 'PRIMARY_PRESSER' || (a.role === 'RECOVERY_RUNNER' && d.position !== 'CB')) continue;
    backlineAssigns.push(a);
  }
  if (backlineAssigns.length >= 2) {
    const avgLineX = backlineAssigns.reduce((acc, a) => acc + a.targetX, 0) / backlineAssigns.length;
    for (const a of backlineAssigns) {
      const diffX = a.targetX - avgLineX;
      if (Math.abs(diffX) > 1.55) {
        a.targetX = clamp(avgLineX + Math.sign(diffX) * 1.55, -halfL + 4, halfL - 4);
      }
    }
  }

  return {
    assignments,
    primaryPresserId: primaryPresser?.id ?? null,
    secondarySupportId: secondarySupport?.id ?? null,
    laneBlockerId: laneBlocker?.id ?? null,
    compactnessMeters,
    defensiveLineX,
  };
}

// =========================================================================
// SYSTEM 06 & 07 — 9 Modular Individual Player AI Subsystems
// =========================================================================

export interface PlayerPerceptionSnapshot {
  ballX: number;
  ballZ: number;
  ownGoalX: number;
  oppGoalX: number;
  distToBall: number;
  distToOppGoal: number;
  distToOwnGoal: number;
  nearestOpponentDist: number;
  nearestTeammateDist: number;
  freeSpaceAhead: number; // meters
  hasClearShotLane: boolean;
  passingLaneBlocked: boolean;
  defensiveDanger: number; // 0..1
  staminaPct: number;
  scoreDiff: number;
  matchClockNorm: number; // 0..1
  hasTeamPossession: boolean;
  isCounterAttack: boolean;
}

export const PlayerPerceptionSystem = {
  build(params: {
    selfX: number;
    selfZ: number;
    ballX: number;
    ballZ: number;
    ownGoalX: number;
    oppGoalX: number;
    opponents: ReadonlyArray<{ x: number; z: number }>;
    teammates: ReadonlyArray<{ x: number; z: number }>;
    staminaPct: number;
    scoreDiff: number;
    matchClockNorm: number;
    hasTeamPossession: boolean;
    isCounterAttack: boolean;
  }): PlayerPerceptionSnapshot {
    const dir = params.oppGoalX > params.ownGoalX ? 1 : -1;
    let nearestOpponentDist = 99;
    let freeSpaceAhead = 25;
    let shotLaneBlocked = false;
    for (const o of params.opponents) {
      const d = Math.hypot(o.x - params.selfX, o.z - params.selfZ);
      if (d < nearestOpponentDist) nearestOpponentDist = d;
      const ahead = (o.x - params.selfX) * dir;
      if (ahead > 0 && ahead < freeSpaceAhead && Math.abs(o.z - params.selfZ) < 3.6) {
        freeSpaceAhead = ahead;
      }
      if (ahead > 0 && ahead < 10 && Math.abs(o.z - params.selfZ) < 1.55) {
        shotLaneBlocked = true;
      }
    }
    let nearestTeammateDist = 99;
    for (const m of params.teammates) {
      const d = Math.hypot(m.x - params.selfX, m.z - params.selfZ);
      if (d < nearestTeammateDist) nearestTeammateDist = d;
    }
    const distToOwnGoal = Math.hypot(params.ballX - params.ownGoalX, params.ballZ);
    const defensiveDanger = clamp(1 - distToOwnGoal / 52, 0, 1);

    return {
      ballX: params.ballX,
      ballZ: params.ballZ,
      ownGoalX: params.ownGoalX,
      oppGoalX: params.oppGoalX,
      distToBall: Math.hypot(params.ballX - params.selfX, params.ballZ - params.selfZ),
      distToOppGoal: Math.hypot(params.oppGoalX - params.selfX, params.selfZ),
      distToOwnGoal,
      nearestOpponentDist,
      nearestTeammateDist,
      freeSpaceAhead,
      hasClearShotLane: !shotLaneBlocked,
      passingLaneBlocked: freeSpaceAhead < 3.5,
      defensiveDanger,
      staminaPct: params.staminaPct,
      scoreDiff: params.scoreDiff,
      matchClockNorm: params.matchClockNorm,
      hasTeamPossession: params.hasTeamPossession,
      isCounterAttack: params.isCounterAttack,
    };
  },
};

export const PlayerPersonalitySystem = {
  createBrain(profile: PlayerProfile): PlayerAIBrain {
    return buildPlayerAIBrain(profile, buildPlayerPersonality(profile));
  },
  classifyArchetype: classifyEliteArchetype,
  getModifiers: getArchetypeGameplayModifiers,
};

export const PlayerRoleSystem = {
  groupOf: getPlayerRoleGroup,
  getPositionDirective(pos: Position): {
    stayWideBias: number;
    overlapBias: number;
    inBehindRunBias: number;
    pocketDropBias: number;
    holdLineDiscipline: number;
  } {
    switch (pos) {
      case 'ST':
        return { stayWideBias: 0.15, overlapBias: 0.0, inBehindRunBias: 0.94, pocketDropBias: 0.28, holdLineDiscipline: 0.2 };
      case 'LW':
      case 'RW':
        return { stayWideBias: 0.85, overlapBias: 0.35, inBehindRunBias: 0.78, pocketDropBias: 0.35, holdLineDiscipline: 0.3 };
      case 'CAM':
        return { stayWideBias: 0.22, overlapBias: 0.2, inBehindRunBias: 0.62, pocketDropBias: 0.92, holdLineDiscipline: 0.45 };
      case 'CM':
        return { stayWideBias: 0.28, overlapBias: 0.25, inBehindRunBias: 0.40, pocketDropBias: 0.68, holdLineDiscipline: 0.65 };
      case 'CDM':
        return { stayWideBias: 0.10, overlapBias: 0.05, inBehindRunBias: 0.12, pocketDropBias: 0.45, holdLineDiscipline: 0.92 };
      case 'LB':
      case 'RB':
        return { stayWideBias: 0.88, overlapBias: 0.76, inBehindRunBias: 0.32, pocketDropBias: 0.15, holdLineDiscipline: 0.82 };
      case 'CB':
        return { stayWideBias: 0.05, overlapBias: 0.02, inBehindRunBias: 0.05, pocketDropBias: 0.05, holdLineDiscipline: 0.96 };
      case 'GK':
        return { stayWideBias: 0, overlapBias: 0, inBehindRunBias: 0, pocketDropBias: 0, holdLineDiscipline: 1 };
    }
  },
};

export const PlayerBallDecisionSystem = {
  decide(brain: PlayerAIBrain, ctx: RoleOnBallContext) {
    return evaluateRoleOnBallDecision(brain, ctx);
  },
};

export const PlayerOffBallMovementAI = {
  computeAttackingRunOffset(params: {
    profile: PlayerProfile;
    ballX: number;
    ballZ: number;
    halfL: number;
    halfW: number;
    attackDir: 1 | -1;
    clockSec: number;
    slotIndex: number;
    staminaPct: number;
  }): { dx: number; dz: number; linePushBonus: number } {
    const base = computeArchetypeOffBallOffset(
      params.profile.style,
      params.ballX,
      params.ballZ,
      params.halfL,
      params.halfW,
      params.attackDir,
      true,
      params.clockSec,
      params.slotIndex,
    );
    const directive = PlayerRoleSystem.getPositionDirective(params.profile.position);
    const energy = clamp(params.staminaPct / 100, 0.35, 1.0);
    return {
      dx: (base.dx + directive.inBehindRunBias * params.attackDir * 2.2) * energy,
      dz: base.dz + Math.sign(params.ballZ || 1) * (directive.stayWideBias > 0.7 ? 1.8 : 0),
      linePushBonus: base.linePushBonus,
    };
  },
};

export const PlayerAttackingAI = {
  shouldMakeDiagonalRun(position: Position, hasSpaceAhead: boolean, staminaPct: number): boolean {
    if (staminaPct < 22) return false;
    return (position === 'ST' || position === 'LW' || position === 'RW' || position === 'CAM') && hasSpaceAhead;
  },
};

export const PlayerDefensiveAI = {
  assignRoles: assignTeamDefensiveRoles,
};

export const PlayerMovementAI = {
  steerTowardTarget(selfX: number, selfZ: number, targetX: number, targetZ: number, stopRadius = 0.45): { x: number; z: number; mag: number } {
    const dx = targetX - selfX;
    const dz = targetZ - selfZ;
    const d = Math.hypot(dx, dz);
    if (d <= stopRadius) return { x: 0, z: 0, mag: 0 };
    return {
      x: dx / d,
      z: dz / d,
      mag: clamp(d / 3.5, 0.25, 1.0),
    };
  },
};

export const PlayerDecisionSystem = {
  evaluateMode(perception: PlayerPerceptionSnapshot, hasBall: boolean, difficulty: DifficultyLevel): 'ATTACK' | 'SUPPORT' | 'DEFEND_PRESS' | 'DEFEND_SHAPE' {
    if (hasBall) return 'ATTACK';
    if (perception.hasTeamPossession) return 'SUPPORT';
    const pressThreshold = difficulty === 'LEGEND' ? 16 : difficulty === 'PRO' ? 13 : 10;
    if (perception.distToBall < pressThreshold || perception.defensiveDanger > 0.65) {
      return 'DEFEND_PRESS';
    }
    return 'DEFEND_SHAPE';
  },
};
