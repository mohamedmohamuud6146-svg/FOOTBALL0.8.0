import type { Position, TacticStyle } from '../types/game';

export type AttackingSupportRole =
  | 'CARRIER'
  | 'PRIMARY_SUPPORT'
  | 'SECONDARY_SUPPORT'
  | 'BACKWARD_OPTION'
  | 'WIDE_OPTION'
  | 'FORWARD_RUN'
  | 'OVERLAP_RUN'
  | 'UNDERLAP_RUN'
  | 'THIRD_MAN_RUN'
  | 'SPACE_CREATOR'
  | 'CHECKING_RUN'
  | 'CHANNEL_RUN'
  | 'NEAR_POST_RUN'
  | 'BACK_POST_RUN'
  | 'DEFENSIVE_COVER'
  | 'DEFENSIVE_COVER_RUN';

export interface PositionTacticalProfile {
  holdWidth: number; // 0..1
  forwardDrive: number; // 0..1
  centralProtect: number; // 0..1
  defensiveRecovery: number; // 0..1
  offsideAwareness: number; // 0..1
  restDefense: boolean;
}

export const POSITION_TACTICAL_PROFILES: Record<Position | 'SS' | 'CF', PositionTacticalProfile> = {
  GK: { holdWidth: 0.05, forwardDrive: 0.0, centralProtect: 1.0, defensiveRecovery: 1.0, offsideAwareness: 0.2, restDefense: true },
  CB: { holdWidth: 0.22, forwardDrive: 0.14, centralProtect: 0.96, defensiveRecovery: 0.95, offsideAwareness: 0.85, restDefense: true },
  RB: { holdWidth: 0.88, forwardDrive: 0.62, centralProtect: 0.25, defensiveRecovery: 0.88, offsideAwareness: 0.72, restDefense: false },
  LB: { holdWidth: 0.88, forwardDrive: 0.62, centralProtect: 0.25, defensiveRecovery: 0.88, offsideAwareness: 0.72, restDefense: false },
  CDM: { holdWidth: 0.28, forwardDrive: 0.34, centralProtect: 0.94, defensiveRecovery: 0.92, offsideAwareness: 0.68, restDefense: true },
  CM: { holdWidth: 0.48, forwardDrive: 0.64, centralProtect: 0.62, defensiveRecovery: 0.78, offsideAwareness: 0.75, restDefense: false },
  CAM: { holdWidth: 0.38, forwardDrive: 0.82, centralProtect: 0.36, defensiveRecovery: 0.52, offsideAwareness: 0.86, restDefense: false },
  RW: { holdWidth: 0.92, forwardDrive: 0.88, centralProtect: 0.16, defensiveRecovery: 0.58, offsideAwareness: 0.88, restDefense: false },
  LW: { holdWidth: 0.92, forwardDrive: 0.88, centralProtect: 0.16, defensiveRecovery: 0.58, offsideAwareness: 0.88, restDefense: false },
  SS: { holdWidth: 0.36, forwardDrive: 0.88, centralProtect: 0.22, defensiveRecovery: 0.45, offsideAwareness: 0.90, restDefense: false },
  ST: { holdWidth: 0.30, forwardDrive: 0.96, centralProtect: 0.12, defensiveRecovery: 0.34, offsideAwareness: 0.94, restDefense: false },
  CF: { holdWidth: 0.30, forwardDrive: 0.96, centralProtect: 0.12, defensiveRecovery: 0.34, offsideAwareness: 0.94, restDefense: false },
};

export interface TeamPlayerSnapshot {
  id: string;
  position: Position;
  x: number;
  z: number;
  vx: number;
  vz: number;
  homeNx: number; // normalized (-0.9..0) own-half anchor
  homeNz: number; // normalized (-1..1) lateral anchor
  baseTargetX: number;
  baseTargetZ: number;
  stamina: number;
  pac: number;
  vis: number;
  pas: number;
  def: number;
  ovr: number;
  isGK: boolean;
  sentOff: boolean;
  hasBall: boolean;
}

export interface OpponentSnapshotLite {
  id: string;
  x: number;
  z: number;
  isGK: boolean;
}

export interface AttackingSupportAssignment {
  playerId: string;
  role: AttackingSupportRole;
  targetX: number;
  targetZ: number;
  callingForBall: boolean;
  /** Confidence / tactical awareness weight (0.55..1.0) influenced by vision/ovr/stamina */
  awareness: number;
}

export interface TeamAttackingPlan {
  assignments: Map<string, AttackingSupportAssignment>;
  primarySupportId: string | null;
  secondarySupportId: string | null;
  backwardOptionId: string | null;
  overlapRunnerId: string | null;
  thirdManRunnerId: string | null;
  minSpacingEnforced: number;
}

export interface TeamShapeMetrics {
  clusterCount: number;
  avgTeammateSpacing: number;
  widthSpread: number;
  depthSpread: number;
  passingOptionsCount: number;
  duplicateDestinationCount: number;
}

