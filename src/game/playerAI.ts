import type { DifficultyLevel, PlayerAIPersonality, PlayerProfile, PlayingStyle } from '../types/game';

/**
 * Individual Player AI Brain
 * Every player in the game receives a tailored AI decision profile built from:
 * 1) Signature star overrides (custom real-world behavior for iconic players)
 * 2) Playing style archetype (PLAYMAKER, GOAL_POACHER, PROLIFIC_WINGER, DESTROYER, etc.)
 * 3) Live attribute tuning (PAC, SHO, PAS, DRI, DEF, PHY, CUR, POS, STA)
 */

export interface PlayerMentalAttributes {
  vision: number;       // 40..99 — seeing through-ball & switch lanes
  awareness: number;    // 40..99 — scanning teammates, threats & open pockets
  decisions: number;    // 40..99 — choosing pass vs dribble vs shoot vs clear
  reactions: number;    // 40..99 — reacting to deflections, loose balls & turnovers
  anticipation: number; // 40..99 — reading opponent passes & striker runs early
  composure: number;    // 40..99 — resisting pressure & limiting human errors
  positioning: number;  // 40..99 — tactical spacing, box runs & goal-side angles
  teamwork: number;     // 40..99 — passing triangles, overlaps & selfless cover
  aggression: number;   // 40..99 — pressing intensity & duel commitment
  workRate: number;     // 40..99 — recovery sprints & sustained off-ball movement
}

export interface PlayerAIBrain {
  playerId: string;
  archetype: PlayingStyle;
  signatureLabel: string;
  signatureLabelAr: string;
  personality: PlayerAIPersonality;
  mental: PlayerMentalAttributes;
  /** Preference (0..1) to cut inside on preferred foot vs hug touchline */
  cutInsideBias: number;
  /** Tendency (0..1) to attempt curled finesse / trivela shots from edge of box */
  finesseBias: number;
  /** Tendency (0..1) to execute quick 1-2 / one-touch combinations under pressure */
  oneTouchBias: number;
  /** Tendency (0..1) to deliver early aerial crosses into the box */
  crossBias: number;
  /** Tendency (0..1) to attempt skill-move dribbles against isolated defenders */
  dribbleSkillBias: number;
  /** Defensive awareness (0..1) for tracking runners & closing shooting lanes */
  tacticalIQ: number;
  /** Preferred decision hold time (lower = faster football brain) */
  reactionSpeed: number;
  /** Aerial duel aggression (0..1) inside both boxes */
  aerialAggression: number;
  /** Stamina conservation awareness (0..1) when leading or late in match */
  staminaDiscipline: number;
}

export interface AIDecisionContext {
  distToGoal: number;
  distNearestOpp: number;
  distNearestMate: number;
  isPressured: boolean;
  isInOwnHalf: boolean;
  isCounterAttack: boolean;
  isWideZone: boolean;
  isNearCornerByline?: boolean;
  staminaPct: number;
  scoreDiff: number; // ownScore - oppScore
  difficulty: DifficultyLevel;
  hasClearShotLane: boolean;
}

export type AIActionType =
  | 'SHOOT_POWER'
  | 'SHOOT_FINESSE'
  | 'PASS_SHORT'
  | 'PASS_THROUGH'
  | 'CROSS'
  | 'SWITCH_PLAY'
  | 'DRIBBLE_CUT_IN'
  | 'DRIBBLE_FORWARD'
  | 'HOLD_SHIELD';

export interface AIDecisionResult {
  action: AIActionType;
  power: number;
  aimLateralOffset: number; // -1..1
}

