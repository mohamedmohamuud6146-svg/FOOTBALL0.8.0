import type { CoachProfile } from '../data/coaches';
import {
  FORMATIONS_11,
  type FormationSlot,
  type GameSettings,
  type IndividualInstructionId,
  type PitchSpec,
  type Position,
  type TacticMentality,
  type TacticStyle,
} from '../types/game';

export type TacticalBuildUp = 'POSSESSION' | 'BALANCED' | 'LONG_DIRECT';
export type TacticalPressingMode = 'DROP_BACK' | 'BALANCED' | 'PRESS_HEAVY_TOUCH' | 'CONSTANT_PRESS';
export type TacticalChanceCreation = 'PATIENT' | 'DIRECT_PASSES' | 'FORWARD_RUNS';

export interface CustomTacticalInstructions {
  defensiveLineHeight: number; // 15 (very deep) .. 90 (high offside trap)
  teamWidth: number; // 25 (compact) .. 90 (wide wing stretch)
  compactness?: number; // 20 (loose) .. 90 (tight block)
  aggression?: number; // 20 (contain) .. 90 (relentless press)
  pressingMode: TacticalPressingMode;
  buildUp: TacticalBuildUp;
  chanceCreation: TacticalChanceCreation;
  fullbackJoinAttack: boolean;
  cdmDropBetweenCBs: boolean;
  autoOffsideTrap: boolean;
}

export const TACTIC_STYLE_DEFAULTS: Record<TacticStyle, CustomTacticalInstructions> = {
  BALANCED: {
    // Modern possession-first identity: circulate short triangles to drag opponents out & counter-press immediately on turnovers
    defensiveLineHeight: 62,
    teamWidth: 52,
    compactness: 68,
    aggression: 70,
    pressingMode: 'PRESS_HEAVY_TOUCH',
    buildUp: 'POSSESSION',
    chanceCreation: 'PATIENT',
    fullbackJoinAttack: true,
    cdmDropBetweenCBs: true,
    autoOffsideTrap: true,
  },
  HIGH_PRESS: {
    defensiveLineHeight: 84,
    teamWidth: 62,
    compactness: 74,
    aggression: 90,
    pressingMode: 'CONSTANT_PRESS',
    buildUp: 'POSSESSION',
    chanceCreation: 'FORWARD_RUNS',
    fullbackJoinAttack: true,
    cdmDropBetweenCBs: false,
    autoOffsideTrap: true,
  },
  COUNTER: {
    // High-press counter-attacking football: win the ball high immediately & burst vertically behind the line
    defensiveLineHeight: 66,
    teamWidth: 58,
    compactness: 78,
    aggression: 88,
    pressingMode: 'CONSTANT_PRESS',
    buildUp: 'LONG_DIRECT',
    chanceCreation: 'FORWARD_RUNS',
    fullbackJoinAttack: true,
    cdmDropBetweenCBs: true,
    autoOffsideTrap: true,
  },
  TIKI_TAKA: {
    // Patient possession circulation: lures the opponent out of shape, then slices open vacated pockets & counter-presses instantly
    defensiveLineHeight: 74,
    teamWidth: 44,
    compactness: 78,
    aggression: 76,
    pressingMode: 'CONSTANT_PRESS',
    buildUp: 'POSSESSION',
    chanceCreation: 'PATIENT',
    fullbackJoinAttack: true,
    cdmDropBetweenCBs: true,
    autoOffsideTrap: true,
  },
  WING_PLAY: {
    defensiveLineHeight: 62,
    teamWidth: 92,
    compactness: 50,
    aggression: 62,
    pressingMode: 'BALANCED',
    buildUp: 'BALANCED',
    chanceCreation: 'FORWARD_RUNS',
    fullbackJoinAttack: true,
    cdmDropBetweenCBs: false,
    autoOffsideTrap: false,
  },
  LONG_BALL: {
    defensiveLineHeight: 42,
    teamWidth: 68,
    compactness: 64,
    aggression: 54,
    pressingMode: 'DROP_BACK',
    buildUp: 'LONG_DIRECT',
    chanceCreation: 'FORWARD_RUNS',
    fullbackJoinAttack: false,
    cdmDropBetweenCBs: true,
    autoOffsideTrap: false,
  },
  LOW_BLOCK: {
    defensiveLineHeight: 20,
    teamWidth: 34,
    compactness: 92,
    aggression: 44,
    pressingMode: 'DROP_BACK',
    buildUp: 'LONG_DIRECT',
    chanceCreation: 'DIRECT_PASSES',
    fullbackJoinAttack: false,
    cdmDropBetweenCBs: true,
    autoOffsideTrap: false,
  },
};

