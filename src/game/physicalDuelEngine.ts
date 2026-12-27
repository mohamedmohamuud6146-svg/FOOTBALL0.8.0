import type { PlayerProfile } from '../types/game';

// =========================================================================
// Contextual Defender Pressure & Attacker Resistance System
// =========================================================================

export type DefenderPressureLevel =
  | 'NONE'
  | 'LIGHT_PRESSURE'
  | 'CLOSE_TRACKING'
  | 'SHOULDER_PRESSURE'
  | 'AGGRESSIVE_CHALLENGE'
  | 'DOUBLE_TEAM'
  | 'EMERGENCY_CHALLENGE';

export interface DefenderPressureInput {
  attacker: PlayerProfile;
  attackerX: number;
  attackerZ: number;
  attackerVx: number;
  attackerVz: number;
  attackerYaw: number;
  attackerStamina: number;
  attackerShielding: boolean;
  isSoloAttacker?: boolean;
  nearbyDefenders: Array<{
    profile: PlayerProfile;
    x: number;
    z: number;
    vx: number;
    vz: number;
    isSliding: boolean;
  }>;
}

export interface DefenderPressureResult {
  level: DefenderPressureLevel;
  intensity: number;          // 0..1
  freedomMult: number;        // 0.60..1.0
  speedMult: number;          // 0.64..1.0
  dribbleErrorAdd: number;    // 0..0.18
  shotDispersionAdd: number;  // radians
  attackerResisted: boolean;  // true if PHY/balance/agility beat incoming pressure
  shieldRecommended: boolean;
  primaryDefenderDist: number;
  tackleReadyScore: number;   // 0..1 likelihood a defender can cleanly challenge
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Evaluates 6 contextual defender pressure levels + attacker physical resistance.
 * Strong, balanced, agile attackers can shrug off light shoulder pressure when using
 * support/angles, whereas charging solo into squared-up defenders gives strong CBs/CDMs
 * realistic containment and standing-tackle leverage.
 */
export function evaluateDefenderPressure(input: DefenderPressureInput): DefenderPressureResult {
  const close = input.nearbyDefenders
    .map((d) => ({
      ...d,
      dist: Math.hypot(d.x - input.attackerX, d.z - input.attackerZ),
    }))
    .filter((d) => d.dist < 5.6)
    .sort((a, b) => a.dist - b.dist);

  if (close.length === 0) {
    return {
      level: 'NONE',
      intensity: 0,
      freedomMult: 1,
      speedMult: 1,
      dribbleErrorAdd: 0,
      shotDispersionAdd: 0,
      attackerResisted: false,
      shieldRecommended: false,
      primaryDefenderDist: 99,
      tackleReadyScore: 0,
    };
  }

  const primary = close[0];
  const dist = primary.dist;
  const second = close[1];
  const isDoubleTeam = Boolean(second && second.dist < 3.6 && dist < 3.2);
  const isEmergency = close.some((d) => d.isSliding && d.dist < 2.8);

  // Relative approach angle (frontal/side pressure vs chasing behind)
  const toAttX = (input.attackerX - primary.x) / (dist || 1);
  const toAttZ = (input.attackerZ - primary.z) / (dist || 1);
  const closingSpd = Math.max(
    0,
    (primary.vx - input.attackerVx) * toAttX + (primary.vz - input.attackerVz) * toAttZ,
  );
  const faceX = Math.sin(input.attackerYaw);
  const faceZ = Math.cos(input.attackerYaw);
  const angleDot = -toAttX * faceX - toAttZ * faceZ; // +1 = defender directly in front

  const attSta = clamp(input.attackerStamina / 100, 0.35, 1);
  const attResistPower =
    (input.attacker.attrs.phy * 0.34 +
      input.attacker.attrs.dri * 0.30 +
      input.attacker.attrs.acc * 0.16 +
      input.attacker.attrs.pos * 0.20) *
    (input.attackerShielding ? 1.18 : 1.0) *
    (0.8 + attSta * 0.2);

  const soloChargeBonus = input.isSoloAttacker && angleDot > 0.15 ? 1.22 : input.isSoloAttacker ? 1.10 : 1.0;
  const frontalBonus = angleDot > 0.25 ? 1.22 : angleDot > -0.05 ? 1.08 : 0.96;
  const defForcePower =
    (primary.profile.attrs.phy * 0.36 +
      primary.profile.attrs.def * 0.44 +
      primary.profile.attrs.pos * 0.20) *
    (isDoubleTeam ? 1.32 : 1.0) *
    frontalBonus *
    soloChargeBonus *
    (1 + clamp(closingSpd / 15, 0, 0.24));

  const resistRatio = attResistPower / Math.max(1, defForcePower);
  // Solo attackers charging straight into a defender rarely resist front-on tackles cleanly
  const resistThreshold = input.isSoloAttacker && angleDot > 0.2 ? 1.18 : 1.08;
  const attackerResisted = !isEmergency && !isDoubleTeam && resistRatio >= resistThreshold;

  let level: DefenderPressureLevel = 'LIGHT_PRESSURE';
  if (isEmergency) level = 'EMERGENCY_CHALLENGE';
  else if (isDoubleTeam) level = 'DOUBLE_TEAM';
  else if (dist < 1.75 && (closingSpd > 2.4 || (input.isSoloAttacker && angleDot > 0.25))) level = 'AGGRESSIVE_CHALLENGE';
  else if (dist < 2.25 && Math.abs(angleDot) < 0.85) level = 'SHOULDER_PRESSURE';
  else if (dist < 3.25) level = 'CLOSE_TRACKING';
  else level = 'LIGHT_PRESSURE';

  const distIntensity = clamp((5.8 - dist) / 4.1, 0, 1);
  const rawIntensity =
    distIntensity *
    (level === 'DOUBLE_TEAM'
      ? 1.28
      : level === 'EMERGENCY_CHALLENGE'
      ? 1.18
      : level === 'AGGRESSIVE_CHALLENGE'
      ? 1.12
      : level === 'SHOULDER_PRESSURE'
      ? 0.98
      : level === 'CLOSE_TRACKING'
      ? 0.75
      : 0.44) *
    (input.isSoloAttacker ? 1.14 : 1.0);
  const effectiveIntensity = clamp(rawIntensity * (attackerResisted ? 0.58 : 1.0), 0, 1);
  const tackleReadyScore = clamp(
    (1 - clamp((dist - 1.1) / 2.2, 0, 1)) *
      (angleDot > 0.15 ? 1.15 : 0.78) *
      clamp(primary.profile.attrs.def / 82, 0.72, 1.22) *
      (input.isSoloAttacker ? 1.18 : 0.94),
    0,
    1,
  );

  return {
    level,
    intensity: effectiveIntensity,
    freedomMult: clamp(1 - effectiveIntensity * 0.38, 0.58, 1.0),
    speedMult: clamp(1 - effectiveIntensity * (attackerResisted ? 0.10 : input.isSoloAttacker ? 0.30 : 0.24), 0.64, 1.0),
    dribbleErrorAdd: effectiveIntensity * (attackerResisted ? 0.05 : 0.16),
    shotDispersionAdd: effectiveIntensity * (angleDot > 0.2 ? 0.075 : 0.042),
    attackerResisted,
    shieldRecommended: level === 'SHOULDER_PRESSURE' || level === 'DOUBLE_TEAM' || level === 'AGGRESSIVE_CHALLENGE',
    primaryDefenderDist: dist,
    tackleReadyScore,
  };
}

// =========================================================================
// Contextual Foul Detection & Referee Decision Engine (Law 12)
// =========================================================================

export type RefereeDecision =
  | 'CLEAN_TACKLE'
  | 'PLAY_ON_ADVANTAGE'
  | 'FREE_KICK_WARNING'
  | 'YELLOW_CARD'
  | 'SECOND_YELLOW_RED'
  | 'STRAIGHT_RED'
  | 'PENALTY_WARNING'
  | 'PENALTY_YELLOW'
  | 'PENALTY_RED';

export type FoulReason =
  | 'NONE'
  | 'LATE_TACKLE'
  | 'SLIDE_FROM_BEHIND'
  | 'RECKLESS_CHALLENGE'
  | 'TRIPPING'
  | 'SHOULDER_CHARGE_FOUL'
  | 'PUSHING_HOLDING'
  | 'HANDBALL'
  | 'DOGSO_LAST_MAN'
  | 'STOPPING_PROMISING_ATTACK';

export interface TackleFoulInput {
  distToBall: number;
  ballPlayedFirst: boolean;
  isSlide: boolean;
  isShoulderCharge: boolean;
  contactSpeed: number;        // m/s closing speed
  tacklerFromBehind: boolean;  // true if attacking victim's back
  inPenaltyBox: boolean;
  isLastDefender: boolean;     // DOGSO check
  stopsPromisingAttack: boolean;
  tacklerExistingYellows: number;
  victimRetainsPossession: boolean;
  hasSlideSkill: boolean;
  tacklerDefAttr: number;      // 0..100
  isHandball?: boolean;
}

export interface TackleFoulResult {
  isFoul: boolean;
  decision: RefereeDecision;
  reason: FoulReason;
  severity: number; // 0 (clean) .. 1 (red card)
  yellowCard: boolean;
  redCard: boolean;
  advantagePlayed: boolean;
}

/**
 * Evaluates a physical challenge or handball strictly from real collision geometry
 * and FIFA Law 12 criteria (no coin-flip fouls!).
 */
export function evaluateTackleAndFoul(input: TackleFoulInput): TackleFoulResult {
  if (input.isHandball) {
    if (input.victimRetainsPossession) {
      return {
        isFoul: true,
        decision: 'PLAY_ON_ADVANTAGE',
        reason: 'HANDBALL',
        severity: 0.45,
        yellowCard: false,
        redCard: false,
        advantagePlayed: true,
      };
    }
    const pen = input.inPenaltyBox;
    const isDogsoHand = input.isLastDefender;
    return {
      isFoul: true,
      decision: pen
        ? isDogsoHand
          ? 'PENALTY_RED'
          : 'PENALTY_YELLOW'
        : isDogsoHand
        ? 'STRAIGHT_RED'
        : 'YELLOW_CARD',
      reason: 'HANDBALL',
      severity: isDogsoHand ? 0.96 : 0.62,
      yellowCard: !isDogsoHand,
      redCard: isDogsoHand,
      advantagePlayed: false,
    };
  }

  const skillGrace = (input.hasSlideSkill ? 0.24 : 0) + (input.tacklerDefAttr - 65) * 0.004;
  const ballThreshold = (input.isSlide ? 1.38 : 1.08) + skillGrace;

  // Clean ball-first tackle with controlled speed is legal
  if (input.ballPlayedFirst && input.distToBall <= ballThreshold && !input.tacklerFromBehind && input.contactSpeed < 10.5) {
    return {
      isFoul: false,
      decision: 'CLEAN_TACKLE',
      reason: 'NONE',
      severity: 0,
      yellowCard: false,
      redCard: false,
      advantagePlayed: false,
    };
  }

  // Compute foul severity from actual contact facts (standing trips != automatic straight red)
  const missFactor = clamp((input.distToBall - ballThreshold) / 1.85, 0, input.isSlide ? 0.46 : 0.36);
  const speedFactor = clamp((input.contactSpeed - 4.5) / 22.0, 0, input.isSlide ? 0.24 : 0.18);
  const behindFactor = input.tacklerFromBehind ? 0.30 : 0;
  const slideFactor = input.isSlide ? 0.18 : 0;
  const shoulderPenalty = input.isShoulderCharge && input.tacklerFromBehind ? 0.14 : 0;
  const severity = clamp(
    missFactor + speedFactor + behindFactor + slideFactor + shoulderPenalty - (input.ballPlayedFirst ? 0.32 : 0),
    0,
    1,
  );

  // Legal shoulder-to-shoulder or light grazing contact does NOT trigger a whistle
  if (severity < 0.42) {
    return {
      isFoul: false,
      decision: 'CLEAN_TACKLE',
      reason: 'NONE',
      severity,
      yellowCard: false,
      redCard: false,
      advantagePlayed: false,
    };
  }

  let reason: FoulReason = 'LATE_TACKLE';
  if (input.isLastDefender && severity >= 0.48) reason = 'DOGSO_LAST_MAN';
  else if (input.isSlide && input.tacklerFromBehind) reason = 'SLIDE_FROM_BEHIND';
  else if (severity >= 0.80) reason = 'RECKLESS_CHALLENGE';
  else if (input.isShoulderCharge) reason = 'SHOULDER_CHARGE_FOUL';
  else if (input.stopsPromisingAttack) reason = 'STOPPING_PROMISING_ATTACK';
  else reason = input.isSlide ? 'TRIPPING' : 'PUSHING_HOLDING';

  // Advantage rule: let promising attack continue when victim retains possession safely
  if (input.victimRetainsPossession && severity < 0.80 && !input.inPenaltyBox) {
    return {
      isFoul: true,
      decision: 'PLAY_ON_ADVANTAGE',
      reason,
      severity,
      yellowCard: false,
      redCard: false,
      advantagePlayed: true,
    };
  }

  const straightRed =
    (input.isLastDefender && !input.inPenaltyBox && !input.ballPlayedFirst && severity >= 0.62) ||
    (input.isSlide && input.tacklerFromBehind && severity >= 0.84) ||
    severity >= 0.92;

  const yellowCard =
    !straightRed &&
    (severity >= 0.64 ||
      (input.stopsPromisingAttack && severity >= 0.48) ||
      (input.isSlide && input.tacklerFromBehind && severity >= 0.50));

  const isSecondYellow = yellowCard && input.tacklerExistingYellows >= 1;
  const redCard = straightRed || isSecondYellow;

  let decision: RefereeDecision;
  if (input.inPenaltyBox) {
    decision = straightRed ? 'PENALTY_RED' : yellowCard ? 'PENALTY_YELLOW' : 'PENALTY_WARNING';
  } else {
    decision = straightRed
      ? 'STRAIGHT_RED'
      : isSecondYellow
      ? 'SECOND_YELLOW_RED'
      : yellowCard
      ? 'YELLOW_CARD'
      : 'FREE_KICK_WARNING';
  }

  return {
    isFoul: true,
    decision,
    reason,
    severity,
    yellowCard,
    redCard,
    advantagePlayed: false,
  };
}