/** Custom hand-tuned brains for iconic players so each star feels unmistakable on the pitch */
const SIGNATURE_PLAYER_OVERRIDES: Record<string, Partial<PlayerAIBrain>> = {
  p_rw_1: {
    // Mohamed Salah — cuts inside aggressively on left foot, deadly curlers & explosive counter runs
    signatureLabel: 'Inverted Finisher',
    signatureLabelAr: 'قاطع للداخل وقناص',
    cutInsideBias: 0.94,
    finesseBias: 0.90,
    dribbleSkillBias: 0.84,
    reactionSpeed: 0.93,
    tacticalIQ: 0.90,
  },
  p_lw_1: {
    // Kylian Mbappé — electric shoulder runs behind the line, direct power finishing
    signatureLabel: 'Speed Breaker',
    signatureLabelAr: 'كاسر الخط الدفاعي',
    cutInsideBias: 0.72,
    finesseBias: 0.56,
    dribbleSkillBias: 0.88,
    reactionSpeed: 0.95,
    tacticalIQ: 0.88,
  },
  p_st_1: {
    // Erling Haaland — clinical box monster, dominates aerial duels, rockets shots immediately
    signatureLabel: 'Box Predator',
    signatureLabelAr: 'وحش منطقة الجزاء',
    cutInsideBias: 0.35,
    finesseBias: 0.32,
    oneTouchBias: 0.78,
    aerialAggression: 0.96,
    reactionSpeed: 0.92,
  },
  p_cm_1: {
    // Kevin De Bruyne — laser through-balls, early whipped crosses, long-range rockets
    signatureLabel: 'Vision Maestro',
    signatureLabelAr: 'مايسترو التمريرات',
    oneTouchBias: 0.84,
    crossBias: 0.88,
    finesseBias: 0.76,
    tacticalIQ: 0.97,
    reactionSpeed: 0.96,
  },
  p_cm_2: {
    // Jude Bellingham — late box surges, relentless pressing, balanced link-up
    signatureLabel: 'Late-Run Engine',
    signatureLabelAr: 'محرك الصندوق والاختراق',
    oneTouchBias: 0.76,
    dribbleSkillBias: 0.72,
    aerialAggression: 0.82,
    tacticalIQ: 0.92,
    reactionSpeed: 0.91,
  },
  p_cdm_1: {
    // Rodri — calm tempo controller, intercepts counters, rarely forces reckless balls
    signatureLabel: 'Tempo Anchor',
    signatureLabelAr: 'ضابط الإيقاع',
    oneTouchBias: 0.88,
    staminaDiscipline: 0.90,
    tacticalIQ: 0.96,
    aerialAggression: 0.84,
  },
  p_cb_1: {
    // Virgil van Dijk — aerial commander, calm build-up, holds defensive line cleanly
    signatureLabel: 'Aerial Commander',
    signatureLabelAr: 'قائد الكرات الهوائية',
    aerialAggression: 0.98,
    tacticalIQ: 0.95,
    staminaDiscipline: 0.86,
  },
  p_cb_2: {
    // Antonio Rüdiger — aggressive front-foot stopper who steps out fast to crush attackers
    signatureLabel: 'Aggressive Stopper',
    signatureLabelAr: 'مدافع شرس وحاسم',
    aerialAggression: 0.92,
    tacticalIQ: 0.88,
  },
  p_rb_1: {
    // Achraf Hakimi — overlapping rocket wing-back delivering cut-backs and early crosses
    signatureLabel: 'Overlap Express',
    signatureLabelAr: 'ظهير صاروخي',
    crossBias: 0.82,
    dribbleSkillBias: 0.74,
    reactionSpeed: 0.90,
  },
  p_lb_1: {
    // Alphonso Davies — recovery speed demon hugging the flank and crossing on the sprint
    signatureLabel: 'Flank Sprinter',
    signatureLabelAr: 'جناح دفاعي سريع',
    crossBias: 0.76,
    dribbleSkillBias: 0.78,
    reactionSpeed: 0.89,
  },
  p_gk_1: {
    // Mohamed El-Shenawy — commanding sweeper-keeper dominating 1v1s & aerial crosses
    signatureLabel: 'Box Commander GK',
    signatureLabelAr: 'حارس قائد للمنطقة',
    aerialAggression: 0.94,
    tacticalIQ: 0.91,
    reactionSpeed: 0.90,
  },
  p_cam_legend: {
    // Lionel Messi — hypnotic dribbling, laser eye-of-needle through-balls, dead-eye curlers
    signatureLabel: 'La Pulga Magician',
    signatureLabelAr: 'ساحر التمرير والمراوغة',
    cutInsideBias: 0.96,
    finesseBias: 0.98,
    oneTouchBias: 0.94,
    dribbleSkillBias: 0.95,
    tacticalIQ: 0.99,
    reactionSpeed: 0.98,
  },
  p_st_legend: {
    // Cristiano Ronaldo — explosive aerial king, ruthless power rockets & knuckleballs
    signatureLabel: 'CR7 Predator',
    signatureLabelAr: 'ماكينة الأهداف',
    cutInsideBias: 0.78,
    finesseBias: 0.74,
    oneTouchBias: 0.84,
    aerialAggression: 0.99,
    dribbleSkillBias: 0.86,
    reactionSpeed: 0.96,
    tacticalIQ: 0.94,
  },
  p_cb_legend: {
    // Paolo Maldini — flawless defensive anticipation, calmest line holder
    signatureLabel: 'Il Capitano',
    signatureLabelAr: 'الأسطورة الدفاعية',
    tacticalIQ: 0.99,
    aerialAggression: 0.93,
    oneTouchBias: 0.85,
    staminaDiscipline: 0.94,
    reactionSpeed: 0.95,
  },
  p_cm_epic: {
    // Zinedine Zidane — velvet first touch, unstoppable poise & tempo mastery
    signatureLabel: 'Roulette Maestro',
    signatureLabelAr: 'مايسترو خط الوسط',
    oneTouchBias: 0.92,
    finesseBias: 0.88,
    dribbleSkillBias: 0.92,
    tacticalIQ: 0.98,
    reactionSpeed: 0.95,
  },
  p_rw_legend: {
    // Ronaldinho — samba flair, elasticos, audacious curlers & killer reverse passes
    signatureLabel: 'Samba Artist',
    signatureLabelAr: 'فنان السامبا',
    cutInsideBias: 0.91,
    finesseBias: 0.92,
    dribbleSkillBias: 0.99,
    oneTouchBias: 0.89,
    reactionSpeed: 0.95,
  },
  p_st_icon: {
    // Pelé — complete unstoppable icon with razor-sharp box instinct & link-up
    signatureLabel: 'O Rei Icon',
    signatureLabelAr: 'الملك المتكامل',
    cutInsideBias: 0.82,
    finesseBias: 0.88,
    oneTouchBias: 0.90,
    dribbleSkillBias: 0.94,
    aerialAggression: 0.90,
    tacticalIQ: 0.97,
    reactionSpeed: 0.98,
  },
  p_lb_legend: {
    // Roberto Carlos — thunderbolt overlap runs & deadly dipping power strikes
    signatureLabel: 'Rocket Fullback',
    signatureLabelAr: 'مدفع الظهير الأيسر',
    crossBias: 0.94,
    finesseBias: 0.72,
    dribbleSkillBias: 0.82,
    reactionSpeed: 0.93,
  },
  p_gk_legend: {
    // Lev Yashin — supreme spider reflexes & box authority
    signatureLabel: 'Black Spider GK',
    signatureLabelAr: 'العنكبوت الأسود',
    aerialAggression: 0.98,
    tacticalIQ: 0.97,
    reactionSpeed: 0.98,
  },
  p_lw_std: {
    // Vinícius Jr. — relentless 1v1 take-ons & explosive cutbacks
    signatureLabel: 'Flank Showstopper',
    signatureLabelAr: 'كابوس الأظهرة',
    cutInsideBias: 0.84,
    dribbleSkillBias: 0.93,
    crossBias: 0.80,
    reactionSpeed: 0.92,
  },
  p_rw_elite: {
    // Bukayo Saka — smart inverted combinations & crisp far-post curls
    signatureLabel: 'Inside Wing Link',
    signatureLabelAr: 'جناح تكتيكي ذكي',
    cutInsideBias: 0.88,
    finesseBias: 0.82,
    oneTouchBias: 0.85,
    crossBias: 0.84,
    tacticalIQ: 0.89,
  },
  p_st_elite: {
    // Harry Kane — elite deep drop-in link play & sniper finishes from anywhere
    signatureLabel: 'Deep Sniper 9',
    signatureLabelAr: 'قناص وصانع لعب',
    oneTouchBias: 0.88,
    finesseBias: 0.82,
    aerialAggression: 0.88,
    tacticalIQ: 0.94,
    reactionSpeed: 0.92,
  },
  p_cam_std: {
    // Pedri — press-proof close turns & rhythmic 1-touch triangles
    signatureLabel: 'La Masia Brain',
    signatureLabelAr: 'عقل التمريرات',
    oneTouchBias: 0.92,
    dribbleSkillBias: 0.86,
    tacticalIQ: 0.93,
    reactionSpeed: 0.93,
  },
  a_st: {
    // Antoine Griezmann — intelligent between-lines connector & clinical curler
    signatureLabel: 'Pocket Link-9',
    signatureLabelAr: 'مهاجم بين الخطوط',
    oneTouchBias: 0.90,
    finesseBias: 0.89,
    tacticalIQ: 0.94,
    reactionSpeed: 0.93,
  },
  a_rw: {
    // Julián Álvarez — relentless pressing & instant box shooting
    signatureLabel: 'Pressing Finisher',
    signatureLabelAr: 'قناص ضغط عالٍ',
    oneTouchBias: 0.82,
    reactionSpeed: 0.91,
    tacticalIQ: 0.89,
  },
  a_gk: {
    // Jan Oblak — impenetrable positioning & command of six-yard box
    signatureLabel: 'Goal Line Wall',
    signatureLabelAr: 'جدار المرمى',
    aerialAggression: 0.92,
    tacticalIQ: 0.95,
    reactionSpeed: 0.94,
  },
};

const ARCHETYPE_LABELS: Record<PlayingStyle, { en: string; ar: string }> = {
  GOAL_POACHER: { en: 'Goal Poacher', ar: 'قناص أهداف' },
  FOX_IN_BOX: { en: 'Fox in Box', ar: 'ثعلب الصندوق' },
  TARGET_MAN: { en: 'Target Man', ar: 'رأس حربة محطة' },
  HOLE_PLAYER: { en: 'Hole Player', ar: 'مخترق المساحات' },
  PLAYMAKER: { en: 'Playmaker', ar: 'صانع ألعاب' },
  BOX_TO_BOX: { en: 'Box to Box', ar: 'لاعب وسط شامل' },
  ANCHOR_MAN: { en: 'Anchor Man', ar: 'ارتكاز دفاعي' },
  PROLIFIC_WINGER: { en: 'Prolific Winger', ar: 'جناح هجومي' },
  OFFENSIVE_FB: { en: 'Attacking Fullback', ar: 'ظهير هجومي' },
  BUILD_UP: { en: 'Build-Up CB', ar: 'مدافع بناء هجمة' },
  DESTROYER: { en: 'Destroyer', ar: 'مدمر هجمات' },
  OFFENSIVE_GK: { en: 'Sweeper Keeper', ar: 'حارس متقدم' },
  DEFENSIVE_GK: { en: 'Shot Stopper', ar: 'حارس تقليدي' },
};

