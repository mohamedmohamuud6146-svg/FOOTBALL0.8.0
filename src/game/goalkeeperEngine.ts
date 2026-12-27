import type { PlayerProfile } from '../types/game';

/**
 * 12-attribute Goalkeeper Personality & Skill Profile.
 * Differentiates shot-stoppers, sweeper-keepers, aerial commanders, and distributors.
 */
export interface GoalkeeperAttributes {
  reflexes: number;       // 0..100 — close-range & reaction stops
  diving: number;         // 0..100 — lateral/high extension reach
  handling: number;       // 0..100 — clean catch vs spill rebound
  positioning: number;    // 0..100 — angle bisection & near-post discipline
  anticipation: number;   // 0..100 — reading trajectory, curve & knuckleball
  reactions: number;      // 0..100 — reaction latency reduction
  oneOnOne: number;       // 0..100 — rushing spread & breakaway composure
  aerial: number;         // 0..100 — claiming high crosses & headers
  punching: number;       // 0..100 — clearing crowded box deliveries
  distribution: number;   // 0..100 — accurate throws, short rolls & punts
  composure: number;      // 0..100 — resistance to pressure mistakes
  decisionMaking: number; // 0..100 — catch vs parry vs sweep timing
}

export type GkSaveOutcome =
  | 'SAVE_CATCH'
  | 'SAVE_TWO_HAND'
  | 'SAVE_ONE_HAND'
  | 'SAVE_TIP_POST'
  | 'SAVE_FOOT'
  | 'SAVE_KNEE'
  | 'SAVE_BODY_BLOCK'
  | 'SAVE_PUNCH'
  | 'SAVE_SPILL_REBOUND'
  | 'GOAL_BEATEN';

export type GkAnimToken =
  | 'CATCH'
  | 'CATCH_LOW'
  | 'DIVE_LEFT'
  | 'DIVE_RIGHT'
  | 'DIVE_HIGH'
  | 'DIVE_LOW'
  | 'SAVE_ONE_HAND'
  | 'SAVE_TWO_HAND'
  | 'CLOSE_REACTION'
  | 'PARRY'
  | 'DEFLECTION'
  | 'PUNCH'
  | 'REBOUND_RECOVERY'
  | 'TOP_CORNER_FLY'
  | 'PENALTY_SAVE'
  | 'DOUBLE_REFLEX'
  | 'SPLIT_BLOCK'
  | 'CHEST_SCOOP';

export interface GkSaveEvalInput {
  gkProfile: PlayerProfile;
  gkAttrs?: GoalkeeperAttributes;
  gkZ: number;
  gkX: number;
  gkDiving: boolean;
  goalX: number;
  goalWidth: number;
  goalHeight: number;
  ballX: number;
  ballY: number;
  ballZ: number;
  ballVx: number;
  ballVy: number;
  ballVz: number;
  ballSpinY: number;
  ballTopspin: number;
  shotDist: number;
  isScreened: boolean;
  isDeflected: boolean;
  isOneOnOne: boolean;
  isHeader: boolean;
  isVolley: boolean;
  isCloseRange: boolean;
  isKnuckleball: boolean;
  isCurved: boolean;
  isLowDriven: boolean;
  isFreeKick?: boolean;
  isPenalty?: boolean;
  isReboundSave?: boolean;
  isWetSurface?: boolean;
  difficultyReflex: number; // 0.3..1.0
  customReflexScale?: number;
  liveSaveCap?: number;
  rng?: () => number; // injectable deterministic RNG for testing
}