export interface RawLabelCandidate {
  id: string;
  name: string;
  shirtNumber: number;
  team: 'home' | 'away';
  screenX: number;
  screenY: number;
  isActive: boolean;
  isCarrier: boolean;
  distanceScale: number;
  worldDist: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function isWideWinger(pos: Position): boolean {
  return pos === 'LW' || pos === 'RW';
}

function isFullback(pos: Position): boolean {
  return pos === 'LB' || pos === 'RB';
}

function isMidfielder(pos: Position): boolean {
  return pos === 'CDM' || pos === 'CM' || pos === 'CAM';
}

function isForward(pos: Position): boolean {
  return pos === 'ST' || pos === 'LW' || pos === 'RW';
}

/**
 * Deterministic Team-Wide Attacking Support, Off-Ball Movement & Anti-Crowding Allocator.
 * Replaces independent per-player ball magnets with clear football responsibilities:
 * - PRIMARY_SUPPORT / SECONDARY_SUPPORT (diagonal passing triangles)
 * - BACKWARD_OPTION (safe recycle pivot)
 * - WIDE_OPTION (touchline stretch)
 * - OVERLAP_RUN / UNDERLAP_RUN (coordinated fullback + winger interaction)
 * - THIRD_MAN_RUN (midfielder attacking space ahead of a supporting link player)
 * - SPACE_CREATOR (decoy/channel pull away from central congestion)
 * - FORWARD_RUN (shoulder run respecting the offside line)
 * - DEFENSIVE_COVER (rest defense holding central/wide balance)
 * Finally executes a dynamic spacing repulsion pass so teammates NEVER stack on one target.
 */
export function assignTeamAttackingSupportPlan(params: {
  teammates: TeamPlayerSnapshot[];
  opponents: OpponentSnapshotLite[];
  ballX: number;
  ballZ: number;
  attackDir: 1 | -1;
  halfL: number;
  halfW: number;
  tacticStyle: TacticStyle;
  isCounterAttack: boolean;
  prevPrimarySupportId?: string | null;
  prevSecondarySupportId?: string | null;
  prevOverlapRunnerId?: string | null;
}): TeamAttackingPlan {
  const {
    teammates,
    opponents,
    ballX,
    ballZ,
    attackDir,
    halfL,
    halfW,
    tacticStyle,
    isCounterAttack,
    prevPrimarySupportId = null,
    prevSecondarySupportId = null,
    prevOverlapRunnerId = null,
  } = params;

  const active = teammates.filter((t) => !t.isGK && !t.sentOff);
  const carrier = active.find((t) => t.hasBall) ?? null;
  const assignments = new Map<string, AttackingSupportAssignment>();

  const isSmallSided = active.length <= 5;
  const baseMinSpacing = isSmallSided
    ? clamp(halfW * 0.24, 5.2, 7.2)
    : tacticStyle === 'TIKI_TAKA'
    ? clamp(halfW * 0.19, 6.2, 8.6)
    : tacticStyle === 'LOW_BLOCK'
    ? clamp(halfW * 0.18, 5.8, 8.2)
    : tacticStyle === 'WING_PLAY'
    ? clamp(halfW * 0.27, 8.2, 12.2)
    : tacticStyle === 'COUNTER' || tacticStyle === 'LONG_BALL'
    ? clamp(halfW * 0.26, 8.0, 11.6)
    : clamp(halfW * 0.23, 7.2, 10.2);

  if (!carrier) {
    // No carrier on this team: seed assignments from base tactical anchors + run de-confliction
    for (const p of active) {
      const awareness = clamp((p.vis * 0.45 + p.ovr * 0.4 + p.stamina * 0.15) / 100, 0.55, 1.0);
      assignments.set(p.id, {
        playerId: p.id,
        role: p.position === 'CB' ? 'DEFENSIVE_COVER' : isForward(p.position) ? 'FORWARD_RUN' : 'SECONDARY_SUPPORT',
        targetX: p.baseTargetX,
        targetZ: p.baseTargetZ,
        callingForBall: false,
        awareness,
      });
    }
    enforceDestinationSpacing(assignments, active, halfL, halfW, baseMinSpacing);
    return {
      assignments,
      primarySupportId: null,
      secondarySupportId: null,
      backwardOptionId: null,
      overlapRunnerId: null,
      thirdManRunnerId: null,
      minSpacingEnforced: baseMinSpacing,
    };
  }

  // Compute safe offside line X from opposing non-GK players
  const sortedOpps = opponents
    .filter((o) => !o.isGK)
    .sort((a, b) => (attackDir > 0 ? b.x - a.x : a.x - b.x));
  // second-last opponent including GK (GK is usually deepest, so sortedOpps[0] is typically the last outfield defender)
  const rawOffsideLine = sortedOpps[0] ? sortedOpps[0].x : attackDir * halfL * 0.62;
  const safeOffsideX = rawOffsideLine - attackDir * 0.50;
  const clampSafe = (xVal: number) =>
    attackDir > 0
      ? Math.min(xVal, Math.max(0, safeOffsideX, ballX))
      : Math.max(xVal, Math.min(0, safeOffsideX, ballX));

  const usedIds = new Set<string>([carrier.id]);
  assignments.set(carrier.id, {
    playerId: carrier.id,
    role: 'CARRIER',
    targetX: carrier.x,
    targetZ: carrier.z,
    callingForBall: false,
    awareness: 1,
  });

  const triDist =
    tacticStyle === 'TIKI_TAKA'
      ? isSmallSided
        ? 6.0
        : 7.8
      : tacticStyle === 'WING_PLAY'
      ? isSmallSided
        ? 9.0
        : 13.6
      : tacticStyle === 'LONG_BALL'
      ? isSmallSided
        ? 9.4
        : 15.0
      : tacticStyle === 'LOW_BLOCK'
      ? isSmallSided
        ? 6.6
        : 8.4
      : tacticStyle === 'COUNTER'
      ? isSmallSided
        ? 8.8
        : 13.2
      : isSmallSided
      ? 7.4
      : 10.6;

  const carrierFlank = carrier.z >= 0 ? 1 : -1;
  const ballAdv = ballX * attackDir;
  const ballWide = Math.abs(ballZ) > halfW * 0.42;

  const computeAwareness = (p: TeamPlayerSnapshot): number => {
    const fatiguePenalty = p.stamina < 35 ? (35 - p.stamina) * 0.004 : 0;
    return clamp((p.vis * 0.45 + p.ovr * 0.4 + p.pas * 0.15) / 100 - fatiguePenalty, 0.52, 1.0);
  };

  // Helper: nearest opponent distance to a candidate target (space quality!)
  const spaceClearance = (tx: number, tz: number): number => {
    let minD = 24;
    for (const o of opponents) {
      if (o.isGK) continue;
      const d = Math.hypot(o.x - tx, o.z - tz);
      if (d < minD) minD = d;
    }
    return minD;
  };

  // 1. Assign BACKWARD_OPTION (safe pivot behind carrier for recycling possession — CB/CDM preferred)
  let backwardOption: TeamPlayerSnapshot | null = null;
  let bestBackScore = -1e9;
  for (const p of active) {
    if (usedIds.has(p.id)) continue;
    if (!isMidfielder(p.position) && p.position !== 'CB' && !isFullback(p.position)) continue;
    const dist = Math.hypot(p.x - carrier.x, p.z - carrier.z);
    const isBehind = (p.x - carrier.x) * attackDir < 1.5;
    const roleBonus = p.position === 'CDM' ? 5.5 : p.position === 'CB' ? 3.5 : p.position === 'CM' ? 2.5 : 0.8;
    const score = roleBonus + (isBehind ? 4.2 : -3.5) - Math.abs(dist - triDist * 1.15) * 0.55;
    if (score > bestBackScore) {
      bestBackScore = score;
      backwardOption = p;
    }
  }
  if (backwardOption) {
    usedIds.add(backwardOption.id);
    const backX = clamp(carrier.x - attackDir * (triDist * 0.92), -halfL + 5.5, halfL - 5.5);
    const backZ = clamp(
      lerp(backwardOption.baseTargetZ, carrier.z - carrierFlank * 4.5, 0.35),
      -halfW + 3.5,
      halfW - 3.5,
    );
    const aw = computeAwareness(backwardOption);
    assignments.set(backwardOption.id, {
      playerId: backwardOption.id,
      role: 'BACKWARD_OPTION',
      targetX: lerp(backwardOption.baseTargetX, backX, 0.58 * aw + 0.18),
      targetZ: lerp(backwardOption.baseTargetZ, backZ, 0.52 * aw + 0.15),
      callingForBall: false,
      awareness: aw,
    });
  }

  // 2. Assign PRIMARY_SUPPORT (closest diagonal link option — never directly behind/on top of carrier)
  let primarySupport: TeamPlayerSnapshot | null = null;
  let bestPriScore = -1e9;
  for (const p of active) {
    if (usedIds.has(p.id) || p.position === 'CB') continue;
    const dist = Math.hypot(p.x - carrier.x, p.z - carrier.z);
    if (dist > triDist * 3.1 && !isSmallSided) continue;
    const roleBonus = isMidfielder(p.position) ? 4.2 : isFullback(p.position) ? 2.1 : isWideWinger(p.position) ? 2.0 : 0.5;
    const keepBonus = p.id === prevPrimarySupportId ? 2.2 : 0;
    const score = roleBonus + keepBonus - Math.abs(dist - triDist) * 0.65 + (p.vis / 99) * 1.6;
    if (score > bestPriScore) {
      bestPriScore = score;
      primarySupport = p;
    }
  }
  if (primarySupport) {
    usedIds.add(primarySupport.id);
    const aw = computeAwareness(primarySupport);
    const sideSign = primarySupport.z >= carrier.z ? 1 : -1;
    // Choose cleaner diagonal lane between ahead-left / ahead-right of carrier
    const candAheadX = clampSafe(clamp(carrier.x + attackDir * (triDist * 0.68), -halfL + 5, halfL - 5));
    const candZ1 = clamp(carrier.z + sideSign * (triDist * 0.78), -halfW + 3.2, halfW - 3.2);
    const candZ2 = clamp(carrier.z - sideSign * (triDist * 0.78), -halfW + 3.2, halfW - 3.2);
    const chosenZ = spaceClearance(candAheadX, candZ1) >= spaceClearance(candAheadX, candZ2) - 1.2 ? candZ1 : candZ2;
    const blendW = clamp(0.46 + aw * 0.24, 0.42, 0.70);
    const tx = clamp(lerp(primarySupport.baseTargetX, candAheadX, blendW), -halfL + 5, halfL - 5);
    const tz = clamp(lerp(primarySupport.baseTargetZ, chosenZ, blendW), -halfW + 3.2, halfW - 3.2);
    assignments.set(primarySupport.id, {
      playerId: primarySupport.id,
      role: 'PRIMARY_SUPPORT',
      targetX: tx,
      targetZ: tz,
      callingForBall: spaceClearance(primarySupport.x, primarySupport.z) > 4.2 && (primarySupport.x - carrier.x) * attackDir > 2.2,
      awareness: aw,
    });
  }

  // 3. Assign SECONDARY_SUPPORT (opposite triangle angle to PRIMARY_SUPPORT so carrier has a real triangle!)
  let secondarySupport: TeamPlayerSnapshot | null = null;
  let bestSecScore = -1e9;
  const priZ = primarySupport ? assignments.get(primarySupport.id)!.targetZ : carrier.z;
  const oppSideSign = priZ >= carrier.z ? -1 : 1;
  for (const p of active) {
    if (usedIds.has(p.id) || p.position === 'CB') continue;
    const dist = Math.hypot(p.x - carrier.x, p.z - carrier.z);
    const roleBonus = isMidfielder(p.position) ? 3.8 : isFullback(p.position) ? 2.0 : 0.8;
    const oppositeBonus = (p.z - carrier.z) * oppSideSign > 0 ? 2.4 : 0;
    const keepBonus = p.id === prevSecondarySupportId ? 1.8 : 0;
    const score = roleBonus + oppositeBonus + keepBonus - Math.abs(dist - triDist * 1.25) * 0.5;
    if (score > bestSecScore) {
      bestSecScore = score;
      secondarySupport = p;
    }
  }
  if (secondarySupport) {
    usedIds.add(secondarySupport.id);
    const aw = computeAwareness(secondarySupport);
    const secX = clampSafe(clamp(carrier.x + attackDir * (triDist * (isCounterAttack ? 1.05 : 0.42)), -halfL + 5, halfL - 5));
    const secZ = clamp(carrier.z + oppSideSign * (triDist * 1.05), -halfW + 3.2, halfW - 3.2);
    const blendW = clamp(0.40 + aw * 0.22, 0.36, 0.62);
    assignments.set(secondarySupport.id, {
      playerId: secondarySupport.id,
      role: 'SECONDARY_SUPPORT',
      targetX: clamp(lerp(secondarySupport.baseTargetX, secX, blendW), -halfL + 5, halfL - 5),
      targetZ: clamp(lerp(secondarySupport.baseTargetZ, secZ, blendW), -halfW + 3.2, halfW - 3.2),
      callingForBall: spaceClearance(secondarySupport.x, secondarySupport.z) > 4.6 && (secondarySupport.x - carrier.x) * attackDir > 3.0,
      awareness: aw,
    });
  }

  // 4. Coordinated OVERLAP_RUN / UNDERLAP_RUN for ball-side Fullback + Winger pairing!
  let overlapRunner: TeamPlayerSnapshot | null = null;
  const ballSideFb = active.find(
    (p) => !usedIds.has(p.id) && isFullback(p.position) && Math.sign(p.homeNz || 1) === carrierFlank,
  );
  if (ballSideFb && (ballAdv > -halfL * 0.28 || ballSideFb.id === prevOverlapRunnerId)) {
    const flankWinger = active.find(
      (p) => isWideWinger(p.position) && Math.sign(p.homeNz || 1) === carrierFlank,
    );
    const wingerTuckedInside = flankWinger ? Math.abs(flankWinger.z) < halfW * 0.56 : true;
    const isOverlap = wingerTuckedInside || carrier.id === flankWinger?.id;
    usedIds.add(ballSideFb.id);
    overlapRunner = ballSideFb;
    const aw = computeAwareness(ballSideFb);
    const targetX = clampSafe(
      clamp(Math.max(carrier.x * attackDir + (isOverlap ? 12.0 : 8.8), ballSideFb.baseTargetX * attackDir) * attackDir, -halfL + 6, halfL - 5),
    );
    const targetZ = isOverlap
      ? carrierFlank * clamp(halfW * 0.82, halfW * 0.65, halfW - 2.4)
      : carrierFlank * clamp(halfW * 0.44, 5.5, halfW * 0.55);
    assignments.set(ballSideFb.id, {
      playerId: ballSideFb.id,
      role: isOverlap ? 'OVERLAP_RUN' : 'UNDERLAP_RUN',
      targetX,
      targetZ: lerp(ballSideFb.baseTargetZ, targetZ, 0.75),
      callingForBall: (targetX - carrier.x) * attackDir > 6 && spaceClearance(targetX, targetZ) > 3.8,
      awareness: aw,
    });
  }

  // 5. Assign THIRD_MAN_RUN (unassigned midfielder bursting into the lane ahead of PRIMARY_SUPPORT)
  let thirdManRunner: TeamPlayerSnapshot | null = null;
  if (primarySupport && ballAdv > -halfL * 0.34) {
    let bestThirdScore = -1e9;
    for (const p of active) {
      if (usedIds.has(p.id)) continue;
      const isThirdCandidate =
        p.position === 'CM' ||
        p.position === 'CAM' ||
        (isCounterAttack && p.position === 'CDM' && p.stamina >= 48) ||
        ((p.position === 'RW' || p.position === 'LW') && ballAdv > -halfL * 0.15 && p.stamina >= 45);
      if (!isThirdCandidate) continue;
      if (p.stamina < 28) continue;
      const score =
        p.pac * 0.4 +
        p.vis * 0.35 +
        (p.position === 'CAM' ? 10 : p.position === 'CM' ? 6 : p.position === 'CDM' ? 2 : 0);
      if (score > bestThirdScore) {
        bestThirdScore = score;
        thirdManRunner = p;
      }
    }
    if (thirdManRunner) {
      usedIds.add(thirdManRunner.id);
      const aw = computeAwareness(thirdManRunner);
      const priAssign = assignments.get(primarySupport.id)!;
      const thirdZ = clamp(lerp(priAssign.targetZ * 0.6, -carrierFlank * halfW * 0.24, 0.5), -halfW * 0.58, halfW * 0.58);
      const thirdX = clampSafe(clamp(Math.max((ballX + attackDir * 14) * attackDir, priAssign.targetX * attackDir + 6.5) * attackDir, -halfL + 6, halfL - 6.5));
      assignments.set(thirdManRunner.id, {
        playerId: thirdManRunner.id,
        role: 'THIRD_MAN_RUN',
        targetX: thirdX,
        targetZ: thirdZ,
        callingForBall: (thirdX - carrier.x) * attackDir > 5 && spaceClearance(thirdX, thirdZ) > 3.8,
        awareness: aw,
      });
    }
  }

  // 6. Remaining players: clear positional roles (WIDE_OPTION, FORWARD_RUN, SPACE_CREATOR, DEFENSIVE_COVER)
  let runnerLaneIdx = 0;
  for (const p of active) {
    if (usedIds.has(p.id)) continue;
    usedIds.add(p.id);
    const aw = computeAwareness(p);

    if (p.position === 'CB') {
      // Rest defense: stay securely behind the ball holding central spacing
      const restX = clamp(Math.min(p.baseTargetX * attackDir, ballAdv - 9.5) * attackDir, -halfL + 5.5, halfL * 0.28);
      const cbSide = Math.sign(p.homeNz || (p.z >= 0 ? 1 : -1));
      const restZ = clamp(lerp(p.baseTargetZ, cbSide * clamp(halfW * 0.24, 4.5, 8.2), 0.45), -halfW * 0.46, halfW * 0.46);
      assignments.set(p.id, {
        playerId: p.id,
        role: 'DEFENSIVE_COVER',
        targetX: restX,
        targetZ: restZ,
        callingForBall: false,
        awareness: aw,
      });
    } else if (isFullback(p.position)) {
      // Weak-side fullback balances rest defense unless possession progresses wide in attacking third
      const fbSide = Math.sign(p.homeNz || -carrierFlank);
      const pushWeakOverlap =
        !isCounterAttack &&
        ballAdv > halfL * 0.14 &&
        p.stamina > 46 &&
        tacticStyle !== 'COUNTER';
      if (pushWeakOverlap) {
        const weakX = clampSafe(clamp(ballX + attackDir * 4.5, -halfL + 6, halfL - 10));
        const weakZ = fbSide * clamp(halfW * 0.74, halfW * 0.58, halfW - 2.6);
        assignments.set(p.id, {
          playerId: p.id,
          role: 'OVERLAP_RUN',
          targetX: weakX,
          targetZ: weakZ,
          callingForBall: spaceClearance(weakX, weakZ) > 4.5,
          awareness: aw,
        });
      } else {
        const restX = clamp(Math.min(p.baseTargetX * attackDir, ballAdv - 5.5) * attackDir, -halfL + 6, halfL * 0.35);
        const restZ = clamp(fbSide * halfW * 0.56 + ballZ * 0.16, -halfW + 3.2, halfW - 3.2);
        const recovering = (p.x - restX) * attackDir > 6.5;
        assignments.set(p.id, {
          playerId: p.id,
          role: recovering ? 'DEFENSIVE_COVER_RUN' : 'DEFENSIVE_COVER',
          targetX: restX,
          targetZ: restZ,
          callingForBall: false,
          awareness: aw,
        });
      }
    } else if (isWideWinger(p.position)) {
      const wingSide = Math.sign(p.homeNz || (p.position === 'RW' ? 1 : -1));
      const weakSide = wingSide !== carrierFlank;
      if (ballWide && weakSide && ballAdv > halfL * 0.22) {
        // Weak-side winger attacks back post diagonally!
        const farPostX = clampSafe(attackDir * (halfL - 10.5));
        const farPostZ = wingSide * clamp(halfW * 0.22, 4.2, 7.6);
        assignments.set(p.id, {
          playerId: p.id,
          role: 'BACK_POST_RUN',
          targetX: farPostX,
          targetZ: farPostZ,
          callingForBall: true,
          awareness: aw,
        });
      } else if (!ballWide && ballAdv > 0 && spaceClearance(p.x + attackDir * 7, wingSide * halfW * 0.42) > 4.8) {
        // Open channel between CB and fullback — sprint diagonally into the gap!
        const channelX = clampSafe(clamp(Math.max(p.baseTargetX * attackDir, ballAdv + 11.5) * attackDir, -halfL + 6, halfL - 6.5));
        const channelZ = wingSide * clamp(halfW * 0.44, 6.2, halfW * 0.54);
        assignments.set(p.id, {
          playerId: p.id,
          role: 'CHANNEL_RUN',
          targetX: channelX,
          targetZ: channelZ,
          callingForBall: true,
          awareness: aw,
        });
      } else {
        // Hold touchline width so defenders are stretched horizontally!
        const wideZ = wingSide * clamp(halfW * (tacticStyle === 'TIKI_TAKA' ? 0.72 : 0.80), halfW * 0.62, halfW - 2.6);
        const wideX = clampSafe(clamp(Math.max(p.baseTargetX * attackDir, ballAdv + (isCounterAttack ? 14 : 8.5)) * attackDir, -halfL + 6, halfL - 6.5));
        assignments.set(p.id, {
          playerId: p.id,
          role: 'WIDE_OPTION',
          targetX: wideX,
          targetZ: wideZ,
          callingForBall: (wideX - carrier.x) * attackDir > 4.5 && spaceClearance(wideX, wideZ) > 4.0,
          awareness: aw,
        });
      }
    } else if (p.position === 'ST') {
      const centralCrowd = opponents.filter((o) => !o.isGK && Math.abs(o.z) < 7.5 && (o.x - ballX) * attackDir > 0).length;
      const tightlyMarked = spaceClearance(p.x, p.z) < 3.0;
      if (ballWide && ballAdv > halfL * 0.30) {
        // Distinct Near-Post vs Back-Post box runs depending on lane index
        const isNear = runnerLaneIdx % 2 === 0;
        const boxX = clampSafe(attackDir * (halfL - (isNear ? 8.2 : 11.4)));
        const boxZ = isNear ? carrierFlank * 2.2 : -carrierFlank * 3.8;
        assignments.set(p.id, {
          playerId: p.id,
          role: isNear ? 'NEAR_POST_RUN' : 'BACK_POST_RUN',
          targetX: boxX,
          targetZ: boxZ,
          callingForBall: true,
          awareness: aw,
        });
      } else if (tightlyMarked && ballAdv < halfL * 0.45 && (p.x - carrier.x) * attackDir > 11) {
        // Checking Run: drop toward feet between midfield & defensive line to receive and turn!
        const checkX = clamp(lerp(p.x, carrier.x + attackDir * 8.5, 0.52), -halfL + 6, halfL - 8);
        const checkZ = clamp(p.z - carrierFlank * 2.8, -halfW * 0.42, halfW * 0.42);
        assignments.set(p.id, {
          playerId: p.id,
          role: 'CHECKING_RUN',
          targetX: checkX,
          targetZ: checkZ,
          callingForBall: spaceClearance(checkX, checkZ) > 3.6,
          awareness: aw,
        });
      } else if (centralCrowd >= 2 && (runnerLaneIdx % 2 === 1 || thirdManRunner !== null)) {
        // SPACE_CREATOR decoy run pulling a CB diagonally into the half-space channel
        const channelSign = runnerLaneIdx % 2 === 1 ? -carrierFlank : carrierFlank;
        const decoyX = clampSafe(safeOffsideX - attackDir * 0.6);
        const decoyZ = channelSign * clamp(halfW * 0.40, 7.2, 12.6);
        assignments.set(p.id, {
          playerId: p.id,
          role: 'SPACE_CREATOR',
          targetX: decoyX,
          targetZ: decoyZ,
          callingForBall: false,
          awareness: aw,
        });
      } else {
        // Crisp shoulder run behind backline without collapsing back onto the carrier!
        const shoulderX = clampSafe(Math.max(p.baseTargetX * attackDir, ballAdv + (isCounterAttack ? 15 : 10.5)) * attackDir);
        const laneOffset = (runnerLaneIdx % 2 === 0 ? 1 : -1) * clamp(halfW * 0.14, 2.8, 5.2);
        const shoulderZ = clamp(p.homeNz * halfW * 0.35 + laneOffset, -halfW * 0.45, halfW * 0.45);
        assignments.set(p.id, {
          playerId: p.id,
          role: 'FORWARD_RUN',
          targetX: shoulderX,
          targetZ: shoulderZ,
          callingForBall: (shoulderX - carrier.x) * attackDir > 5 && spaceClearance(shoulderX, shoulderZ) > 3.5,
          awareness: aw,
        });
      }
      runnerLaneIdx++;
    } else {
      // Midfielder pocket / balanced lane (uses position profile forwardDrive!)
      const prof = POSITION_TACTICAL_PROFILES[p.position] ?? POSITION_TACTICAL_PROFILES.CM;
      const pocketX = clampSafe(clamp(lerp(p.baseTargetX, ballX + attackDir * (6 + prof.forwardDrive * 6), 0.25), -halfL + 6, halfL - 7));
      const pocketZ = clamp(p.baseTargetZ, -halfW + 3.5, halfW - 3.5);
      assignments.set(p.id, {
        playerId: p.id,
        role: 'SECONDARY_SUPPORT',
        targetX: pocketX,
        targetZ: pocketZ,
        callingForBall: spaceClearance(p.x, p.z) > 4.5 && (p.x - carrier.x) * attackDir > 2.5,
        awareness: aw,
      });
    }
  }

  // Realistic player-attribute imprecision: low-awareness or fatigued players drift slightly off ideal pockets
  for (const p of active) {
    const a = assignments.get(p.id);
    if (!a || a.role === 'CARRIER') continue;
    const errMag = clamp((0.88 - a.awareness) * 2.4, 0, 1.35);
    if (errMag > 0.08) {
      const signX = p.position === 'ST' || p.position === 'RW' || p.position === 'LW' ? 1 : -1;
      const signZ = p.homeNz >= 0 ? 1 : -1;
      a.targetX = clamp(a.targetX - attackDir * signX * errMag * 0.7, -halfL + 4.5, halfL - 4.5);
      a.targetZ = clamp(a.targetZ + signZ * errMag * 0.45, -halfW + 2.8, halfW - 2.8);
    }
  }

  // Final team-wide anti-crowding destination repulsion pass!
  enforceDestinationSpacing(assignments, active, halfL, halfW, baseMinSpacing);

  // Re-clamp forward attacking roles behind the offside line so repulsion NEVER pushes runners offside!
  const offsideGuardedRoles = new Set<AttackingSupportRole>([
    'FORWARD_RUN',
    'THIRD_MAN_RUN',
    'CHANNEL_RUN',
    'OVERLAP_RUN',
    'UNDERLAP_RUN',
    'SPACE_CREATOR',
    'NEAR_POST_RUN',
    'BACK_POST_RUN',
  ]);
  for (const a of assignments.values()) {
    if (offsideGuardedRoles.has(a.role)) {
      a.targetX = clampSafe(a.targetX);
    }
  }

  return {
    assignments,
    primarySupportId: primarySupport?.id ?? null,
    secondarySupportId: secondarySupport?.id ?? null,
    backwardOptionId: backwardOption?.id ?? null,
    overlapRunnerId: overlapRunner?.id ?? null,
    thirdManRunnerId: thirdManRunner?.id ?? null,
    minSpacingEnforced: baseMinSpacing,
  };
}

/**
 * Iterative destination de-confliction so no two teammates ever target the exact same spot!
 * Zero heap churn on hot loop paths beyond a tiny fixed-size array reference.
 */
function enforceDestinationSpacing(
  assignments: Map<string, AttackingSupportAssignment>,
  players: TeamPlayerSnapshot[],
  halfL: number,
  halfW: number,
  minSpacing: number,
): void {
  const n = players.length;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const a = assignments.get(players[i].id);
      if (!a) continue;
      for (let j = i + 1; j < n; j++) {
        const b = assignments.get(players[j].id);
        if (!b) continue;
        const dx = b.targetX - a.targetX;
        const dz = b.targetZ - a.targetZ;
        const dist = Math.hypot(dx, dz);
        if (dist >= minSpacing) continue;
        const push = (minSpacing - dist) * 0.52;
        const nx = dist > 0.05 ? dx / dist : players[j].homeNz >= players[i].homeNz ? 0 : 1;
        const nz = dist > 0.05 ? dz / dist : players[j].homeNz >= players[i].homeNz ? 1 : -1;
        if (a.role !== 'CARRIER') {
          a.targetX = clamp(a.targetX - nx * push, -halfL + 4.5, halfL - 4.5);
          a.targetZ = clamp(a.targetZ - nz * push, -halfW + 2.8, halfW - 2.8);
        }
        if (b.role !== 'CARRIER') {
          b.targetX = clamp(b.targetX + nx * push * (a.role === 'CARRIER' ? 2 : 1), -halfL + 4.5, halfL - 4.5);
          b.targetZ = clamp(b.targetZ + nz * push * (a.role === 'CARRIER' ? 2 : 1), -halfW + 2.8, halfW - 2.8);
        }
      }
    }
  }
}