const brainCache = new Map<string, PlayerAIBrain>();

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Build or retrieve a player's dedicated AI brain combining attributes, style & star signature */
export function buildPlayerAIBrain(p: PlayerProfile, personality: PlayerAIPersonality): PlayerAIBrain {
  const cacheKey = `${p.id}_${p.level}_${p.ovr}_${p.style}`;
  const cached = brainCache.get(cacheKey);
  if (cached) return cached;

  const pas = p.attrs.pas / 100;
  const sho = p.attrs.sho / 100;
  const dri = p.attrs.dri / 100;
  const def = p.attrs.def / 100;
  const phy = p.attrs.phy / 100;
  const cur = p.attrs.cur / 100;
  const pos = p.attrs.pos / 100;

  const hasSkill = (sk: string) => p.skills.some((s) => s === sk);
  const archLabel = ARCHETYPE_LABELS[p.style] ?? { en: 'All-Rounder', ar: 'لاعب متكامل' };

  const defaultMental: PlayerMentalAttributes = {
    vision: 75,
    awareness: 75,
    decisions: 75,
    reactions: 75,
    anticipation: 75,
    composure: 75,
    positioning: 75,
    teamwork: 75,
    aggression: 70,
    workRate: 76,
  };

  let brain: PlayerAIBrain = {
    playerId: p.id,
    archetype: p.style,
    signatureLabel: archLabel.en,
    signatureLabelAr: archLabel.ar,
    personality,
    mental: defaultMental,
    cutInsideBias: p.style === 'PROLIFIC_WINGER' ? 0.65 + sho * 0.25 : p.style === 'OFFENSIVE_FB' ? 0.25 : 0.45,
    finesseBias: clamp(cur * 0.65 + (hasSkill('OUTSIDE_CURLER') || hasSkill('CHIP_SHOT') ? 0.22 : 0), 0.15, 0.96),
    oneTouchBias: clamp(pas * 0.55 + (hasSkill('ONE_TOUCH_PASS') ? 0.25 : 0) + (p.style === 'PLAYMAKER' ? 0.12 : 0), 0.2, 0.95),
    crossBias: clamp((p.style === 'PROLIFIC_WINGER' || p.style === 'OFFENSIVE_FB' ? 0.62 : 0.22) + (hasSkill('PINPOINT_CROSS') ? 0.22 : 0), 0.12, 0.94),
    dribbleSkillBias: clamp(dri * 0.68 + (hasSkill('DOUBLE_TOUCH') || hasSkill('STEP_OVER') ? 0.2 : 0), 0.15, 0.92),
    tacticalIQ: clamp(pos * 0.6 + def * 0.2 + pas * 0.2, 0.42, 0.98),
    reactionSpeed: clamp(0.48 + pos * 0.34 + p.ovr / 520, 0.45, 0.97),
    aerialAggression: clamp((p.heightCm - 165) / 42 * 0.45 + phy * 0.42 + (hasSkill('AERIAL_SUPERIORITY') ? 0.24 : 0), 0.2, 0.98),
    staminaDiscipline: clamp(0.45 + (p.attrs.sta / 100) * 0.35 + (p.style === 'ANCHOR_MAN' ? 0.15 : 0), 0.35, 0.95),
  };

  // Apply custom signature override for iconic players
  const override = SIGNATURE_PLAYER_OVERRIDES[p.id];
  if (override) {
    brain = { ...brain, ...override };
  }

  // Derive 10 distinct mental attributes tied to real stats, playing style & star IQ
  brain.mental = derivePlayerMentalAttributes(p, brain);

  brainCache.set(cacheKey, brain);
  return brain;
}

/**
 * Derive 10 PES-grade mental attributes from base stats, playing style, and signature IQ.
 * Drives decision quality, composure under pressure, anticipation, passing triangles & work rate.
 */
export function derivePlayerMentalAttributes(
  p: PlayerProfile,
  brain: Pick<PlayerAIBrain, 'tacticalIQ' | 'reactionSpeed' | 'oneTouchBias' | 'aerialAggression'>,
): PlayerMentalAttributes {
  const a = p.attrs;
  const r = (v: number) => Math.round(clamp(v, 40, 99));
  const isPlaymaker = p.style === 'PLAYMAKER' || p.style === 'HOLE_PLAYER';
  const isDefStyle = p.style === 'DESTROYER' || p.style === 'ANCHOR_MAN' || p.style === 'BUILD_UP';
  const isBoxToBox = p.style === 'BOX_TO_BOX' || p.style === 'OFFENSIVE_FB';
  const isPoacher = p.style === 'GOAL_POACHER' || p.style === 'FOX_IN_BOX';

  return {
    vision: r(a.pas * 0.56 + a.pos * 0.26 + a.cur * 0.18 + (isPlaymaker ? 6 : 0)),
    awareness: r(a.pos * 0.48 + brain.tacticalIQ * 38 + p.ovr * 0.14),
    decisions: r(a.pos * 0.38 + a.pas * 0.26 + brain.tacticalIQ * 32 + (p.rarity === 'LEGEND' ? 4 : 0)),
    reactions: r(a.acc * 0.32 + a.pos * 0.30 + brain.reactionSpeed * 38),
    anticipation: r(a.def * (isDefStyle ? 0.40 : 0.22) + a.pos * 0.42 + brain.tacticalIQ * 26 + (isPoacher ? 5 : 0)),
    composure: r(a.dri * 0.34 + a.pas * 0.28 + a.pos * 0.22 + (p.ovr - 70) * 0.55 + (p.rarity === 'LEGEND' ? 5 : 0)),
    positioning: r(a.pos * 0.68 + brain.tacticalIQ * 24 + (p.position === 'CB' || p.position === 'GK' ? 6 : 0)),
    teamwork: r(a.pas * 0.36 + brain.oneTouchBias * 40 + (isDefStyle || isBoxToBox ? 16 : 8)),
    aggression: r(
      a.phy * 0.38 +
        a.def * 0.24 +
        brain.aerialAggression * 24 +
        (p.style === 'DESTROYER' ? 12 : p.style === 'PLAYMAKER' ? -8 : 0),
    ),
    workRate: r(a.sta * 0.60 + a.acc * 0.18 + (isBoxToBox ? 14 : isDefStyle ? 8 : isPoacher ? -6 : 2)),
  };
}

const DIFF_IQ_MULT: Record<DifficultyLevel, number> = {
  BEGINNER: 0.62,
  EASY: 0.78,
  NORMAL: 0.94,
  HARD: 1.08,
  PRO: 1.22,
  LEGEND: 1.38,
};