export interface EffectiveTeamTactics extends CustomTacticalInstructions {
  style: TacticStyle;
  mentality: TacticMentality;
  lineShiftMeters: number;
  widthScale: number;
  pressRadiusMeters: number;
  triangleSupportRadius: number;
  passTempoBoost: number;
  /** Real playstyle differentiation multipliers */
  oneTouchSpeedMult: number;
  counterSprintMult: number;
  wingStretchBonus: number;
  midfieldPocketBias: number;
  pressRecoveryMult: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Merge base formation preset with manager's custom drag-and-drop pitch overrides. */
export function getEffectiveFormationSlots(settings: Pick<GameSettings, 'formation11' | 'customFormationPositions'>): FormationSlot[] {
  const base = FORMATIONS_11[settings.formation11] ?? FORMATIONS_11['4-3-3'];
  const overrides = settings.customFormationPositions?.[settings.formation11];
  if (!overrides || overrides.length === 0) return base;
  return base.map((slot, idx) => {
    const ov = overrides[idx];
    if (!ov) return slot;
    if (idx === 0 && slot.role === 'GK') return slot; // GK stays anchored inside goal area
    return {
      role: ov.role ?? slot.role,
      nx: clamp(ov.nx, -0.84, -0.02),
      nz: clamp(ov.nz, -0.86, 0.86),
    };
  });
}

/** Infer the most natural tactical Position when a manager drops a player at (nx, nz). */
export function inferPositionFromPitchCoords(nx: number, nz: number, isGkSlot = false): Position {
  if (isGkSlot) return 'GK';
  const absZ = Math.abs(nz);
  if (nx <= -0.60) {
    if (absZ > 0.48) return nz < 0 ? 'LB' : 'RB';
    return 'CB';
  }
  if (nx <= -0.45) {
    if (absZ > 0.56) return nz < 0 ? 'LB' : 'RB';
    return 'CDM';
  }
  if (nx <= -0.31) {
    if (absZ > 0.54) return nz < 0 ? 'LW' : 'RW';
    return 'CM';
  }
  if (nx <= -0.19) {
    if (absZ > 0.48) return nz < 0 ? 'LW' : 'RW';
    return 'CAM';
  }
  if (absZ > 0.46) return nz < 0 ? 'LW' : 'RW';
  return 'ST';
}

export function resolveEffectiveTeamTactics(
  settings: GameSettings,
  mentality: TacticMentality,
  coach: CoachProfile,
  override?: Partial<CustomTacticalInstructions>,
): EffectiveTeamTactics {
  const style: TacticStyle = settings.tacticStyle ?? 'BALANCED';
  const base = TACTIC_STYLE_DEFAULTS[style] ?? TACTIC_STYLE_DEFAULTS.BALANCED;
  const merged: CustomTacticalInstructions = {
    ...base,
    ...override,
  };

  if (settings.tacticRunsBehind && merged.chanceCreation === 'PATIENT') {
    merged.chanceCreation = 'FORWARD_RUNS';
  }
  if (settings.tacticQuickCounter && merged.buildUp === 'BALANCED') {
    merged.buildUp = 'LONG_DIRECT';
  }
  if (settings.tacticLongShotDefense && merged.pressingMode === 'DROP_BACK') {
    merged.pressingMode = 'PRESS_HEAVY_TOUCH';
  }

  const mentalityLineDelta = mentality === 'ATTACKING' ? 7.5 : mentality === 'DEFENSIVE' ? -6.5 : 0;
  const lineShiftMeters = ((merged.defensiveLineHeight - 50) / 50) * 9.5 + coach.defensiveLineShift * 0.55 + mentalityLineDelta;
  const widthScale = clamp(0.72 + (merged.teamWidth / 100) * 0.52, 0.72, 1.24);
  const aggBonus = (((merged.aggression ?? 50) - 50) / 50) * 3.8;

  const pressRadiusMeters = clamp(
    (merged.pressingMode === 'CONSTANT_PRESS'
      ? 26
      : merged.pressingMode === 'PRESS_HEAVY_TOUCH'
      ? 20
      : merged.pressingMode === 'BALANCED'
      ? 15
      : 10) + aggBonus,
    8,
    30,
  );

  const triangleSupportRadius =
    merged.buildUp === 'POSSESSION' ? 8.8 : merged.buildUp === 'LONG_DIRECT' ? 15.5 : 11.4;

  const passTempoBoost =
    merged.buildUp === 'POSSESSION' ? 1.08 : merged.buildUp === 'LONG_DIRECT' ? 1.14 : 1.0;

  const oneTouchSpeedMult =
    style === 'TIKI_TAKA'
      ? 1.12
      : style === 'HIGH_PRESS'
      ? 1.06
      : style === 'WING_PLAY'
      ? 1.04
      : style === 'COUNTER'
      ? 1.05
      : 1.0;
  const counterSprintMult =
    style === 'COUNTER'
      ? 1.16
      : style === 'LONG_BALL'
      ? 1.12
      : style === 'LOW_BLOCK'
      ? 1.10
      : style === 'HIGH_PRESS'
      ? 1.08
      : style === 'WING_PLAY'
      ? 1.07
      : style === 'TIKI_TAKA'
      ? 1.01
      : 1.0;
  const wingStretchBonus =
    style === 'WING_PLAY'
      ? 1.38
      : style === 'HIGH_PRESS'
      ? 1.12
      : style === 'COUNTER'
      ? 1.11
      : style === 'LONG_BALL'
      ? 1.08
      : style === 'TIKI_TAKA'
      ? 0.88
      : style === 'LOW_BLOCK'
      ? 0.78
      : 1.02;
  const midfieldPocketBias =
    style === 'TIKI_TAKA'
      ? 1.42
      : style === 'WING_PLAY'
      ? 1.12
      : style === 'HIGH_PRESS'
      ? 1.10
      : style === 'LONG_BALL'
      ? 0.80
      : style === 'LOW_BLOCK'
      ? 0.72
      : style === 'COUNTER'
      ? 0.88
      : 1.04;
  const pressRecoveryMult =
    style === 'HIGH_PRESS'
      ? 1.18
      : style === 'COUNTER'
      ? 1.15
      : style === 'LOW_BLOCK'
      ? 1.12
      : style === 'TIKI_TAKA'
      ? 1.07
      : 1.0;

  return {
    ...merged,
    style,
    mentality,
    lineShiftMeters,
    widthScale,
    pressRadiusMeters,
    triangleSupportRadius,
    passTempoBoost,
    oneTouchSpeedMult,
    counterSprintMult,
    wingStretchBonus,
    midfieldPocketBias,
    pressRecoveryMult,
  };
}

/**
 * Compute dynamic phase-shifted tactical coordinates (Attack Build-Up vs Defending Compact Block).
 * Respects custom drag-and-drop anchors, team instructions, compactness, and individual player instructions.
 */
export function computeTacticalAnchorTarget(params: {
  role: Position;
  homeNx: number;
  homeNz: number;
  attackDir: 1 | -1;
  hasTeamPossession: boolean;
  ballX: number;
  ballZ: number;
  spec: PitchSpec;
  tactics: EffectiveTeamTactics;
  individualInstruction?: IndividualInstructionId;
  counterTransitionActive?: boolean;
}): { targetX: number; targetZ: number } {
  const {
    role,
    homeNx,
    homeNz,
    attackDir,
    hasTeamPossession,
    ballX,
    ballZ,
    spec,
    tactics,
    individualInstruction,
    counterTransitionActive = false,
  } = params;

  // Scale shifts strictly proportional to actual pitch length (halfL) & width (halfW) so every stadium matches!
  const ballAdvRatio = clamp((ballX * attackDir) / Math.max(1, spec.halfL), -1, 1);
  const attackLinePush =
    hasTeamPossession && ballAdvRatio > 0 ? ballAdvRatio * spec.halfL * (role === 'CB' ? 0.14 : role === 'GK' ? 0 : 0.22) : 0;
  const ballShiftX = clamp(ballX * (hasTeamPossession ? 0.42 : 0.46), -spec.halfL * 0.42, spec.halfL * 0.42);
  const ballShiftZ = clamp(ballZ * (hasTeamPossession ? 0.22 : 0.34), -spec.halfW * 0.34, spec.halfW * 0.34);
  const compactScale = hasTeamPossession ? tactics.widthScale : clamp(0.98 - ((tactics.compactness ?? 55) / 100) * 0.28, 0.68, 0.96);

  let ax = homeNx * attackDir * spec.halfL + ballShiftX + attackDir * (tactics.lineShiftMeters + attackLinePush);
  let az = homeNz * spec.halfW * compactScale + ballShiftZ;

  const inst = individualInstruction && individualInstruction !== 'DEFAULT' ? individualInstruction : undefined;

  if (hasTeamPossession) {
    // 1. Overlapping Fullbacks when wing is clear & tactic permits (unless DEFENSIVE_FB overrides)
    if ((role === 'LB' || role === 'RB') && inst !== 'DEFENSIVE_FB' && (tactics.fullbackJoinAttack || inst === 'ATTACKING_FB')) {
      const sameFlank = Math.sign(homeNz) === Math.sign(ballZ) || Math.abs(ballZ) < 10;
      const forwardPush =
        inst === 'ATTACKING_FB'
          ? 18
          : tactics.buildUp === 'POSSESSION' || tactics.chanceCreation === 'FORWARD_RUNS'
          ? 15
          : 10;
      if (sameFlank || inst === 'ATTACKING_FB') {
        ax += attackDir * forwardPush;
        az += Math.sign(homeNz || 1) * 3.8;
      }
    }

    // 2. La Salida Lavolpiana: CDM drops between Center Backs when building from own half
    const ballInOwnHalf = ballX * attackDir < 0;
    if ((role === 'CDM' && tactics.cdmDropBetweenCBs && ballInOwnHalf) || (inst === 'DEEP_PLAYMAKER' && ballInOwnHalf)) {
      ax -= attackDir * 7.5;
      az *= 0.45;
    }

    // 3. Dynamic Wingers: stretch wide in buildup, cut diagonally inside in final third, and crash far post when ball is on opposite wing!
    if (role === 'LW' || role === 'RW') {
      const myFlankSign = Math.sign(homeNz || (role === 'RW' ? 1 : -1));
      const ballAdv = ballX * attackDir;
      const ballOnOppositeWing = Math.abs(ballZ) > 9 && Math.sign(ballZ) !== myFlankSign;
      if (ballAdv > 16 && ballOnOppositeWing) {
        // Back-post far-side winger sprint ready for whipped crosses!
        ax += attackDir * 7.8;
        az = myFlankSign * Math.min(Math.abs(az), 7.2);
      } else if (ballAdv > 10 && (tactics.teamWidth < 54 || inst === 'ROAMING_FLANK' || tactics.style === 'TIKI_TAKA')) {
        // Inverted cut-in diagonal into the half-space to shoot or slip through-balls
        az *= inst === 'ROAMING_FLANK' ? 0.52 : 0.64;
        ax += attackDir * 6.0;
      } else {
        // Hug the touchline aggressively to stretch the backline 1v1
        az += myFlankSign * (tactics.teamWidth > 68 ? 4.4 : 2.8) * tactics.wingStretchBonus;
        ax += attackDir * (ballAdv > -5 ? 4.2 : 1.6);
      }
    }

    // 3b. Intelligent Midfield Triangles & Half-Space Pockets (CDM / CM / CAM)
    if (role === 'CAM' || role === 'CM') {
      const pocketBias = tactics.midfieldPocketBias;
      const mySide = Math.sign(homeNz || (role === 'CAM' ? -1 : 1));
      if (role === 'CAM') {
        // Float cleanly between opponent midfield and defense lines away from ball congestion
        ax += attackDir * (3.2 * pocketBias);
        const targetPocketZ = -Math.sign(ballZ || 1) * 5.2;
        const pocketW = 0.28 * clamp(pocketBias, 0.7, 1.3);
        az = az + (targetPocketZ - az) * pocketW;
      } else {
        // CM opens diagonal half-space lane giving crisp forward passing angles
        const nearBallZ = Math.abs(ballZ - az) < 6;
        if (nearBallZ) {
          az += mySide * (4.4 * pocketBias);
        }
        ax += attackDir * (ballX * attackDir > 0 ? 3.8 : 1.4);
      }
    }

    // 4. Striker / CAM forward penetration on FORWARD_RUNS + distinct LONG_BALL / WING_PLAY / LOW_BLOCK movement signatures!
    if ((role === 'ST' || role === 'CAM') && tactics.chanceCreation === 'FORWARD_RUNS' && inst !== 'FALSE_NINE') {
      ax += attackDir * (tactics.style === 'LONG_BALL' ? 11.5 : 7.0);
    }
    // Bait opponents out whenever buildUp is POSSESSION (including modern BALANCED and TIKI_TAKA)
    if (tactics.buildUp === 'POSSESSION') {
      const baitScale = tactics.style === 'TIKI_TAKA' ? 1.0 : 0.72;
      if ((role === 'CB' || role === 'CDM') && ballX * attackDir < 10) {
        // Hold deeper staggered angles to draw the opponent's front press out of mid-block
        ax -= attackDir * (2.8 * baitScale);
        if (role === 'CB') {
          az += Math.sign(homeNz || 1) * (1.8 * baitScale);
        }
      } else if (role === 'ST' && ballX * attackDir < 8) {
        // False-nine drop pulls a center back forward to expose central pockets behind them
        ax -= attackDir * (5.6 * baitScale);
        az = az * 0.68 + ballShiftZ * 0.28;
      } else if (role === 'CM' || role === 'CAM') {
        // Stagger off the ball carrier laterally to form clean baiting triangles
        const sameLane = Math.abs(az - ballZ) < 4.5;
        if (sameLane) {
          az += Math.sign(homeNz || (role === 'CAM' ? -1 : 1)) * (3.2 * baitScale);
        }
      }
    } else if (tactics.style === 'COUNTER') {
      // Ready-to-explode transition lanes: wide players & ST stay poised high to attack space immediately
      if (role === 'ST') {
        ax += attackDir * 10.5;
      } else if (role === 'LW' || role === 'RW') {
        ax += attackDir * 9.0;
        az += Math.sign(homeNz || (role === 'RW' ? 1 : -1)) * 2.6;
      }
    } else if (tactics.style === 'WING_PLAY') {
      // Wide touchline overload: wingers & fullbacks pin flank, CMs surge into the box for whipped crosses
      if (role === 'LB' || role === 'RB') {
        ax += attackDir * 8.2;
        az += Math.sign(homeNz || 1) * 5.0;
      } else if (role === 'LW' || role === 'RW') {
        az += Math.sign(homeNz || (role === 'RW' ? 1 : -1)) * 5.8;
      } else if (role === 'CM' || role === 'CAM') {
        if (ballX * attackDir > 8) {
          ax += attackDir * 9.2;
          az *= 0.58;
        }
      }
    } else if (tactics.style === 'LONG_BALL') {
      // Target-man central spine + blistering diagonal channel runs beyond backline
      if (role === 'ST') {
        ax += attackDir * 10.5;
        az *= 0.52;
      } else if (role === 'LW' || role === 'RW') {
        ax += attackDir * 9.0;
        az *= 0.74;
      } else if (role === 'CAM' || role === 'CM') {
        // Arrive fast for second-ball flick-ons
        ax += attackDir * 5.2;
      }
    } else if (tactics.style === 'LOW_BLOCK') {
      // Stay disciplined on transition except ST + opposite winger poised as lethal outlet
      if (role === 'ST') {
        ax += attackDir * 7.8;
        az *= 0.65;
      } else if (role !== 'LW' && role !== 'RW') {
        ax -= attackDir * 5.0;
      }
    }

    // 5. Explicit Individual Instructions (real in-match spatial shifts)
    if (inst === 'DEFENSIVE_FB') {
      ax -= attackDir * 8.5;
      az *= 0.78;
    } else if (inst === 'ANCHOR_MAN') {
      ax = Math.min(ax * attackDir, ballX * attackDir - 7.5) * attackDir;
      az *= 0.62;
    } else if (inst === 'BOX_TO_BOX') {
      ax += attackDir * 6.5;
    } else if (inst === 'HOLE_PLAYER') {
      ax += attackDir * 10.5;
    } else if (inst === 'FALSE_NINE') {
      ax -= attackDir * 11.0;
      az = az * 0.65 + ballShiftZ * 0.35;
    } else if (inst === 'TARGET_MAN') {
      ax += attackDir * 6.5;
      az *= 0.35;
    } else if (inst === 'POACHER') {
      ax += attackDir * 10.0;
      az *= 0.55;
    } else if (inst === 'CREATIVE_PLAYMAKER') {
      ax = ax * 0.6 + (ballX + attackDir * 6) * 0.4;
      az = az * 0.55 + ballZ * 0.45;
    }
  } else {
    // Out of Possession: Compact defensive block (squeezing central lanes by compactness)
    if (role === 'CB' || role === 'CDM' || role === 'CM') {
      const squeeze = clamp(0.88 - ((tactics.compactness ?? 55) / 100) * 0.22, 0.64, 0.86);
      az = az * squeeze + ballShiftZ * 0.35;
    }
    if (role === 'CDM') {
      // Screen central corridor between ball and own goal!
      az = az * 0.48 + ballShiftZ * 0.42;
      ax -= attackDir * 1.8;
    }
    if ((role === 'LW' || role === 'RW') && tactics.pressingMode === 'DROP_BACK') {
      ax -= attackDir * (tactics.style === 'LOW_BLOCK' ? 14.5 : 11.5);
    }
    if (tactics.style === 'LOW_BLOCK') {
      // Ultra-compact two banks of 4 screening the penalty arc
      if (role === 'CM' || role === 'CAM' || role === 'CDM') {
        ax -= attackDir * 6.0;
        az *= 0.72;
      } else if (role === 'LB' || role === 'RB') {
        az *= 0.80;
        ax -= attackDir * 4.0;
      }
    }
    if (
      (tactics.pressingMode === 'CONSTANT_PRESS' || (counterTransitionActive && tactics.pressingMode !== 'DROP_BACK')) &&
      (role === 'ST' ||
        role === 'LW' ||
        role === 'RW' ||
        role === 'CAM' ||
        ((tactics.style === 'COUNTER' || counterTransitionActive) && (role === 'CM' || role === 'CDM')))
    ) {
      const pressPull = counterTransitionActive ? 0.56 : tactics.style === 'HIGH_PRESS' ? 0.50 : 0.44;
      ax = ax * (1 - pressPull) + ballX * pressPull;
      az = az * (counterTransitionActive ? 0.62 : 0.70) + ballZ * (counterTransitionActive ? 0.38 : 0.30);
    }
    if (inst === 'DEFENSIVE_FB' || inst === 'ANCHOR_MAN') {
      ax -= attackDir * 5.5;
    } else if (inst === 'DESTROYER') {
      // Steps up aggressively toward the ball carrier to break up attacks
      const distToBall = Math.hypot(ballX - ax, ballZ - az);
      if (distToBall < 22) {
        ax = ax * 0.62 + ballX * 0.38;
        az = az * 0.62 + ballZ * 0.38;
      }
    } else if (inst === 'POACHER') {
      // Stays higher up the pitch poised for transitions
      ax += attackDir * 8.5;
    }
  }

  return {
    targetX: clamp(ax, -spec.halfL + 4, spec.halfL - 4),
    targetZ: clamp(az, -spec.halfW + 2.5, spec.halfW - 2.5),
  };
}

/**
 * Determine whether AI should trigger an aggressive counter-press / trap on opponent heavy touch.
 */
export function shouldTriggerHeavyTouchPress(
  ballDistFromCarrier: number,
  carrierSpeed: number,
  pressingMode: TacticalPressingMode,
  distToBall: number,
): boolean {
  if (pressingMode === 'DROP_BACK') return distToBall < 9.5;
  if (pressingMode === 'CONSTANT_PRESS') return distToBall < 24;
  if (pressingMode === 'PRESS_HEAVY_TOUCH') {
    const isHeavyTouch = ballDistFromCarrier > 0.72 || carrierSpeed > 8.2;
    return isHeavyTouch ? distToBall < 22 : distToBall < 14;
  }
  return distToBall < 15.5;
}

export interface DynamicTacticInput {
  scoreDiff: number;        // ownScore - oppScore
  matchProgress: number;    // 0..1 (clockSeconds / 5400)
  avgStamina: number;       // 0..100
  sentOffCount: number;     // number of own red-carded players
  counterTransitionActive?: boolean; // true during immediate turnover / opponent counterattack
}

export interface DynamicTacticModifiers {
  lineHeightDelta: number;  // -16 .. +18
  aggressionDelta: number;  // -18 .. +16
  widthDelta: number;       // -10 .. +12
  mentalityShift: 'DEFEND' | 'BALANCED' | 'ATTACK';
}

/**
 * Computes real-time tactical adjustments based on match score, minute,
 * squad fatigue, numerical disadvantage (red cards), and counterattack transitions.
 */
export function computeDynamicTacticModifiers(input: DynamicTacticInput): DynamicTacticModifiers {
  let lineHeightDelta = 0;
  let aggressionDelta = 0;
  let widthDelta = 0;
  let mentalityShift: 'DEFEND' | 'BALANCED' | 'ATTACK' = 'BALANCED';

  // Late-game chasing a goal: push higher, press aggressively, stretch wide
  if (input.scoreDiff < 0 && input.matchProgress > 0.62) {
    const urgency = clamp((input.matchProgress - 0.62) / 0.35, 0.3, 1.0);
    lineHeightDelta += 14 * urgency;
    aggressionDelta += 12 * urgency;
    widthDelta += 8 * urgency;
    mentalityShift = 'ATTACK';
  }
  // Late-game defending a narrow lead: drop slightly deeper & compact the block
  else if (input.scoreDiff > 0 && input.matchProgress > 0.72) {
    const protect = clamp((input.matchProgress - 0.72) / 0.25, 0.3, 1.0);
    lineHeightDelta -= 12 * protect;
    aggressionDelta -= 8 * protect;
    widthDelta -= 8 * protect;
    mentalityShift = 'DEFEND';
  }

  // Numerical disadvantage after red card: compact shape & conserve space
  if (input.sentOffCount > 0) {
    lineHeightDelta -= 10 * Math.min(2, input.sentOffCount);
    widthDelta -= 6 * Math.min(2, input.sentOffCount);
    aggressionDelta -= 6;
    if (mentalityShift !== 'ATTACK') mentalityShift = 'DEFEND';
  }

  // Tired squad drops pressing aggression slightly to preserve defensive structure
  if (input.avgStamina < 52) {
    const tiredRatio = clamp((52 - input.avgStamina) / 30, 0, 1);
    aggressionDelta -= 12 * tiredRatio;
    lineHeightDelta -= 6 * tiredRatio;
  }

  // Immediate high press on counterattack / turnover when squad is not down players or exhausted
  if (input.counterTransitionActive && input.sentOffCount === 0 && input.avgStamina >= 38) {
    aggressionDelta += 14;
    lineHeightDelta += 8;
    widthDelta -= 4; // squeeze central passing lanes to kill the counter
  }

  return {
    lineHeightDelta: Math.round(clamp(lineHeightDelta, -18, 18)),
    aggressionDelta: Math.round(clamp(aggressionDelta, -20, 16)),
    widthDelta: Math.round(clamp(widthDelta, -12, 12)),
    mentalityShift,
  };
}

export type TacticalDecisionPhase =
  | 'compact_reset'
  | 'counter_press'
  | 'possession_bait'
  | 'vertical_transition';

export interface TacticalDecisionAnswers {
  shouldDragOpponents: { probability: number; confidence: number };
  shouldHighPressCounter: { probability: number; confidence: number };
  recommendedPhase: {
    choice: TacticalDecisionPhase | string;
    confidence: number;
    probabilities: Record<string, number>;
  };
  pressingIntensity: {
    score: number;
    normalized: number;
    confidence: number;
    label: string;
    legend: Record<string, string>;
    probabilities: Record<string, number>;
  };
}

export interface TacticalDecisionResult {
  ok: true;
  model: string;
  usage?: unknown;
  answers: TacticalDecisionAnswers;
}

/**
 * Translate a calibrated Gemini Decision 2 tactical response into concrete live team instructions.
 */
export function resolveTacticFromDecision(answers: TacticalDecisionAnswers): {
  style: TacticStyle;
  mentality: TacticMentality;
  instructions: Partial<CustomTacticalInstructions>;
} {
  const phase = answers.recommendedPhase.choice;
  const shouldBait = answers.shouldDragOpponents.probability >= 0.52;
  const shouldHighPress = answers.shouldHighPressCounter.probability >= 0.52;
  const intensity = clamp(answers.pressingIntensity.normalized, 0, 1);

  if (phase === 'compact_reset') {
    return {
      style: 'LOW_BLOCK',
      mentality: 'DEFENSIVE',
      instructions: {
        defensiveLineHeight: Math.round(24 + intensity * 22),
        aggression: Math.round(42 + intensity * 24),
        pressingMode: intensity >= 0.6 ? 'PRESS_HEAVY_TOUCH' : 'DROP_BACK',
        buildUp: shouldBait ? 'POSSESSION' : 'LONG_DIRECT',
        chanceCreation: 'DIRECT_PASSES',
        cdmDropBetweenCBs: true,
      },
    };
  }

  if (phase === 'counter_press') {
    return {
      style: shouldBait ? 'TIKI_TAKA' : 'HIGH_PRESS',
      mentality: 'ATTACKING',
      instructions: {
        defensiveLineHeight: Math.round(68 + intensity * 18),
        aggression: Math.round(74 + intensity * 16),
        pressingMode: shouldHighPress ? 'CONSTANT_PRESS' : 'PRESS_HEAVY_TOUCH',
        buildUp: shouldBait ? 'POSSESSION' : 'BALANCED',
        chanceCreation: shouldBait ? 'PATIENT' : 'FORWARD_RUNS',
        cdmDropBetweenCBs: shouldBait,
        fullbackJoinAttack: true,
      },
    };
  }

  if (phase === 'vertical_transition') {
    return {
      style: 'COUNTER',
      mentality: 'ATTACKING',
      instructions: {
        defensiveLineHeight: Math.round(58 + intensity * 18),
        aggression: Math.round(68 + intensity * 20),
        pressingMode: shouldHighPress ? 'CONSTANT_PRESS' : 'PRESS_HEAVY_TOUCH',
        buildUp: shouldBait ? 'POSSESSION' : 'LONG_DIRECT',
        chanceCreation: 'FORWARD_RUNS',
        cdmDropBetweenCBs: true,
        fullbackJoinAttack: true,
      },
    };
  }

  // Default: possession_bait
  return {
    style: 'TIKI_TAKA',
    mentality: shouldHighPress ? 'ATTACKING' : 'BALANCED',
    instructions: {
      defensiveLineHeight: Math.round(64 + intensity * 14),
      aggression: Math.round(60 + intensity * 24),
      pressingMode: shouldHighPress ? 'CONSTANT_PRESS' : 'PRESS_HEAVY_TOUCH',
      buildUp: 'POSSESSION',
      chanceCreation: 'PATIENT',
      cdmDropBetweenCBs: true,
      fullbackJoinAttack: true,
    },
  };
}