export interface GkSaveEvalResult {
  outcome: GkSaveOutcome;
  saved: boolean;
  caught: boolean;
  mistakeMade: boolean;
  isCentralShot: boolean;
  isCornerPinSave: boolean;
  shotDifficulty: number;   // 0 (routine) .. 1 (world-class unsaveable)
  saveProbability: number;  // 0.05 .. 0.97
  reactionDelaySec: number; // 0.04 .. 0.24
  gkAnim: GkAnimToken;
  predictedHitZ: number;
  predictedHitY: number;
  reboundVx: number;
  reboundVy: number;
  reboundVz: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

/**
 * Derives 12 distinct goalkeeper attributes from the player's base profile,
 * height, rarity, and deterministic identity seed.
 */
export function deriveGoalkeeperAttributes(profile: PlayerProfile): GoalkeeperAttributes {
  const a = profile.attrs;
  const base = clamp(profile.ovr, 55, 99);
  const seed = hashSeed(profile.id);
  const heightBonus = clamp((profile.heightCm - 186) * 0.65, -5, 6);
  const agileBias = clamp((a.acc - a.phy) * 0.14, -4, 5);
  const rarityBonus = profile.rarity === 'LEGEND' ? 4 : profile.rarity === 'EPIC' ? 2 : 0;
  const j = (offset: number) => ((seed * (offset + 3.17)) % 1 - 0.5) * 6;
  const r = (v: number) => Math.round(clamp(v, 48, 99));

  return {
    reflexes: r(base * 0.68 + a.acc * 0.22 + a.def * 0.1 + agileBias + rarityBonus + j(1)),
    diving: r(base * 0.66 + a.pac * 0.14 + a.phy * 0.12 + heightBonus * 0.45 + agileBias + j(2)),
    handling: r(base * 0.68 + a.def * 0.16 + a.pas * 0.16 + rarityBonus * 0.6 + j(3)),
    positioning: r(base * 0.66 + a.pos * 0.26 + a.def * 0.08 + rarityBonus * 0.8 + j(4)),
    anticipation: r(base * 0.64 + a.pos * 0.24 + a.def * 0.12 + j(5)),
    reactions: r(base * 0.66 + a.acc * 0.24 + a.pos * 0.1 + agileBias * 0.5 + j(6)),
    oneOnOne: r(base * 0.64 + a.acc * 0.18 + a.def * 0.18 + rarityBonus * 0.5 + j(7)),
    aerial: r(base * 0.6 + a.phy * 0.25 + heightBonus + j(8)),
    punching: r(base * 0.62 + a.phy * 0.28 + heightBonus * 0.5 + j(9)),
    distribution: r(base * 0.52 + a.pas * 0.36 + a.sho * 0.12 + j(10)),
    composure: r(base * 0.64 + a.pos * 0.22 + a.pas * 0.14 + rarityBonus * 0.7 + j(11)),
    decisionMaking: r(base * 0.64 + a.pos * 0.24 + a.def * 0.12 + j(12)),
  };
}

/**
 * Predicts lateral/vertical arrival coordinates on the goal line using ball velocity
 * plus Magnus curve and topspin/gravity.
 */
export function predictShotGoalImpact(params: {
  ballX: number;
  ballY: number;
  ballZ: number;
  ballVx: number;
  ballVy: number;
  ballVz: number;
  ballSpinY: number;
  ballTopspin: number;
  goalX: number;
  goalWidth: number;
  goalHeight: number;
}): { hitZ: number; hitY: number; timeToGoal: number } {
  const { ballX, ballY, ballZ, ballVx, ballVy, ballVz, ballSpinY, ballTopspin, goalX, goalWidth, goalHeight } = params;
  const timeToGoal = Math.abs(ballVx) > 0.6 ? Math.max(0, (goalX - ballX) / ballVx) : 0;
  const magnusAccelZ = ballVx * ballSpinY * 0.0434;
  const hitZ = clamp(
    ballZ + ballVz * timeToGoal + 0.5 * magnusAccelZ * timeToGoal * timeToGoal,
    -goalWidth * 0.65,
    goalWidth * 0.65,
  );
  const topspinDrop = Math.max(0, ballTopspin) * 0.55 * timeToGoal * timeToGoal;
  const hitY = clamp(
    ballY + ballVy * timeToGoal - 9.25 * timeToGoal * timeToGoal - topspinDrop,
    0,
    goalHeight + 0.8,
  );
  return { hitZ, hitY, timeToGoal };
}

/**
 * Computes realistic goalkeeper free-kick stance behind the non-wall side so the keeper
 * protects the open post while keeping clear visibility past the wall.
 */
export function computeGoalkeeperFreeKickStance(params: {
  spotX: number;
  spotZ: number;
  goalX: number;
  goalWidth: number;
  positioningAttr: number;
}): { targetX: number; targetZ: number } {
  const { spotX, spotZ, goalX, goalWidth, positioningAttr } = params;
  const sideToGoal = goalX >= 0 ? -1 : 1; // step slightly forward off the line inside 6-yard box
  const posN = clamp(positioningAttr / 100, 0.5, 1.0);
  const halfG = goalWidth * 0.5;
  // Wall blocks the near post side (toward spotZ); GK guards opposite/open goal half with subtle shift
  const wallSideSign = Math.abs(spotZ) > 0.6 ? Math.sign(spotZ) : 1;
  const openSideZ = -wallSideSign * halfG * (0.28 + posN * 0.14);
  const targetX = goalX + sideToGoal * (1.15 + posN * 0.45);
  const targetZ = clamp(openSideZ, -halfG * 0.44, halfG * 0.44);
  void spotX;
  return { targetX, targetZ };
}

/**
 * Evaluates realistic shot difficulty and goalkeeper save resolution using all 12 GK attributes.
 *
 * CRITICAL REALISM DESIGN:
 * - Ordinary central shots straight at a well-positioned GK are strongly saveable (catch / two-hand / body block).
 * - NO fixed rule prevents central goals: a central shot still scores when GK is mispositioned,
 *   screened, caught by a deflection, hit at extreme close-range or rocket power, reacts late,
 *   or commits a realistic handling mistake (spill rebound).
 */
export function evaluateShotDifficultyAndGkSave(input: GkSaveEvalInput): GkSaveEvalResult {
  const rand = input.rng ?? Math.random;
  const attrs = input.gkAttrs ?? deriveGoalkeeperAttributes(input.gkProfile);
  const ballSpeed = Math.hypot(input.ballVx, input.ballVz);
  const { hitZ, hitY } = predictShotGoalImpact({
    ballX: input.ballX,
    ballY: input.ballY,
    ballZ: input.ballZ,
    ballVx: input.ballVx,
    ballVy: input.ballVy,
    ballVz: input.ballVz,
    ballSpinY: input.ballSpinY,
    ballTopspin: input.ballTopspin,
    goalX: input.goalX,
    goalWidth: input.goalWidth,
    goalHeight: input.goalHeight,
  });

  const halfG = Math.max(1, input.goalWidth * 0.5);
  const widthScale = clamp(input.goalWidth / 7.32, 1.0, 1.48);
  const normCorner = clamp(Math.abs(hitZ) / halfG, 0, 1.2);
  const normHeight = clamp(hitY / Math.max(1, input.goalHeight), 0, 1.2);
  const lateralMiss = Math.abs(input.gkZ - hitZ);
  const isCentralShot = Math.abs(hitZ) <= input.goalWidth * 0.22;
  const gkWellPositioned = lateralMiss <= 1.15 * (1 + (widthScale - 1) * 0.55);

  // Normalized 12-attribute blends (0..1)
  const reflexN = attrs.reflexes / 100;
  const diveN = attrs.diving / 100;
  const handleN = attrs.handling / 100;
  const posN = attrs.positioning / 100;
  const anticN = attrs.anticipation / 100;
  const reactN = attrs.reactions / 100;
  const oneVoneN = attrs.oneOnOne / 100;
  const aerialN = attrs.aerial / 100;
  const punchN = attrs.punching / 100;
  const compN = attrs.composure / 100;

  const spinAbs = Math.abs(input.ballSpinY);
  // Upgraded reaction latency: elite reflexes and anticipation give razor-sharp reactions down to 0.022s
  const baseLatency = 0.104 - (reactN * 0.060 + reflexN * 0.042 + anticN * 0.036 + input.difficultyReflex * 0.028);
  const reactionDelaySec = clamp(
    baseLatency +
      (input.isScreened ? 0.044 : 0) +
      (input.isDeflected ? 0.062 : 0) +
      (input.isKnuckleball ? 0.026 : 0) +
      (input.isCurved && spinAbs > 10.5 ? 0.014 * (1 - anticN) : 0),
    0.022,
    0.19,
  );

  // Authentic Shot Difficulty (0 = easy routine central roll .. 1 = unstoppable top-bin rocket)
  const speedDiff = clamp((ballSpeed - 14) / 24, 0, 1) * 0.25;
  const placementDiff = clamp(normCorner * 0.72 + (normHeight > 0.72 ? 0.34 : normHeight * 0.18), 0, 1) * 0.29;
  const rangeDiff = input.isCloseRange || input.shotDist < 9 ? 0.20 : input.shotDist < 14 ? 0.10 : input.shotDist > 24 ? -0.14 : 0;
  // Curled shots punish poor anticipation/positioning; low driven shots challenge diving downward quickly
  const curveDiff =
    (input.isCurved ? 0.07 + clamp((spinAbs - 6.5) / 14, 0, 0.07) * (1.08 - anticN * 0.55) : 0) +
    (input.isKnuckleball ? 0.11 : 0) +
    (input.isLowDriven ? 0.070 * (1.05 - reflexN * 0.45) : 0);
  const chaosDiff =
    (input.isScreened ? 0.12 : 0) +
    (input.isDeflected ? 0.20 : 0) +
    (input.isVolley ? 0.05 : 0) +
    (input.isFreeKick ? 0.04 : 0);
  const gkMismatchDiff = clamp(lateralMiss / (3.25 * (1 + (widthScale - 1) * 0.45)), 0, 0.35);
  const shotDifficulty = clamp(0.13 + speedDiff + placementDiff + rangeDiff + curveDiff + chaosDiff + gkMismatchDiff, 0.05, 0.99);

  // Compute physical reach & central-shot advantage (scaled cleanly to goal width)
  const lowDrivenStretch = input.isLowDriven ? diveN * 0.28 + reflexN * 0.24 : 0;
  const oneOnOneSpreadStretch = input.isOneOnOne ? oneVoneN * 0.34 + compN * 0.18 : 0;
  const topHandCrossoverReach =
    hitY > 1.50 && Math.abs(hitZ) > input.goalWidth * 0.30 ? 0.20 + diveN * 0.14 : 0;
  const wideGoalReachBonus = (widthScale - 1.0) * 1.45;
  const maxReach =
    1.95 +
    wideGoalReachBonus +
    (input.gkDiving ? 0.86 : 0.22) +
    diveN * 0.48 +
    lowDrivenStretch +
    oneOnOneSpreadStretch +
    topHandCrossoverReach +
    (input.gkProfile.heightCm - 185) * 0.012;
  const bodyAligned = lateralMiss < 1.15 * (1 + (widthScale - 1) * 0.35) && hitY < input.goalHeight * 0.92;

  // Base save probability from difficulty vs keeper skill (no arbitrary hardcoded central block!)
  const gkSkillComposite =
    reflexN * 0.32 +
    diveN * 0.20 +
    posN * 0.18 +
    anticN * 0.16 +
    (input.isOneOnOne ? oneVoneN * 0.30 : 0) +
    (input.isHeader ? aerialN * 0.18 : 0.12) +
    compN * 0.12;

  let saveProb =
    0.96 -
    shotDifficulty * 0.54 +
    (gkSkillComposite - 0.70) * 0.48 +
    input.difficultyReflex * 0.16 +
    (maxReach - lateralMiss) * 0.11;

  // Dedicated boost for low-driven shots: elite keepers react with sharp leg blocks and low ground scoops
  if (input.isLowDriven) {
    saveProb += reflexN * 0.16 + diveN * 0.12;
  }

  // Dedicated boost for curled shots: anticipation & positioning read the bend trajectory early
  if (input.isCurved) {
    saveProb += anticN * 0.18 + posN * 0.15;
  }

  // Dedicated boost for 1v1 breakaway spread stopping
  if (input.isOneOnOne) {
    saveProb += oneVoneN * 0.21 + compN * 0.13 + 0.07;
  }

  // Central shot facing a properly positioned GK is substantially easier to read and block
  if (isCentralShot && gkWellPositioned && !input.isDeflected) {
    saveProb += input.isScreened ? 0.08 : 0.24;
    if (ballSpeed < 29 && !input.isCloseRange) {
      saveProb += 0.09;
    }
  }

  // Free kicks hit cleanly inside range get strong GK reaction readiness when GK sees them cleanly
  if (input.isFreeKick && !input.isScreened && lateralMiss < maxReach * 0.92) {
    saveProb += 0.10 + anticN * 0.06;
  }

  // Consecutive rebound saves reward agile keepers with explosive spring recoil (double-reflex save)
  if (input.isReboundSave && lateralMiss < maxReach * 1.05) {
    saveProb += reflexN * 0.14 + reactN * 0.08;
  }

  // Penalties challenge keepers laterally; strong anticipation/diving gives realistic hero stops
  if (input.isPenalty && lateralMiss < maxReach * 0.95) {
    saveProb += anticN * 0.08 + diveN * 0.07;
  }

  // Extra penalties when ball sails past outstretched fingertips or close-range low corner snap
  if (lateralMiss > maxReach) {
    saveProb -= (lateralMiss - maxReach) * 0.42;
  }
  if (input.isCloseRange && ballSpeed > 27 && !bodyAligned) {
    saveProb -= 0.12;
  }
  if (input.isScreened && !isCentralShot) {
    saveProb -= 0.09;
  }

  const scale = input.customReflexScale ?? 1.0;
  const cap = clamp(input.liveSaveCap ?? 0.97, 0.82, 0.98);
  const saveProbability = clamp(saveProb * scale, 0.07, cap);

  const isWet = Boolean(input.isWetSurface);
  const isCornerPinSave =
    (Math.abs(hitZ) > input.goalWidth * 0.34 && hitY > 1.25) ||
    (input.isLowDriven && Math.abs(hitZ) > input.goalWidth * 0.34);

  // Reduced, realistic handling error chance (higher handling & composure secure the ball cleanly)
  const mistakeChance = clamp(
    (0.038 - handleN * 0.028 - compN * 0.014) +
      (input.isKnuckleball ? 0.035 : 0) +
      (input.isLowDriven && ballSpeed > 26 ? 0.022 : 0) +
      (input.isDeflected ? 0.045 : 0) +
      (isWet ? 0.032 : 0) +
      (ballSpeed > 32 ? 0.032 : 0),
    0.005,
    0.16,
  );
  const awayDir = input.gkX < input.goalX ? 1 : -1;
  const deflectSide = hitZ >= 0 ? 1 : -1;
  const roll = rand();

  if (roll > saveProbability) {
    const diveSideAnim: GkAnimToken =
      input.isPenalty
        ? 'PENALTY_SAVE'
        : input.isReboundSave
        ? 'DOUBLE_REFLEX'
        : hitY > 1.55 && Math.abs(hitZ) > input.goalWidth * 0.30
        ? 'TOP_CORNER_FLY'
        : hitY > 1.18
        ? 'DIVE_HIGH'
        : input.isLowDriven
        ? 'DIVE_LOW'
        : hitZ >= input.gkZ
        ? 'DIVE_RIGHT'
        : 'DIVE_LEFT';
    return {
      outcome: 'GOAL_BEATEN',
      saved: false,
      caught: false,
      mistakeMade: roll < saveProbability + mistakeChance,
      isCentralShot,
      isCornerPinSave: false,
      shotDifficulty,
      saveProbability,
      reactionDelaySec,
      gkAnim: diveSideAnim,
      predictedHitZ: hitZ,
      predictedHitY: hitY,
      reboundVx: 0,
      reboundVy: 0,
      reboundVz: 0,
    };
  }

  // Decide exact save technique + realistic catch vs parry vs spill rebound (wet pitches penalize clean catches)
  const wetCatchPenalty = isWet ? -2.8 : 0;
  const canCleanCatch =
    bodyAligned &&
    (!input.isLowDriven || (lateralMiss < 0.42 && ballSpeed < 24)) &&
    ballSpeed < 26.5 + handleN * 3.5 + wetCatchPenalty &&
    !input.isKnuckleball &&
    !input.isDeflected &&
    !input.isCloseRange &&
    !(isWet && (input.isLowDriven || ballSpeed > 23)) &&
    !(input.isCurved && spinAbs > 12.5 && lateralMiss > 0.6) &&
    rand() > mistakeChance * 0.7;

  if (canCleanCatch) {
    return {
      outcome: 'SAVE_CATCH',
      saved: true,
      caught: true,
      mistakeMade: false,
      isCentralShot,
      isCornerPinSave: false,
      shotDifficulty,
      saveProbability,
      reactionDelaySec,
      gkAnim: hitY < 0.82 ? 'CATCH_LOW' : hitY <= 1.48 && bodyAligned ? 'CHEST_SCOOP' : 'CATCH',
      predictedHitZ: hitZ,
      predictedHitY: hitY,
      reboundVx: 0,
      reboundVy: 0,
      reboundVz: 0,
    };
  }

  // Handling error on a hard save -> spills ball into dangerous rebound zone!
  const spillError = !canCleanCatch && ballSpeed > 24 && rand() < mistakeChance;
  if (spillError) {
    return {
      outcome: 'SAVE_SPILL_REBOUND',
      saved: true,
      caught: false,
      mistakeMade: true,
      isCentralShot,
      isCornerPinSave: false,
      shotDifficulty,
      saveProbability,
      reactionDelaySec,
      gkAnim: 'REBOUND_RECOVERY',
      predictedHitZ: hitZ,
      predictedHitY: hitY,
      reboundVx: awayDir * (3.2 + rand() * 2.4),
      reboundVy: input.isLowDriven ? 0.9 + rand() * 0.8 : 1.8 + rand() * 1.1,
      reboundVz: deflectSide * (2.1 + rand() * 2.2),
    };
  }

  // Choose realistic biomechanical save type
  let outcome: GkSaveOutcome;
  let gkAnim: GkAnimToken;
  let reboundVx = awayDir * (5.2 + rand() * 3.8);
  let reboundVy = 3.2 + rand() * 1.6;
  let reboundVz = deflectSide * (9.2 + rand() * 4.8);

  if (input.isPenalty) {
    outcome = Math.abs(hitZ) > input.goalWidth * 0.25 ? 'SAVE_ONE_HAND' : 'SAVE_TWO_HAND';
    gkAnim = 'PENALTY_SAVE';
    reboundVx = awayDir * (3.6 + rand() * 2.2);
    reboundVz = deflectSide * (12.8 + rand() * 4.4);
    reboundVy = 2.6 + rand() * 1.4;
  } else if (input.isReboundSave) {
    outcome = 'SAVE_ONE_HAND';
    gkAnim = 'DOUBLE_REFLEX';
    reboundVx = awayDir * (4.2 + rand() * 2.4);
    reboundVz = deflectSide * (13.4 + rand() * 4.2);
    reboundVy = 3.6 + rand() * 1.6;
  } else if (input.isLowDriven && hitY < 0.82) {
    if (lateralMiss <= 0.95) {
      outcome = 'SAVE_FOOT';
      gkAnim = input.isOneOnOne || input.isCloseRange ? 'SPLIT_BLOCK' : 'CLOSE_REACTION';
      reboundVx = awayDir * (5.8 + rand() * 2.8);
      reboundVy = 1.1 + rand() * 0.9;
      reboundVz = deflectSide * (8.2 + rand() * 3.6);
    } else {
      outcome = 'SAVE_ONE_HAND';
      gkAnim = 'DIVE_LOW';
      reboundVx = awayDir * (3.8 + rand() * 2.4);
      reboundVy = 1.25 + rand() * 0.95;
      reboundVz = deflectSide * (12.4 + rand() * 4.0);
    }
  } else if (hitY < 0.68 && bodyAligned && input.isCloseRange) {
    outcome = 'SAVE_KNEE';
    gkAnim = 'SPLIT_BLOCK';
    reboundVy = 2.0 + rand() * 1.2;
  } else if (bodyAligned && !input.isCurved) {
    outcome = 'SAVE_BODY_BLOCK';
    gkAnim = ballSpeed > 27 ? 'SAVE_TWO_HAND' : 'DEFLECTION';
    reboundVx = awayDir * (4.6 + rand() * 2.8);
    reboundVz = deflectSide * (5.8 + rand() * 3.5);
  } else if (input.isCurved || (Math.abs(hitZ) > input.goalWidth * 0.32 && hitY > 1.15)) {
    outcome = 'SAVE_TIP_POST';
    gkAnim =
      hitY > 1.55 && Math.abs(hitZ) > input.goalWidth * 0.32
        ? 'TOP_CORNER_FLY'
        : input.isCurved || hitY > 1.50
        ? 'DEFLECTION'
        : 'SAVE_ONE_HAND';
    // Deflect strongly wide and high over the bar / past the post (prevents dangerous central rebounds)
    reboundVx = awayDir * (1.8 + rand() * 1.6);
    reboundVz = deflectSide * (14.2 + rand() * 4.4);
    reboundVy = 4.6 + rand() * 1.8;
  } else if ((input.isHeader && hitY > 1.75 && punchN > 0.62) || (isWet && hitY > 1.55 && punchN > 0.55)) {
    outcome = 'SAVE_PUNCH';
    gkAnim = 'PUNCH';
    reboundVx = awayDir * (8.4 + rand() * 3.6);
    reboundVz = deflectSide * (7.2 + rand() * 3.8);
    reboundVy = 3.8 + rand() * 1.4;
  } else if (lateralMiss > 0.85 || input.isCurved) {
    outcome = 'SAVE_ONE_HAND';
    gkAnim = hitY >= 1.15 ? 'SAVE_ONE_HAND' : hitZ >= input.gkZ ? 'DIVE_RIGHT' : 'DIVE_LEFT';
  } else {
    outcome = 'SAVE_TWO_HAND';
    gkAnim = hitY > 1.2 ? 'PARRY' : 'SAVE_TWO_HAND';
  }

  // Wet pitches cause slightly faster skidding rebounds on low parries/deflections
  if (isWet && hitY < 0.9) {
    reboundVx *= 1.12;
    reboundVz *= 1.08;
  }

  return {
    outcome,
    saved: true,
    caught: false,
    mistakeMade: false,
    isCentralShot,
    isCornerPinSave,
    shotDifficulty,
    saveProbability,
    reactionDelaySec,
    gkAnim,
    predictedHitZ: hitZ,
    predictedHitY: hitY,
    reboundVx,
    reboundVy,
    reboundVz,
  };
}