export type CpuAdaptiveMentality = 'BALANCED' | 'ULTRA_ATTACK' | 'PARK_BUS';

/**
 * Dynamically shifts CPU tactical posture based on scoreline and match clock
 * so trailing AI presses fiercely and leading AI protects its box smartly.
 */
export function evaluateAdaptiveCpuMentality(
  cpuScore: number,
  userScore: number,
  matchProgress: number,
): CpuAdaptiveMentality {
  const diff = cpuScore - userScore;
  if (diff < 0 && matchProgress >= 0.55) return 'ULTRA_ATTACK';
  if (diff > 0 && matchProgress >= 0.78) return 'PARK_BUS';
  return 'BALANCED';
}

/**
 * Computes smart lateral goal aim (-1..1 across goalmouth) targeting the open post away from GK,
 * while yielding cleanly when the human player steers manually.
 */
export function computeSmartGoalCornerAimZ(
  gkZ: number,
  goalWidth: number,
  shooterShoStat: number,
  manualLateralInput: number,
  hasManualInput: boolean,
): number {
  const halfCorner = goalWidth * 0.44;
  if (hasManualInput) {
    const clampedManual = clamp(manualLateralInput, -1, 1);
    return clampedManual * halfCorner;
  }
  const openSide = gkZ >= 0 ? -1 : 1;
  const precision = clamp(0.45 + shooterShoStat * 0.44, 0.42, 0.92);
  return openSide * halfCorner * precision;
}

/**
 * Evaluate what the AI player with the ball should do right now,
 * driven by their own unique PlayerAIBrain + match context + opponent difficulty.
 */
export function evaluatePlayerOnBallDecision(
  brain: PlayerAIBrain,
  ctx: AIDecisionContext,
): AIDecisionResult | null {
  const iq = brain.tacticalIQ * DIFF_IQ_MULT[ctx.difficulty];
  const pers = brain.personality;
  const effectiveShootRange = pers.shootRange + (ctx.hasClearShotLane ? 3.5 : -2.0) + (iq - 0.8) * 4.5;

  const isLegend = ctx.difficulty === 'LEGEND';

  // 1) Shooting window — lethal clinical selection based on distance, clear lane, and player personality
  if (ctx.distToGoal < effectiveShootRange && !ctx.isInOwnHalf) {
    const closeness = clamp(1 - ctx.distToGoal / effectiveShootRange, 0, 1);
    const baseShootProb =
      (0.028 + closeness * 0.095 + pers.riskTaking * 0.028) *
      (ctx.hasClearShotLane ? (isLegend ? 1.95 : 1.45) : 0.65) *
      DIFF_IQ_MULT[ctx.difficulty];

    if (Math.random() < baseShootProb) {
      const useFinesse =
        isLegend && ctx.distToGoal > 12 && ctx.distToGoal < 28
          ? Math.random() < 0.68
          : Math.random() < brain.finesseBias && ctx.distToGoal > 9 && ctx.distToGoal < 26;
      const aimCorner = (Math.random() < 0.5 ? -1 : 1) * (isLegend ? 0.88 : 0.54 + iq * 0.34);
      const power = useFinesse
        ? clamp(0.54 + (ctx.distToGoal / 36) * 0.28, 0.48, 0.82)
        : clamp((isLegend ? 0.68 : 0.56) + (ctx.distToGoal / 34) * 0.32 + (Math.random() - 0.5) * 0.08, 0.54, 0.94);

      return {
        action: useFinesse ? 'SHOOT_FINESSE' : 'SHOOT_POWER',
        power,
        aimLateralOffset: aimCorner,
      };
    }
  }

  // 2) Early wing cross when wide in attacking third
  if (ctx.isWideZone && ctx.distToGoal < 30 && ctx.distToGoal > 10) {
    const crossProb = (0.014 + brain.crossBias * 0.042) * (ctx.isPressured ? 1.5 : 1.0) * DIFF_IQ_MULT[ctx.difficulty];
    if (Math.random() < crossProb) {
      return {
        action: 'CROSS',
        power: clamp(0.62 + Math.random() * 0.25, 0.56, 0.90),
        aimLateralOffset: 0,
      };
    }
  }

  // 3) Smart passing under pressure or tactical combination play
  const pressureUrgency = ctx.isPressured ? (isLegend ? 3.4 : 2.15) + brain.oneTouchBias * 0.9 : isLegend ? 1.4 : 1.0;
  const losingUrgency = ctx.scoreDiff < 0 ? 1.25 : 1.0;
  const passProb =
    (0.011 + pers.passBias * 0.022 + (ctx.isInOwnHalf ? 0.014 : 0)) *
    pressureUrgency *
    losingUrgency *
    (ctx.isCounterAttack ? 1.45 : 1.0) *
    DIFF_IQ_MULT[ctx.difficulty];

  if (Math.random() < passProb) {
    const throughChance =
      (ctx.isCounterAttack ? 0.68 : isLegend ? 0.60 : pers.riskTaking * 0.48) *
      (ctx.isInOwnHalf ? 0.55 : 1.22) *
      clamp(iq, 0.55, 1.15);
    const wantThrough = Math.random() < throughChance;

    return {
      action: wantThrough ? 'PASS_THROUGH' : 'PASS_SHORT',
      power: wantThrough ? clamp(0.58 + Math.random() * 0.26, 0.54, 0.88) : clamp(0.44 + Math.random() * 0.26, 0.38, 0.72),
      aimLateralOffset: (Math.random() - 0.5) * 0.45,
    };
  }

  // 4) Otherwise dribble according to the player's own flair & wing preference
  if (ctx.isWideZone && Math.random() < brain.cutInsideBias * 0.55) {
    return { action: 'DRIBBLE_CUT_IN', power: 0, aimLateralOffset: 0 };
  }
  return { action: 'DRIBBLE_FORWARD', power: 0, aimLateralOffset: 0 };
}

/** Decide how aggressively an AI defender steps to close down vs hold compact defensive shape */
export function computeDefenderPressScore(
  brain: PlayerAIBrain,
  distToBall: number,
  ownGoalDist: number,
  difficulty: DifficultyLevel,
): number {
  const diffMult = DIFF_IQ_MULT[difficulty];
  const dangerBoost = ownGoalDist < 22 ? 1.35 : ownGoalDist < 34 ? 1.12 : 0.92;
  return (18 + brain.personality.pressTendency * 18 + brain.tacticalIQ * 10) * diffMult * dangerBoost - distToBall;
}

/** Clear cached brains (e.g., if user modifies patches or squad heavily) */
export function clearPlayerAIBrainCache(): void {
  brainCache.clear();
}

export type PlayerRoleGroup = 'GK' | 'DEF' | 'MID' | 'FWD';

export function getPlayerRoleGroup(pos: PlayerProfile['position']): PlayerRoleGroup {
  if (pos === 'GK') return 'GK';
  if (pos === 'CB' || pos === 'LB' || pos === 'RB') return 'DEF';
  if (pos === 'CDM' || pos === 'CM' || pos === 'CAM') return 'MID';
  return 'FWD';
}

export interface RoleOnBallContext extends AIDecisionContext {
  roleGroup: PlayerRoleGroup;
  position: PlayerProfile['position'];
  gkOffLineDist: number;
  ownGoalDist: number;
}