/**
 * Intelligent 2D screen-space player label layout.
 * Always keeps active player + ball carrier visible, hides labels overlapping the ball,
 * and resolves/culls colliding nearby labels so text NEVER stacks!
 */
export function computeSmartLabelLayout(params: {
  candidates: RawLabelCandidate[];
  ballScreenX: number;
  ballScreenY: number;
  maxLabels?: number;
  minDeltaX?: number;
  minDeltaY?: number;
}): RawLabelCandidate[] {
  const {
    candidates,
    ballScreenX,
    ballScreenY,
    maxLabels = 4,
    minDeltaX = 0.095,
    minDeltaY = 0.044,
  } = params;

  const sorted = [...candidates].sort((a, b) => {
    const pA = (a.isActive ? 10 : 0) + (a.isCarrier ? 8 : 0);
    const pB = (b.isActive ? 10 : 0) + (b.isCarrier ? 8 : 0);
    if (pA !== pB) return pB - pA;
    return a.worldDist - b.worldDist;
  });

  const accepted: RawLabelCandidate[] = [];
  for (const c of sorted) {
    if (accepted.length >= maxLabels) break;
    let x = c.screenX;
    let y = c.screenY;

    // Never cover the ball unless this label IS the ball carrier/active controlled player
    if (!c.isActive && !c.isCarrier) {
      if (Math.abs(x - ballScreenX) < 0.068 && Math.abs(y - ballScreenY) < 0.048) {
        continue;
      }
    }

    // Check overlap against already-accepted higher-priority labels
    let collides = false;
    for (const prev of accepted) {
      if (Math.abs(x - prev.screenX) < minDeltaX && Math.abs(y - prev.screenY) < minDeltaY) {
        collides = true;
        break;
      }
    }

    if (collides) {
      if (c.isActive || c.isCarrier) {
        // Nudge secondary high-priority label slightly upward/sideways so both remain crystal clear!
        y = clamp(y - minDeltaY * 1.12, 0.07, 0.90);
        const stillCollides = accepted.some(
          (prev) => Math.abs(x - prev.screenX) < minDeltaX && Math.abs(y - prev.screenY) < minDeltaY,
        );
        if (stillCollides) {
          x = clamp(x + (x >= 0.5 ? -minDeltaX * 0.55 : minDeltaX * 0.55), 0.06, 0.94);
        }
      } else {
        // Cull lower-priority crowded label cleanly!
        continue;
      }
    }

    accepted.push({ ...c, screenX: x, screenY: y });
  }

  return accepted;
}