/**
 * Striker / Winger AI (ST, LW, RW):
 * - Hunts clinical finishing windows (chip if GK rushed, finesse far post, power rocket close range)
 * - Cuts inside on preferred foot or delivers early whipped crosses from flanks
 * - Plays quick wall passes when surrounded inside tight defensive blocks
 */
export function evaluateStrikerAI(
  brain: PlayerAIBrain,
  ctx: RoleOnBallContext,
): AIDecisionResult | null {
  const isLegend = ctx.difficulty === 'LEGEND';
  const iq = brain.tacticalIQ * DIFF_IQ_MULT[ctx.difficulty];

  // Smart Chip / Lob finish when goalkeeper charges far off the line inside box area
  if (ctx.distToGoal < 22 && ctx.distToGoal > 7 && ctx.gkOffLineDist > 5.4 && ctx.hasClearShotLane) {
    if (Math.random() < (isLegend ? 0.35 : 0.16) * iq) {
      return {
        action: 'SHOOT_FINESSE',
        power: 0.44,
        aimLateralOffset: (Math.random() < 0.5 ? -1 : 1) * 0.65,
      };
    }
  }

  // Aggressive box finishing (faster 1-touch instinct on high reactionSpeed stars)
  if (ctx.distToGoal < 21 && ctx.hasClearShotLane) {
    const finProb =
      (0.11 + (1 - ctx.distToGoal / 24) * 0.16) *
      (0.85 + brain.reactionSpeed * 0.25) *
      DIFF_IQ_MULT[ctx.difficulty];
    if (Math.random() < finProb) {
      const useFinesse = ctx.distToGoal > 10.5 && Math.random() < Math.max(0.45, brain.finesseBias);
      return {
        action: useFinesse ? 'SHOOT_FINESSE' : 'SHOOT_POWER',
        power: useFinesse ? 0.62 : isLegend ? 0.80 : 0.70,
        aimLateralOffset: (Math.random() < 0.5 ? -1 : 1) * (isLegend ? 0.90 : 0.72),
      };
    }
  }

  // Wide winger dominance: near corner/byline -> immediate dangerous cross into the box!
  const isWinger = ctx.position === 'LW' || ctx.position === 'RW';
  if (ctx.isNearCornerByline) {
    return { action: 'CROSS', power: 0.78, aimLateralOffset: 0 };
  }
  if (isWinger && ctx.isWideZone && ctx.distToGoal < 30) {
    // Near the byline -> deadly whipped cross or cut-back to arriving midfielder/striker
    if (ctx.distToGoal < 18 && ctx.isPressured) {
      return { action: 'CROSS', power: 0.74, aimLateralOffset: 0 };
    }
    if (ctx.distToGoal > 10 && Math.random() < (0.048 + brain.crossBias * 0.068) * DIFF_IQ_MULT[ctx.difficulty]) {
      return { action: 'CROSS', power: 0.77, aimLateralOffset: 0 };
    }
    // High cut-inside bias wingers slice aggressively diagonally onto their stronger foot!
    if (brain.cutInsideBias > 0.65 && ctx.distToGoal > 13 && ctx.distToGoal < 26 && Math.random() < 0.34 * brain.cutInsideBias) {
      return { action: 'DRIBBLE_CUT_IN', power: 0, aimLateralOffset: 0 };
    }
  } else if (ctx.isWideZone && ctx.distToGoal < 29 && ctx.distToGoal > 10) {
    if (Math.random() < (0.036 + brain.crossBias * 0.056) * DIFF_IQ_MULT[ctx.difficulty]) {
      return { action: 'CROSS', power: 0.75, aimLateralOffset: 0 };
    }
  }

  // Double-teamed inside box -> quick cut-back / wall pass
  if (ctx.isPressured && ctx.distNearestOpp < 3.4) {
    return {
      action: Math.random() < 0.55 ? 'PASS_SHORT' : 'PASS_THROUGH',
      power: 0.48,
      aimLateralOffset: (Math.random() - 0.5) * 0.4,
    };
  }

  return evaluatePlayerOnBallDecision(brain, ctx);
}

/**
 * Midfielder AI (CAM, CM, CDM):
 * - Tempo controller & chance creator delivering laser through balls to sprinting strikers
 * - Fires long-range curlers/rockets only when completely unmarked outside the box
 * - Shields & recycles immediately under press to keep clean possession triangles
 */
export function evaluateMidfielderAI(
  brain: PlayerAIBrain,
  ctx: RoleOnBallContext,
): AIDecisionResult | null {
  const isLegend = ctx.difficulty === 'LEGEND';

  // Overlapping midfielder reaching corner byline whips in an immediate cross
  if (ctx.isNearCornerByline) {
    return { action: 'CROSS', power: 0.76, aimLateralOffset: 0 };
  }

  // CDM plays ultra-safe calm build-up; rarely shoots from distance
  if (ctx.position === 'CDM' && ctx.isPressured) {
    return {
      action: 'PASS_SHORT',
      power: 0.44,
      aimLateralOffset: (Math.random() - 0.5) * 0.5,
    };
  }

  // Smart Midfield Switch of Play to isolated wingers when centrally or flank crowded!
  if (ctx.distNearestOpp < 6.4 && ctx.distToGoal > 24 && ctx.distToGoal < 60 && ctx.distNearestMate > 11.5) {
    const switchChance = (ctx.position === 'CM' ? 0.08 : ctx.position === 'CDM' ? 0.065 : 0.07) * brain.oneTouchBias;
    if (Math.random() < switchChance * DIFF_IQ_MULT[ctx.difficulty]) {
      return {
        action: 'SWITCH_PLAY',
        power: 0.84,
        aimLateralOffset: (ctx.isWideZone ? -1 : Math.random() < 0.5 ? -1 : 1) * 0.92,
      };
    }
  }

  // Protect the ball calmly when tightly pressed with no nearby outlet
  if (ctx.isPressured && ctx.distNearestOpp < 3.8 && ctx.distNearestMate > 12.5 && !ctx.isInOwnHalf && !ctx.isCounterAttack) {
    return { action: 'HOLD_SHIELD', power: 0, aimLateralOffset: 0 };
  }

  // Instant counter-attack vertical launch when team wins possession in transition
  if (ctx.isCounterAttack && !ctx.isNearCornerByline && ctx.distToGoal > 18 && ctx.distToGoal < 58) {
    if (Math.random() < (0.18 + brain.tacticalIQ * 0.16) * DIFF_IQ_MULT[ctx.difficulty]) {
      return {
        action: 'PASS_THROUGH',
        power: clamp(0.68 + (ctx.distToGoal / 95) * 0.18, 0.66, 0.86),
        aimLateralOffset: (Math.random() - 0.5) * 0.28,
      };
    }
  }

  // CAM / CM killer through-ball specialist in midfield & final third
  if (!ctx.isInOwnHalf && ctx.distToGoal > 16 && ctx.distToGoal < 48) {
    const throughBias = ctx.position === 'CAM' ? 0.115 : ctx.position === 'CM' ? 0.08 : 0.04;
    if (Math.random() < throughBias * (ctx.isCounterAttack ? 1.95 : 1.0) * (0.78 + brain.tacticalIQ * 0.45) * DIFF_IQ_MULT[ctx.difficulty]) {
      return {
        action: 'PASS_THROUGH',
        power: isLegend ? 0.76 : 0.68,
        aimLateralOffset: (Math.random() - 0.5) * 0.32,
      };
    }
  }

  // Unmarked edge-of-box screamer / curler window
  if (ctx.distToGoal > 17 && ctx.distToGoal < 31 && ctx.hasClearShotLane && ctx.distNearestOpp > 4.2) {
    if (Math.random() < (ctx.position === 'CAM' ? 0.062 : ctx.position === 'CM' ? 0.034 : 0.018) * DIFF_IQ_MULT[ctx.difficulty]) {
      const finesse = Math.random() < Math.max(0.42, brain.finesseBias);
      return {
        action: finesse ? 'SHOOT_FINESSE' : 'SHOOT_POWER',
        power: finesse ? 0.68 : 0.82,
        aimLateralOffset: (Math.random() < 0.5 ? -1 : 1) * 0.76,
      };
    }
  }

  // Instant press-proof 1-touch release when pressed
  if (ctx.isPressured && Math.random() < (isLegend ? 0.78 : 0.42 + brain.oneTouchBias * 0.22)) {
    return {
      action: ctx.isCounterAttack ? 'PASS_THROUGH' : 'PASS_SHORT',
      power: 0.48,
      aimLateralOffset: (Math.random() - 0.5) * 0.45,
    };
  }

  return evaluatePlayerOnBallDecision(brain, ctx);
}

/**
 * Defender AI (CB, LB, RB):
 * - No-nonsense clearance / safety pass when pressed near own penalty box
 * - Fullbacks overlap & whip crosses in the attacking third
 * - Center-backs stay calm on the ball and progress play cleanly to midfielders
 */
export function evaluateDefenderAI(
  brain: PlayerAIBrain,
  ctx: RoleOnBallContext,
): AIDecisionResult | null {
  const isFullback = ctx.position === 'LB' || ctx.position === 'RB';
  const isLegend = ctx.difficulty === 'LEGEND';

  // Danger zone near own goal -> clear/long safety pass immediately under pressure!
  if (ctx.ownGoalDist < 24 && (ctx.isPressured || ctx.distNearestOpp < 6.0)) {
    return {
      action: ctx.ownGoalDist < 16 ? 'CROSS' : 'PASS_SHORT',
      power: ctx.ownGoalDist < 16 ? 0.86 : 0.56,
      aimLateralOffset: ctx.isWideZone ? 0 : (Math.random() < 0.5 ? -0.6 : 0.6),
    };
  }

  // Attacking fullbacks whip dangerous crosses immediately near the corner-byline or high on the wing
  if (ctx.isNearCornerByline) {
    return { action: 'CROSS', power: 0.78, aimLateralOffset: 0 };
  }
  if (isFullback && !ctx.isInOwnHalf && ctx.isWideZone && ctx.distToGoal < 32) {
    if (Math.random() < (0.062 + brain.crossBias * 0.055) * DIFF_IQ_MULT[ctx.difficulty]) {
      return { action: 'CROSS', power: 0.77, aimLateralOffset: 0 };
    }
  }

  // Calm center-back progression into midfield instead of reckless dribbling
  if (!isFullback && ctx.isInOwnHalf && Math.random() < (isLegend ? 0.45 : 0.14)) {
    return {
      action: 'PASS_SHORT',
      power: 0.48,
      aimLateralOffset: (Math.random() - 0.5) * 0.5,
    };
  }

  return evaluatePlayerOnBallDecision(brain, ctx);
}

/** Unified role-aware dispatcher calling the Striker, Midfielder, or Defender AI Brain */
export function evaluateRoleOnBallDecision(
  brain: PlayerAIBrain,
  ctx: RoleOnBallContext,
): AIDecisionResult | null {
  if (ctx.roleGroup === 'FWD') return evaluateStrikerAI(brain, ctx);
  if (ctx.roleGroup === 'MID') return evaluateMidfielderAI(brain, ctx);
  if (ctx.roleGroup === 'DEF') return evaluateDefenderAI(brain, ctx);
  return evaluatePlayerOnBallDecision(brain, ctx);
}

/** Off-ball movement offsets driven by each player's unique archetype & real-world habits */
export function computeArchetypeOffBallOffset(
  style: PlayingStyle,
  ballX: number,
  ballZ: number,
  halfL: number,
  halfW: number,
  attackDir: 1 | -1,
  teamHasBall: boolean,
  _clockSec: number,
  slotIndex: number,
  flankSign?: -1 | 1,
): { dx: number; dz: number; linePushBonus: number } {
  const myFlank: -1 | 1 = flankSign ?? (slotIndex % 2 === 0 ? -1 : 1);
  const ballWide = Math.abs(ballZ) > halfW * 0.25;
  const ballSameFlank = ballWide && Math.sign(ballZ) === myFlank;
  const ballOppositeFlank = ballWide && Math.sign(ballZ) !== myFlank;
  const finalThird = ballX * attackDir > halfL * 0.32;
  if (teamHasBall) {
    switch (style) {
      case 'GOAL_POACHER':
      case 'FOX_IN_BOX': {
        // Hold shoulder between CBs angled slightly away from ball side to open diagonal lane
        const blindSideSign = ballZ >= 0 ? -1 : 1;
        return {
          dx: attackDir * (finalThird ? 4.1 : 3.2),
          dz: blindSideSign * (ballWide ? 2.1 : 1.0) - ballZ * 0.14,
          linePushBonus: 3.6,
        };
      }
      case 'PROLIFIC_WINGER': {
        // Hold own touchline flank in buildup; cut diagonally toward far post/half-space when ball is on opposite wing in final third
        return {
          dx: attackDir * (finalThird ? 4.4 : 2.6),
          dz: finalThird && ballOppositeFlank ? -myFlank * 4.2 : myFlank * (halfW * 0.12),
          linePushBonus: 2.8,
        };
      }
      case 'PLAYMAKER':
        // Float calmly into open half-space pockets away from ball congestion
        return {
          dx: -attackDir * (finalThird ? 1.0 : 2.0),
          dz: -Math.sign(ballZ || myFlank) * 3.2,
          linePushBonus: 0.6,
        };
      case 'HOLE_PLAYER':
        // Surge into the opposite half-space channel when ball is wide or in attacking half
        return {
          dx: attackDir * (ballX * attackDir > -4 ? 4.8 : 2.6),
          dz: (ballSameFlank ? -myFlank : myFlank) * 1.8,
          linePushBonus: 3.2,
        };
      case 'BOX_TO_BOX':
        return {
          dx: attackDir * (ballX * attackDir > 0 ? 3.6 : 1.6),
          dz: myFlank * 1.4,
          linePushBonus: 1.8,
        };
      case 'OFFENSIVE_FB':
        return { dx: attackDir * (ballX * attackDir > -8 ? 4.6 : 1.5), dz: myFlank * 2.0, linePushBonus: 1.6 };
      case 'TARGET_MAN':
        return { dx: attackDir * 2.4, dz: -ballZ * 0.24, linePushBonus: 1.8 };
      case 'ANCHOR_MAN':
        return { dx: -attackDir * 2.8, dz: ballZ * 0.22, linePushBonus: -1.0 };
      default:
        return { dx: 0, dz: 0, linePushBonus: 0 };
    }
  } else {
    // Out of possession: DESTROYER steps out aggressively, BUILD_UP holds calm passing lanes
    switch (style) {
      case 'DESTROYER':
        return { dx: attackDir * 2.6, dz: 0, linePushBonus: 1.5 };
      case 'ANCHOR_MAN':
        return { dx: -attackDir * 1.8, dz: ballZ * 0.26, linePushBonus: -1.0 };
      case 'BUILD_UP':
        return { dx: -attackDir * 0.9, dz: ballZ * 0.16, linePushBonus: -0.5 };
      default:
        return { dx: 0, dz: 0, linePushBonus: 0 };
    }
  }
}