/** True if the straight ground passing lane from (ax, az) to (bx, bz) has no opposing outfielder blocking it. */
export function isPassingLaneOpen(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  opponents: ReadonlyArray<{ x: number; z: number; isGK: boolean }>,
  laneClearance = 2.0,
): boolean {
  const sx = bx - ax;
  const sz = bz - az;
  const lenSq = sx * sx + sz * sz;
  if (lenSq < 1e-4) return false;
  for (const o of opponents) {
    if (o.isGK) continue;
    const t = clamp(((o.x - ax) * sx + (o.z - az) * sz) / lenSq, 0.08, 0.96);
    const px = ax + sx * t;
    const pz = az + sz * t;
    if (Math.hypot(o.x - px, o.z - pz) < laneClearance) return false;
  }
  return true;
}

/** Measurable team spacing & anti-crowding metrics for automated tests & telemetry. */
export function evaluateTeamShapeMetrics(params: {
  teammates: Array<{ id: string; x: number; z: number; isGK: boolean; sentOff: boolean; hasBall: boolean; targetX?: number; targetZ?: number }>;
  opponents: Array<{ x: number; z: number; isGK: boolean }>;
  clusterThreshold?: number;
}): TeamShapeMetrics {
  const { teammates, opponents, clusterThreshold = 4.0 } = params;
  const active = teammates.filter((t) => !t.isGK && !t.sentOff);
  if (active.length === 0) {
    return {
      clusterCount: 0,
      avgTeammateSpacing: 0,
      widthSpread: 0,
      depthSpread: 0,
      passingOptionsCount: 0,
      duplicateDestinationCount: 0,
    };
  }

  let clusterCount = 0;
  let duplicateDestinationCount = 0;
  let pairCount = 0;
  let totalDist = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < active.length; i++) {
    const a = active[i];
    if (a.x < minX) minX = a.x;
    if (a.x > maxX) maxX = a.x;
    if (a.z < minZ) minZ = a.z;
    if (a.z > maxZ) maxZ = a.z;
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j];
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      totalDist += d;
      pairCount++;
      if (d < clusterThreshold) clusterCount++;
      if (
        a.targetX !== undefined &&
        a.targetZ !== undefined &&
        b.targetX !== undefined &&
        b.targetZ !== undefined
      ) {
        if (Math.hypot(a.targetX - b.targetX, a.targetZ - b.targetZ) < 4.0) {
          duplicateDestinationCount++;
        }
      }
    }
  }

  const carrier = active.find((t) => t.hasBall) ?? null;
  let passingOptionsCount = 0;
  if (carrier) {
    for (const mate of active) {
      if (mate.id === carrier.id) continue;
      const d = Math.hypot(mate.x - carrier.x, mate.z - carrier.z);
      if (d < 5.5 || d > 30) continue;
      let nearestOpp = 99;
      for (const o of opponents) {
        if (o.isGK) continue;
        nearestOpp = Math.min(nearestOpp, Math.hypot(o.x - mate.x, o.z - mate.z));
      }
      if (nearestOpp > 3.2 && isPassingLaneOpen(carrier.x, carrier.z, mate.x, mate.z, opponents, 1.9)) {
        passingOptionsCount++;
      }
    }
  }

  return {
    clusterCount,
    avgTeammateSpacing: pairCount > 0 ? totalDist / pairCount : 0,
    widthSpread: maxZ - minZ,
    depthSpread: maxX - minX,
    passingOptionsCount,
    duplicateDestinationCount,
  };
}