/** Smart Double-Press check: commit a second defender ONLY when ball enters danger or wing isolation */
export function shouldTriggerSmartDoublePress(
  ballDistOwnGoal: number,
  ballAbsZ: number,
  halfW: number,
  isCarrierNearBox: boolean,
  isLegendAI: boolean,
  userHoldingMatchUp: boolean,
): boolean {
  if (userHoldingMatchUp) return true;
  if (isCarrierNearBox && ballDistOwnGoal < 26) return true;
  const trappedOnWing = ballAbsZ > halfW * 0.56 && ballDistOwnGoal < 36;
  if (trappedOnWing) return true;
  return isLegendAI && ballDistOwnGoal < 38;
}

/** Smart AI Offside Trap check: backline steps up together when an opponent striker hovers near line */
export function shouldTriggerSmartOffsideTrap(
  ballX: number,
  ownHalfSign: -1 | 1,
  defenderLineX: number,
  hasOpponentHoveringOnLine: boolean,
  ballIsMovingForwardFast: boolean,
): boolean {
  if (!hasOpponentHoveringOnLine) return false;
  if (ballIsMovingForwardFast) return false; // Never step up when a runner is already breaking on a through-ball!
  const ballInMidOrOpp = ownHalfSign === -1 ? ballX > -6 : ballX < 6;
  const lineHighEnough = ownHalfSign === -1 ? defenderLineX > -24 : defenderLineX < 24;
  return ballInMidOrOpp && lineHighEnough;
}

/* ============================================================================
 * PROFESSIONAL PES-STYLE AI SUBSYSTEMS
 * - Non-cheating Adaptive Difficulty (Beginner -> Legendary)
 * - Natural Human Error Model (composure + fatigue + pressure)
 * - 1v1 Dribbling Defense Intelligence
 * - Game Situation Awareness (score, clock, stamina, danger)
 * - Anti-Ping-Pong Pass Candidate Scorer
 * - Lightweight Radius Spatial Query Helper
 * ============================================================================ */

export type AdaptiveDifficultyTier =
  | 'BEGINNER'
  | 'AMATEUR'
  | 'PROFESSIONAL'
  | 'WORLD_CLASS'
  | 'LEGENDARY';

export interface AdaptiveDifficultyProfile {
  tier: AdaptiveDifficultyTier;
  decisionQuality: number;  // 0.45..0.98 — how often AI picks optimal option
  reactionWindowSec: number; // 0.38..0.06 — natural reaction delay (no instant frame reads!)
  anticipationMult: number; // 0.50..1.00 — reading passes & runs
  humanErrorBase: number;   // 0.24..0.035 — base natural error probability
  markingTightness: number; // 0.55..0.96 — staying goal-side without cheating
  /** Always strictly 1.0 — zero artificial speed cheating at any difficulty! */
  speedCheatMult: 1.0;
}

export const ADAPTIVE_DIFFICULTY_PROFILES: Record<DifficultyLevel, AdaptiveDifficultyProfile> = {
  BEGINNER: {
    tier: 'BEGINNER',
    decisionQuality: 0.48,
    reactionWindowSec: 0.38,
    anticipationMult: 0.52,
    humanErrorBase: 0.24,
    markingTightness: 0.55,
    speedCheatMult: 1.0,
  },
  EASY: {
    tier: 'AMATEUR',
    decisionQuality: 0.62,
    reactionWindowSec: 0.29,
    anticipationMult: 0.66,
    humanErrorBase: 0.17,
    markingTightness: 0.66,
    speedCheatMult: 1.0,
  },
  NORMAL: {
    tier: 'PROFESSIONAL',
    decisionQuality: 0.76,
    reactionWindowSec: 0.20,
    anticipationMult: 0.78,
    humanErrorBase: 0.115,
    markingTightness: 0.78,
    speedCheatMult: 1.0,
  },
  HARD: {
    tier: 'WORLD_CLASS',
    decisionQuality: 0.86,
    reactionWindowSec: 0.13,
    anticipationMult: 0.88,
    humanErrorBase: 0.075,
    markingTightness: 0.87,
    speedCheatMult: 1.0,
  },
  PRO: {
    tier: 'WORLD_CLASS',
    decisionQuality: 0.91,
    reactionWindowSec: 0.09,
    anticipationMult: 0.93,
    humanErrorBase: 0.055,
    markingTightness: 0.91,
    speedCheatMult: 1.0,
  },
  LEGEND: {
    tier: 'LEGENDARY',
    decisionQuality: 0.96,
    reactionWindowSec: 0.06,
    anticipationMult: 0.98,
    humanErrorBase: 0.035,
    markingTightness: 0.95,
    speedCheatMult: 1.0,
  },
};

export interface NaturalErrorResult {
  errorChance: number;     // 0.015..0.48
  aimJitterRad: number;    // 0.01..0.24 rad slight natural pass/shot variance
  hesitationSec: number;   // 0..0.18s brief human beat under tight pressure
}

/**
 * Computes realistic human decision variance from composure, fatigue, and defensive pressure.
 * Guarantees even 99-rated legends make subtle natural mistakes under intense pressure or low stamina.
 */
export function evaluateNaturalHumanError(
  mental: PlayerMentalAttributes,
  staminaPct: number,
  isPressured: boolean,
  difficulty: DifficultyLevel,
): NaturalErrorResult {
  const prof = ADAPTIVE_DIFFICULTY_PROFILES[difficulty];
  const compMiss = (100 - clamp(mental.composure, 40, 99)) / 100; // 0.01..0.60
  const fatigueStress = staminaPct < 45 ? ((45 - Math.max(0, staminaPct)) / 45) * 0.14 : 0;
  const pressStress = isPressured ? 0.065 * (0.65 + compMiss) : 0;
  const errorChance = clamp(
    prof.humanErrorBase + compMiss * 0.14 + fatigueStress + pressStress,
    0.015,
    0.48,
  );
  return {
    errorChance,
    aimJitterRad: clamp(0.012 + errorChance * 0.42, 0.012, 0.24),
    hesitationSec: clamp(isPressured ? (compMiss * 0.12 + fatigueStress * 0.4) : fatigueStress * 0.25, 0, 0.18),
  };
}

export type Duel1v1Response =
  | 'CONTAIN_JOCKEY'
  | 'SHOW_OUTSIDE'
  | 'PRESS_CLOSE'
  | 'STEP_TACKLE'
  | 'BACK_OFF_COVER'
  | 'REQUEST_HELP';

export interface Duel1v1Context {
  distToAttacker: number;
  attackerSpeed: number;
  isAttackerFacingGoal: boolean;
  isAttackerWide: boolean;
  distNearestCoverMate: number;
  distToOwnGoal: number;
  defenderDef: number;
  defenderPac: number;
  defenderMental: PlayerMentalAttributes;
  difficulty: DifficultyLevel;
}

/**
 * 1v1 Dribbling Defense AI:
 * Reads attacker body direction, speed, wing angle, and cover support before committing.
 * Avoids wild lunges when isolated or beaten, funnels dribblers toward the touchline,
 * and times tackles cleanly according to defensive quality & anticipation.
 */
export function evaluate1v1DefenderResponse(ctx: Duel1v1Context): Duel1v1Response {
  const hasCover = ctx.distNearestCoverMate < 8.5;
  const paceDeficit = ctx.attackerSpeed > (ctx.defenderPac / 99) * 9.6;
  const tackleReadiness =
    (ctx.defenderDef / 100) * 0.45 +
    (ctx.defenderMental.anticipation / 100) * 0.30 +
    (ctx.defenderMental.aggression / 100) * 0.25;
  const prof = ADAPTIVE_DIFFICULTY_PROFILES[ctx.difficulty];

  // Beaten / isolated against a fast attacker near box -> drop back & call cover help
  if (!hasCover && paceDeficit && ctx.distToOwnGoal < 28 && ctx.isAttackerFacingGoal && ctx.distToAttacker > 2.4) {
    return 'REQUEST_HELP';
  }

  // Inside clean tackle window with strong read & either cover or close range
  if (
    ctx.distToAttacker <= 1.85 &&
    (tackleReadiness * prof.decisionQuality >= 0.56 || ctx.distToOwnGoal < 14)
  ) {
    return 'STEP_TACKLE';
  }

  // Wide dribbler: steer them out toward the touchline instead of letting them cut inside
  if (ctx.isAttackerWide && ctx.distToAttacker < 5.2 && ctx.distToAttacker > 1.7) {
    return 'SHOW_OUTSIDE';
  }

  // Isolated facing a dangerous dribbler centrally -> back off slightly and hold angle
  if (!hasCover && ctx.distToAttacker < 4.5 && ctx.attackerSpeed > 5.8) {
    return 'BACK_OFF_COVER';
  }

  // High-aggression defender with cover support steps in tightly to win the ball
  if (hasCover && ctx.defenderMental.aggression >= 74 && ctx.distToAttacker < 4.8) {
    return 'PRESS_CLOSE';
  }

  return 'CONTAIN_JOCKEY';
}

export interface GameSituationContext {
  scoreDiff: number;       // ownScore - oppScore
  matchProgress: number;   // 0..1 elapsed fraction
  ballInOwnHalf: boolean;
  staminaAvg: number;      // 0..100
  dangerLevel: number;     // 0..1 opponent threat proximity
}

export interface GameSituationDirectives {
  riskMultiplier: number;   // 0.65..1.45
  tempoUrgency: number;     // 0.72..1.28
  possessionHoldBias: number; // 0..1
  pressingIntensity: number;  // 0.60..1.35
  recommendClearDanger: boolean;
}

/** Adjusts team & individual risk/tempo decisions organically from live match state */
export function evaluateGameSituationBehavior(ctx: GameSituationContext): GameSituationDirectives {
  const isLate = ctx.matchProgress >= 0.72;
  const trailing = ctx.scoreDiff < 0;
  const leading = ctx.scoreDiff > 0;
  const tired = ctx.staminaAvg < 42;

  if (trailing && isLate) {
    return {
      riskMultiplier: 1.42,
      tempoUrgency: 1.26,
      possessionHoldBias: 0.22,
      pressingIntensity: tired ? 1.12 : 1.32,
      recommendClearDanger: false,
    };
  }
  if (leading && isLate) {
    return {
      riskMultiplier: 0.68,
      tempoUrgency: 0.78,
      possessionHoldBias: 0.84,
      pressingIntensity: tired ? 0.68 : 0.82,
      recommendClearDanger: ctx.ballInOwnHalf && ctx.dangerLevel > 0.58,
    };
  }
  return {
    riskMultiplier: trailing ? 1.16 : leading ? 0.88 : 1.0,
    tempoUrgency: trailing ? 1.10 : tired ? 0.86 : 1.0,
    possessionHoldBias: leading ? 0.66 : 0.50,
    pressingIntensity: ctx.dangerLevel > 0.68 ? 1.22 : tired ? 0.82 : 1.0,
    recommendClearDanger: ctx.ballInOwnHalf && ctx.dangerLevel > 0.80,
  };
}

export interface PassCandidateInput {
  candidateId: string;
  dist: number;
  dx: number;
  dz: number;
  attackDir: 1 | -1;
  laneOpen: boolean;
  minOppDistAtReceiver: number;
  roleBonus: number;
  action: 'PASS_SHORT' | 'PASS_THROUGH' | 'SWITCH_PLAY';
  passerMental: PlayerMentalAttributes;
  recentTargetIds: readonly string[];
}

/**
 * Scores a passing option using mental Vision/Teamwork/Decisions, lane safety,
 * forward progression, receiver space, and anti-ping-pong repetition penalty.
 */
export function scorePassCandidateWithMemory(inp: PassCandidateInput): number {
  const visionFactor = inp.passerMental.vision / 100;
  const teamworkFactor = inp.passerMental.teamwork / 100;
  const laneScore = inp.laneOpen ? 13 : -11.5 * (0.8 + inp.passerMental.decisions / 250);
  const spaceScore = Math.min(inp.minOppDistAtReceiver, 10) * (1.25 + visionFactor * 0.45);
  const forwardGain =
    inp.dx *
    inp.attackDir *
    (inp.action === 'PASS_THROUGH' ? 0.58 + visionFactor * 0.18 : inp.action === 'SWITCH_PLAY' ? 0.18 : 0.26);
  const idealDist = inp.action === 'SWITCH_PLAY' ? 26 : inp.action === 'PASS_THROUGH' ? 17 : 11.5;
  const distPenalty = Math.abs(inp.dist - idealDist) * 0.21;

  // Anti-repetition memory penalty prevents robotic A -> B -> A ping-pong passing
  const lastIdx = inp.recentTargetIds.indexOf(inp.candidateId);
  const repetitionPenalty =
    lastIdx === 0 ? 7.5 : lastIdx === 1 ? 3.8 : lastIdx === 2 ? 1.6 : 0;

  return (
    laneScore +
    spaceScore +
    inp.roleBonus * (0.85 + teamworkFactor * 0.30) +
    forwardGain -
    distPenalty -
    repetitionPenalty
  );
}

export interface SpatialEntity {
  id: string;
  x: number;
  z: number;
}

/** Fast zero-dependency radius spatial query to avoid repeated full-array allocations inside AI ticks */
export function queryEntitiesInRadius<T extends SpatialEntity>(
  entities: readonly T[],
  cx: number,
  cz: number,
  radius: number,
  out: T[] = [],
): T[] {
  const r2 = radius * radius;
  out.length = 0;
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    const dx = e.x - cx;
    const dz = e.z - cz;
    if (dx * dx + dz * dz <= r2) {
      out.push(e);
    }
  }
  return out;
}

