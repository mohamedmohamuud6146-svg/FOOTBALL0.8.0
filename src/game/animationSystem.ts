import type { PlayerRig } from './models';
import type { LocomotionGait, TurnManeuverType } from './movementPhysics';
import { SKILL_MOVE_SPECS, type DribblingMode, type ProSkillMoveId, type SkillPhase } from './dribblingEngine';
import { sampleGoalkeeperSavePose } from './goalkeeperSaveAnimations';
import {
  DRIBBLE_SKILL_LIBRARY,
  mapAnimationStateToDribbleSkillId,
  sampleDribbleSkillPose,
} from './dribbleSkillAnimations';

export type AnimationStateId =
  // IDLE (6)
  | 'IDLE_BREATHE'
  | 'IDLE_READY'
  | 'IDLE_FATIGUED'
  | 'IDLE_TACTICAL_SCAN'
  | 'IDLE_PROTECT_BALL'
  | 'IDLE_LOOK_AROUND'
  // RUNNING & LOCOMOTION (14)
  | 'LOCO_WALK'
  | 'LOCO_JOG'
  | 'LOCO_RUN'
  | 'LOCO_SPRINT'
  | 'LOCO_BACKWARD'
  | 'LOCO_STRAFE_LEFT'
  | 'LOCO_STRAFE_RIGHT'
  | 'LOCO_SIDE_STEP_LEFT'
  | 'LOCO_SIDE_STEP_RIGHT'
  | 'LOCO_EXPLOSIVE_START'
  | 'LOCO_START_STEP'
  | 'LOCO_DECEL_BRAKE'
  | 'LOCO_SUDDEN_STOP'
  | 'LOCO_STOP_START_TRANS'
  | 'LOCO_DIAGONAL_RUN'
  | 'LOCO_CURVED_RUN'
  | 'LOCO_SPRINT_RECOVERY'
  // TURNING (7)
  | 'TURN_45'
  | 'TURN_90'
  | 'TURN_180'
  | 'TURN_360'
  | 'PIVOT_SHARP'
  | 'TURN_SLOW'
  | 'TURN_SHARP'
  // BALL CONTROL & RECEPTION (22)
  | 'CTRL_FIRST_TOUCH'
  | 'CTRL_FIRST_TOUCH_TURN'
  | 'CTRL_FIRST_TOUCH_FWD'
  | 'CTRL_FIRST_TOUCH_SIDE'
  | 'CTRL_FIRST_TOUCH_BACK'
  | 'CTRL_FIRST_TOUCH_PRESSURE'
  | 'CTRL_FOOT_TO_FOOT'
  | 'CTRL_RECEIVE_GROUND'
  | 'CTRL_RECEIVE_MOVING'
  | 'CTRL_RECEIVE_AIR'
  | 'CTRL_CUSHION'
  | 'CTRL_TRAP'
  | 'CTRL_TRAP_HIGH'
  | 'CTRL_TRAP_BOUNCE'
  | 'CTRL_TOUCH_LEFT'
  | 'CTRL_TOUCH_RIGHT'
  | 'CTRL_SHIELD_BALL'
  | 'CTRL_CHEST'
  | 'CTRL_THIGH'
  | 'CTRL_HEAD_CONTROL'
  | 'CTRL_INSIDE_FOOT'
  | 'CTRL_OUTSIDE_FOOT'
  // PASSING (19)
  | 'PASS_SHORT'
  | 'PASS_LONG'
  | 'PASS_THROUGH'
  | 'PASS_LOFTED'
  | 'PASS_DRIVEN'
  | 'PASS_ONE_TOUCH'
  | 'PASS_TWO_TOUCH'
  | 'PASS_FIRST_TIME'
  | 'PASS_FIRST_TIME_THROUGH'
  | 'PASS_LOB'
  | 'PASS_BACKHEEL'
  | 'PASS_OUTSIDE_FOOT'
  | 'PASS_CROSS'
  | 'PASS_LOW_CROSS'
  | 'PASS_HIGH_CROSS'
  | 'PASS_EARLY_CROSS'
  | 'PASS_DIAGONAL'
  | 'PASS_UNDER_PRESSURE'
  | 'PASS_WEAK_FOOT'
  | 'PASS_NO_LOOK'
  | 'PASS_EMERGENCY'
  | 'PASS_CUTBACK'
  // SHOOTING (22)
  | 'SHOOT_WINDUP'
  | 'SHOOT_GROUND'
  | 'SHOOT_POWER'
  | 'SHOOT_FINESSE'
  | 'SHOOT_CURLED'
  | 'SHOOT_KNUCKLE'
  | 'SHOOT_LOW_DRIVEN'
  | 'SHOOT_PLACED'
  | 'SHOOT_TOE_POKE'
  | 'SHOOT_CHIP'
  | 'SHOOT_VOLLEY'
  | 'SHOOT_HALF_VOLLEY'
  | 'SHOOT_FIRST_TIME'
  | 'SHOOT_LONG_RANGE'
  | 'SHOOT_WEAK_FOOT'
  | 'SHOOT_RUNNING'
  | 'SHOOT_OFF_BALANCE'
  | 'SHOOT_BICYCLE'
  | 'SHOOT_SCISSOR'
  | 'SHOOT_SLIDING'
  | 'SHOOT_HEADER'
  | 'SHOOT_DIVING_HEADER'
  // DEFENDING & CONTACT (21)
  | 'DEF_STANCE'
  | 'DEF_JOCKEY'
  | 'DEF_SIDE_SHUFFLE'
  | 'DEF_BACKPEDAL'
  | 'DEF_TRACK_ATTACKER'
  | 'DEF_STANDING_TACKLE'
  | 'DEF_RUNNING_TACKLE'
  | 'DEF_SLIDE_TACKLE'
  | 'DEF_TOE_POKE'
  | 'DEF_INTERCEPT'
  | 'DEF_BLOCK_SHOT'
  | 'DEF_BLOCK_PASS'
  | 'DEF_JUMP_BLOCK'
  | 'DEF_CLEARANCE'
  | 'DEF_HEADER'
  | 'DEF_EMERGENCY_RECOVERY'
  | 'DEF_SHOULDER_CHALLENGE'
  | 'DEF_JOSTLE'
  | 'DEF_PUSH_CONTACT'
  | 'CONTACT_MIDAIR'
  | 'CONTACT_RECOVER_BALANCE'
  // DRIBBLING (28)
  | 'DRIB_NORMAL'
  | 'DRIB_CLOSE'
  | 'DRIB_SPRINT'
  | 'DRIB_AGILE'
  | 'DRIB_LEFT_FOOT'
  | 'DRIB_RIGHT_FOOT'
  | 'DRIB_ALT_TOUCH'
  | 'DRIB_INSIDE_TOUCH'
  | 'DRIB_OUTSIDE_TOUCH'
  | 'DRIB_SLOW_CONTROL'
  | 'DRIB_LONG_TOUCH'
  | 'DRIB_TURN_WITH_BALL'
  | 'DRIB_DOUBLE_TOUCH'
  | 'DRIB_BALL_ROLL'
  | 'DRIB_STEPOVER'
  | 'DRIB_ROULETTE'
  | 'DRIB_ELASTICO'
  | 'DRIB_RAINBOW_FLICK'
  | 'DRIB_DRAG_BACK'
  | 'DRIB_CRUYFF_TURN'
  | 'DRIB_BODY_FEINT'
  | 'DRIB_SHOULDER_FEINT'
  | 'DRIB_LA_CROQUETA'
  | 'DRIB_STOP_AND_GO'
  | 'DRIB_SUDDEN_ACCEL'
  | 'DRIB_ONE_ON_ONE'
  | 'DRIB_SKILL_EXEC'
  | 'DRIB_FUMBLE'
  // FALLING & RECOVERY (8)
  | 'FALL_LOSE_BALANCE'
  | 'FALL_STUMBLE'
  | 'FALL_BACKWARD'
  | 'FALL_FORWARD'
  | 'FALL_SIDE'
  | 'FALL_LANDING'
  | 'FALL_GET_UP'
  | 'FALL_STAGGER'
  // AERIAL (7)
  | 'AIR_JUMP'
  | 'AIR_RUNNING_JUMP'
  | 'AIR_STANDING_JUMP'
  | 'AIR_DUEL_SHOULDER'
  | 'AIR_LANDING'
  | 'AIR_LANDING_RECOVERY'
  | 'AIR_LOSE_BALANCE'
  // GOALKEEPER (33)
  | 'GK_IDLE'
  | 'GK_READY'
  | 'GK_POS_ADJUST'
  | 'GK_SIDE_STEP'
  | 'GK_FORWARD_MOVE'
  | 'GK_STEP_SHUFFLE'
  | 'GK_DIVE_LEFT'
  | 'GK_DIVE_RIGHT'
  | 'GK_DIVE_HIGH'
  | 'GK_DIVE_LOW'
  | 'GK_SAVE_ONE_HAND'
  | 'GK_SAVE_TWO_HAND'
  | 'GK_PUNCH'
  | 'GK_PARRY'
  | 'GK_DEFLECTION'
  | 'GK_CATCH'
  | 'GK_CATCH_LOW'
  | 'GK_CROSS_CLAIM'
  | 'GK_JUMP_CATCH'
  | 'GK_CLOSE_REACTION'
  | 'GK_ONE_ON_ONE'
  | 'GK_RUSH_SPREAD'
  | 'GK_REBOUND_RECOVERY'
  | 'GK_GOAL_KICK'
  | 'GK_THROW_PUNT'
  | 'GK_THROW_DIST'
  | 'GK_GET_UP'
  | 'GK_TOP_CORNER_FLY'
  | 'GK_FULL_EXTENSION_SAVE'
  | 'GK_PENALTY_SAVE'
  | 'GK_DOUBLE_REFLEX'
  | 'GK_SPLIT_BLOCK'
  | 'GK_CHEST_SCOOP'
  // REFEREE (12)
  | 'REF_RUN'
  | 'REF_WALK'
  | 'REF_WHISTLE'
  | 'REF_YELLOW_CARD'
  | 'REF_RED_CARD'
  | 'REF_ADVANTAGE'
  | 'REF_FOUL'
  | 'REF_PENALTY'
  | 'REF_OFFSIDE'
  | 'REF_GOAL'
  | 'REF_CORNER'
  | 'REF_FREE_KICK'
  // CELEBRATIONS & REACTIONS (19)
  | 'CELEB_RUN'
  | 'CELEB_SLIDE'
  | 'CELEB_KNEE_SLIDE'
  | 'CELEB_ARMS_RAISED'
  | 'CELEB_POINT_CROWD'
  | 'CELEB_TEAM'
  | 'CELEB_HUG'
  | 'CELEB_GROUP'
  | 'REACT_DISAPPOINTED'
  | 'REACT_ANGRY'
  | 'REACT_FRUSTRATION'
  | 'REACT_MISSED_CHANCE'
  | 'REACT_ENCOURAGE'
  | 'REACT_FATIGUE'
  | 'REACT_INJURY'
  | 'REACT_SUB'
  | 'REACT_VICTORY'
  | 'REACT_DEFEAT'
  // OTHER (5)
  | 'OTHER_THROW_IN'
  | 'OTHER_SET_PIECE'
  | 'OTHER_CELEBRATION'
  | 'OTHER_COMPLAINT'
  | 'OTHER_TACTICAL_GESTURE';

export const ALL_ANIMATION_STATES: readonly AnimationStateId[] = [
  'IDLE_BREATHE', 'IDLE_READY', 'IDLE_FATIGUED', 'IDLE_TACTICAL_SCAN', 'IDLE_PROTECT_BALL', 'IDLE_LOOK_AROUND',
  'LOCO_WALK', 'LOCO_JOG', 'LOCO_RUN', 'LOCO_SPRINT', 'LOCO_BACKWARD', 'LOCO_STRAFE_LEFT', 'LOCO_STRAFE_RIGHT',
  'LOCO_SIDE_STEP_LEFT', 'LOCO_SIDE_STEP_RIGHT', 'LOCO_EXPLOSIVE_START', 'LOCO_START_STEP', 'LOCO_DECEL_BRAKE', 'LOCO_SUDDEN_STOP', 'LOCO_STOP_START_TRANS',
  'LOCO_DIAGONAL_RUN', 'LOCO_CURVED_RUN', 'LOCO_SPRINT_RECOVERY',
  'TURN_45', 'TURN_90', 'TURN_180', 'TURN_360', 'PIVOT_SHARP', 'TURN_SLOW', 'TURN_SHARP',
  'CTRL_FIRST_TOUCH', 'CTRL_FIRST_TOUCH_TURN', 'CTRL_FIRST_TOUCH_FWD', 'CTRL_FIRST_TOUCH_SIDE', 'CTRL_FIRST_TOUCH_BACK', 'CTRL_FIRST_TOUCH_PRESSURE', 'CTRL_FOOT_TO_FOOT',
  'CTRL_RECEIVE_GROUND', 'CTRL_RECEIVE_MOVING', 'CTRL_RECEIVE_AIR', 'CTRL_CUSHION',
  'CTRL_TRAP', 'CTRL_TRAP_HIGH', 'CTRL_TRAP_BOUNCE', 'CTRL_TOUCH_LEFT', 'CTRL_TOUCH_RIGHT', 'CTRL_SHIELD_BALL',
  'CTRL_CHEST', 'CTRL_THIGH', 'CTRL_HEAD_CONTROL', 'CTRL_INSIDE_FOOT', 'CTRL_OUTSIDE_FOOT',
  'PASS_SHORT', 'PASS_LONG', 'PASS_THROUGH', 'PASS_LOFTED', 'PASS_DRIVEN', 'PASS_ONE_TOUCH', 'PASS_TWO_TOUCH', 'PASS_FIRST_TIME',
  'PASS_FIRST_TIME_THROUGH', 'PASS_LOB', 'PASS_BACKHEEL', 'PASS_OUTSIDE_FOOT', 'PASS_CROSS', 'PASS_LOW_CROSS', 'PASS_HIGH_CROSS', 'PASS_EARLY_CROSS',
  'PASS_DIAGONAL', 'PASS_UNDER_PRESSURE', 'PASS_WEAK_FOOT', 'PASS_NO_LOOK', 'PASS_EMERGENCY', 'PASS_CUTBACK',
  'SHOOT_WINDUP', 'SHOOT_GROUND', 'SHOOT_POWER', 'SHOOT_FINESSE', 'SHOOT_CURLED', 'SHOOT_KNUCKLE', 'SHOOT_LOW_DRIVEN',
  'SHOOT_PLACED', 'SHOOT_TOE_POKE', 'SHOOT_CHIP', 'SHOOT_VOLLEY', 'SHOOT_HALF_VOLLEY', 'SHOOT_FIRST_TIME', 'SHOOT_LONG_RANGE', 'SHOOT_WEAK_FOOT', 'SHOOT_RUNNING', 'SHOOT_OFF_BALANCE',
  'SHOOT_BICYCLE', 'SHOOT_SCISSOR', 'SHOOT_SLIDING', 'SHOOT_HEADER', 'SHOOT_DIVING_HEADER',
  'DEF_STANCE', 'DEF_JOCKEY', 'DEF_SIDE_SHUFFLE', 'DEF_BACKPEDAL', 'DEF_TRACK_ATTACKER', 'DEF_STANDING_TACKLE', 'DEF_RUNNING_TACKLE',
  'DEF_SLIDE_TACKLE', 'DEF_TOE_POKE', 'DEF_INTERCEPT', 'DEF_BLOCK_SHOT', 'DEF_BLOCK_PASS', 'DEF_JUMP_BLOCK', 'DEF_CLEARANCE',
  'DEF_HEADER', 'DEF_EMERGENCY_RECOVERY', 'DEF_SHOULDER_CHALLENGE', 'DEF_JOSTLE', 'DEF_PUSH_CONTACT', 'CONTACT_MIDAIR', 'CONTACT_RECOVER_BALANCE',
  'DRIB_NORMAL', 'DRIB_CLOSE', 'DRIB_SPRINT', 'DRIB_AGILE', 'DRIB_LEFT_FOOT', 'DRIB_RIGHT_FOOT', 'DRIB_ALT_TOUCH',
  'DRIB_INSIDE_TOUCH', 'DRIB_OUTSIDE_TOUCH', 'DRIB_SLOW_CONTROL', 'DRIB_LONG_TOUCH', 'DRIB_TURN_WITH_BALL',
  'DRIB_DOUBLE_TOUCH', 'DRIB_BALL_ROLL', 'DRIB_STEPOVER', 'DRIB_ROULETTE', 'DRIB_ELASTICO',
  'DRIB_RAINBOW_FLICK', 'DRIB_DRAG_BACK', 'DRIB_CRUYFF_TURN', 'DRIB_BODY_FEINT',
  'DRIB_SHOULDER_FEINT', 'DRIB_LA_CROQUETA', 'DRIB_STOP_AND_GO', 'DRIB_SUDDEN_ACCEL', 'DRIB_ONE_ON_ONE',
  'DRIB_SKILL_EXEC', 'DRIB_FUMBLE',
  'FALL_LOSE_BALANCE', 'FALL_STUMBLE', 'FALL_BACKWARD', 'FALL_FORWARD', 'FALL_SIDE', 'FALL_LANDING', 'FALL_GET_UP', 'FALL_STAGGER',
  'AIR_JUMP', 'AIR_RUNNING_JUMP', 'AIR_STANDING_JUMP', 'AIR_DUEL_SHOULDER', 'AIR_LANDING', 'AIR_LANDING_RECOVERY', 'AIR_LOSE_BALANCE',
  'GK_IDLE', 'GK_READY', 'GK_POS_ADJUST', 'GK_SIDE_STEP', 'GK_FORWARD_MOVE', 'GK_STEP_SHUFFLE',
  'GK_DIVE_LEFT', 'GK_DIVE_RIGHT', 'GK_DIVE_HIGH', 'GK_DIVE_LOW', 'GK_SAVE_ONE_HAND', 'GK_SAVE_TWO_HAND',
  'GK_PUNCH', 'GK_PARRY', 'GK_DEFLECTION', 'GK_CATCH', 'GK_CATCH_LOW', 'GK_CROSS_CLAIM', 'GK_JUMP_CATCH',
  'GK_CLOSE_REACTION', 'GK_ONE_ON_ONE', 'GK_RUSH_SPREAD', 'GK_REBOUND_RECOVERY', 'GK_GOAL_KICK', 'GK_THROW_PUNT', 'GK_THROW_DIST', 'GK_GET_UP',
  'GK_TOP_CORNER_FLY', 'GK_FULL_EXTENSION_SAVE', 'GK_PENALTY_SAVE', 'GK_DOUBLE_REFLEX', 'GK_SPLIT_BLOCK', 'GK_CHEST_SCOOP',
  'REF_RUN', 'REF_WALK', 'REF_WHISTLE', 'REF_YELLOW_CARD', 'REF_RED_CARD', 'REF_ADVANTAGE',
  'REF_FOUL', 'REF_PENALTY', 'REF_OFFSIDE', 'REF_GOAL', 'REF_CORNER', 'REF_FREE_KICK',
  'CELEB_RUN', 'CELEB_SLIDE', 'CELEB_KNEE_SLIDE', 'CELEB_ARMS_RAISED', 'CELEB_POINT_CROWD', 'CELEB_TEAM', 'CELEB_HUG', 'CELEB_GROUP',
  'REACT_DISAPPOINTED', 'REACT_ANGRY', 'REACT_FRUSTRATION', 'REACT_MISSED_CHANCE', 'REACT_ENCOURAGE', 'REACT_FATIGUE', 'REACT_INJURY', 'REACT_SUB', 'REACT_VICTORY', 'REACT_DEFEAT',
  'OTHER_THROW_IN', 'OTHER_SET_PIECE', 'OTHER_CELEBRATION', 'OTHER_COMPLAINT', 'OTHER_TACTICAL_GESTURE',
];

export interface RigPose {
  bodyY: number;
  bodyRotX: number;
  bodyRotY: number;
  bodyRotZ: number;
  torsoRotX: number;
  torsoRotY: number;
  torsoRotZ: number;
  headRotX: number;
  headRotY: number;
  leftArmRotX: number;
  leftArmRotZ: number;
  rightArmRotX: number;
  rightArmRotZ: number;
  leftForearmRotX: number;
  rightForearmRotX: number;
  leftLegRotX: number;
  leftLegRotZ: number;
  rightLegRotX: number;
  rightLegRotZ: number;
  leftShinRotX: number;
  rightShinRotX: number;
}

export function createNeutralPose(): RigPose {
  return {
    bodyY: 0,
    bodyRotX: 0,
    bodyRotY: 0,
    bodyRotZ: 0,
    torsoRotX: 0.04,
    torsoRotY: 0,
    torsoRotZ: 0,
    headRotX: 0,
    headRotY: 0,
    leftArmRotX: 0.08,
    leftArmRotZ: 0.04,
    rightArmRotX: -0.08,
    rightArmRotZ: -0.04,
    leftForearmRotX: -0.2,
    rightForearmRotX: -0.2,
    leftLegRotX: -0.04,
    leftLegRotZ: 0,
    rightLegRotX: 0.04,
    rightLegRotZ: 0,
    leftShinRotX: 0.08,
    rightShinRotX: 0.08,
  };
}

export interface AnimationContext {
  isGK: boolean;
  gkAnim: string;
  gkAnimTimer: number;
  diveTimer: number;
  diveDir: number;
  isThrowing: boolean;
  isCelebrating: boolean;
  acrobaticKind: 'NONE' | 'BICYCLE' | 'VOLLEY' | 'DIVING_HEADER';
  bicycleTimer: number;
  headerTimer: number;
  slideTimer: number;
  standingTackleTimer: number;
  fallTimer: number;
  fallKind: 'NONE' | 'BACKWARD' | 'FORWARD' | 'SIDE';
  recoveryTimer: number;
  staggerTimer: number;
  contactLeanTimer: number;
  contactLeanDir: number;
  blitzAnimTimer: number;
  crossAnimTimer: number;
  doubleTouchTimer: number;
  kickAnimTimer: number;
  kickFoot: 1 | -1;
  actionAnimState: AnimationStateId | null;
  actionAnimTimer: number;
  controlTouchAnim: AnimationStateId | null;
  controlTouchTimer: number;
  skillTimer: number;
  skillType: string;
  proSkillId?: ProSkillMoveId;
  skillPhase?: SkillPhase;
  isChargingShot: boolean;
  chargePower: number;
  hasBall: boolean;
  dribbleMode: DribblingMode;
  gait: LocomotionGait;
  turnType: TurnManeuverType;
  speed: number;
  sprintSpeed: number;
  stamina: number;
  leanPitch: number;
  leanBank: number;
  stridePhase: number;
  raiseHand: boolean;
  nearOppThreat: boolean;
  clockSec: number;
  slotIndex: number;
  /** Optional biomechanics style modifier derived from player attributes & body type */
  style?: PlayerAnimStyle;
  /** Optional alternate dribbling foot for left/right/alternating ball touches */
  dribbleFoot?: 1 | -1;
  /** Optional foot contact surface while carrying the ball */
  dribbleSurface?: 'INSIDE' | 'OUTSIDE' | 'INSTEP';
}

export interface PlayerAnimStyle {
  archetype: 'SPEEDSTER' | 'POWERHOUSE' | 'TECHNICAL' | 'BALANCED';
  strideScale: number; // 0.85..1.20
  leanScale: number; // 0.80..1.30
  armFlare: number; // 0.04..0.28
  kneeLift: number; // 0.85..1.25
  cadenceScale: number; // 0.88..1.22
  skillTempoScale: number; // 0.82..1.30
  tightControlBias: number; // 0..1
  weakFootFluidity: number; // 0.65..1.0
  fatigueHeave: number; // 0..1
}

export function fillPlayerAnimStyle(
  params: {
    heightCm: number;
    pac: number;
    acc: number;
    phy: number;
    dri: number;
    stamina: number;
    weakFoot?: number;
    styleTag?: string;
  },
  out: PlayerAnimStyle,
): PlayerAnimStyle {
  const hNorm = clamp((params.heightCm - 168) / 28, 0, 1);
  const pacN = clamp((params.pac - 50) / 50, 0, 1);
  const accN = clamp((params.acc - 50) / 50, 0, 1);
  const phyN = clamp((params.phy - 50) / 50, 0, 1);
  const driN = clamp((params.dri - 50) / 50, 0, 1);
  const fatN = clamp(1 - params.stamina / 100, 0, 1);

  let archetype: PlayerAnimStyle['archetype'] = 'BALANCED';
  if (driN >= 0.72 && driN >= phyN + 0.08) archetype = 'TECHNICAL';
  else if (pacN >= 0.74 && accN >= 0.70) archetype = 'SPEEDSTER';
  else if (phyN >= 0.70 || hNorm >= 0.74) archetype = 'POWERHOUSE';

  out.archetype = archetype;
  out.strideScale = 0.90 + hNorm * 0.16 + pacN * 0.12 - (archetype === 'TECHNICAL' ? 0.05 : 0);
  out.leanScale = archetype === 'SPEEDSTER' ? 1.24 : archetype === 'POWERHOUSE' ? 0.92 : archetype === 'TECHNICAL' ? 1.06 : 1.0;
  out.armFlare = archetype === 'POWERHOUSE' ? 0.24 : archetype === 'TECHNICAL' ? 0.16 : 0.08 + (1 - hNorm) * 0.06;
  out.kneeLift = archetype === 'SPEEDSTER' ? 1.20 : archetype === 'POWERHOUSE' ? 0.94 : 1.04;
  out.cadenceScale = 0.92 + accN * 0.20 + (archetype === 'TECHNICAL' ? 0.08 : 0) - hNorm * 0.08 - fatN * 0.10;
  out.skillTempoScale = 0.85 + driN * 0.36 + accN * 0.10 - fatN * 0.14;
  out.tightControlBias = driN;
  out.weakFootFluidity = clamp(params.weakFoot ?? 0.82, 0.65, 1.0);
  out.fatigueHeave = fatN;
  return out;
}

export function derivePlayerAnimStyle(params: {
  heightCm: number;
  pac: number;
  acc: number;
  phy: number;
  dri: number;
  stamina: number;
  weakFoot?: number;
  styleTag?: string;
}): PlayerAnimStyle {
  return fillPlayerAnimStyle(params, {
    archetype: 'BALANCED',
    strideScale: 1,
    leanScale: 1,
    armFlare: 0.1,
    kneeLift: 1,
    cadenceScale: 1,
    skillTempoScale: 1,
    tightControlBias: 0.5,
    weakFootFluidity: 0.82,
    fatigueHeave: 0,
  });
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Exact PlayerRig leg kinematics foot-plant height solver calibrated to models.ts:
 * `hipY = 0.945`, `thighLen = 0.455`, `shinLen = 0.471` -> boot sole rests cleanly at y >= 0.
 * Computes the lowest boot sole depth so grounded poses neither float nor clip beneath the turf!
 */
export function solveFootPlacementY(pose: RigPose): number {
  const HIP_Y = 0.945;
  const THIGH = 0.455;
  const SHIN = 0.471;

  const leftFootY =
    HIP_Y -
    THIGH * Math.cos(pose.leftLegRotX) * Math.cos(pose.leftLegRotZ) -
    SHIN * Math.cos(pose.leftLegRotX + pose.leftShinRotX) * Math.cos(pose.leftLegRotZ);

  const rightFootY =
    HIP_Y -
    THIGH * Math.cos(pose.rightLegRotX) * Math.cos(pose.rightLegRotZ) -
    SHIN * Math.cos(pose.rightLegRotX + pose.rightShinRotX) * Math.cos(pose.rightLegRotZ);

  const lowestFoot = Math.min(leftFootY, rightFootY);
  // Shift pelvis vertically to keep lowest planted boot resting accurately on grass
  return clamp(-lowestFoot + 0.012, -0.38, 0.24);
}

/**
 * Priority-ordered unified Animation State Resolver covering all football phases.
 */
export function evaluateAnimationState(ctx: AnimationContext): AnimationStateId {
  if (ctx.isThrowing) return 'OTHER_THROW_IN';
  if (ctx.isCelebrating) return 'OTHER_CELEBRATION';

  if (ctx.bicycleTimer > 0) {
    if (ctx.acrobaticKind === 'DIVING_HEADER') return 'SHOOT_DIVING_HEADER';
    if (ctx.acrobaticKind === 'VOLLEY') {
      return ctx.actionAnimState === 'SHOOT_SCISSOR' ? 'SHOOT_SCISSOR' : 'SHOOT_VOLLEY';
    }
    return 'SHOOT_BICYCLE';
  }
  if (ctx.headerTimer > 0) return ctx.actionAnimState === 'DEF_HEADER' ? 'DEF_HEADER' : 'SHOOT_HEADER';

  if (ctx.fallTimer > 0) {
    if (ctx.fallTimer < 0.16) return 'FALL_LANDING';
    if (ctx.fallKind === 'BACKWARD') return 'FALL_BACKWARD';
    if (ctx.fallKind === 'FORWARD') return 'FALL_FORWARD';
    return 'FALL_SIDE';
  }
  if (ctx.recoveryTimer > 0) return 'FALL_GET_UP';
  if (ctx.staggerTimer > 0) return 'FALL_STAGGER';

  if (ctx.isGK) {
    if (ctx.diveTimer > 0) {
      if (ctx.gkAnim === 'TOP_CORNER_FLY') return 'GK_TOP_CORNER_FLY';
      if (ctx.gkAnim === 'FULL_EXTENSION_SAVE') return 'GK_FULL_EXTENSION_SAVE';
      if (ctx.gkAnim === 'PENALTY_SAVE') return 'GK_PENALTY_SAVE';
      if (ctx.gkAnim === 'DOUBLE_REFLEX') return 'GK_DOUBLE_REFLEX';
      if (ctx.gkAnim === 'SPLIT_BLOCK') return 'GK_SPLIT_BLOCK';
      if (ctx.gkAnim === 'CHEST_SCOOP') return 'GK_CHEST_SCOOP';
      if (ctx.gkAnim === 'PUNCH') return 'GK_PUNCH';
      if (ctx.gkAnim === 'PARRY') return 'GK_PARRY';
      if (ctx.gkAnim === 'DEFLECTION') return 'GK_DEFLECTION';
      if (ctx.gkAnim === 'SAVE_ONE_HAND') return 'GK_SAVE_ONE_HAND';
      if (ctx.gkAnim === 'SAVE_TWO_HAND') return 'GK_SAVE_TWO_HAND';
      if (ctx.gkAnim === 'DIVE_LEFT') return 'GK_DIVE_LEFT';
      if (ctx.gkAnim === 'DIVE_RIGHT') return 'GK_DIVE_RIGHT';
      if (ctx.gkAnim === 'CLOSE_REACTION') return 'GK_CLOSE_REACTION';
      return ctx.gkAnim === 'DIVE_LOW' ? 'GK_DIVE_LOW' : 'GK_DIVE_HIGH';
    }
    if (ctx.gkAnim === 'GET_UP') return 'GK_GET_UP';
    if (ctx.gkAnim === 'REBOUND_RECOVERY') return 'GK_REBOUND_RECOVERY';
    if (ctx.gkAnim === 'SPLIT_BLOCK') return 'GK_SPLIT_BLOCK';
    if (ctx.gkAnim === 'CHEST_SCOOP') return 'GK_CHEST_SCOOP';
    if (ctx.gkAnim === 'CROSS_CLAIM') return 'GK_CROSS_CLAIM';
    if (ctx.gkAnim === 'JUMP_CATCH') return 'GK_JUMP_CATCH';
    if (ctx.gkAnim === 'ONE_ON_ONE') return 'GK_ONE_ON_ONE';
    if (ctx.gkAnim === 'RUSH_SPREAD') return 'GK_RUSH_SPREAD';
    if (ctx.gkAnim === 'CATCH_LOW') return 'GK_CATCH_LOW';
    if (ctx.gkAnim === 'CATCH') return 'GK_CATCH';
    if (ctx.gkAnim === 'GOAL_KICK') return 'GK_GOAL_KICK';
    if (ctx.gkAnim === 'THROW_DIST') return 'GK_THROW_DIST';
    if (ctx.gkAnim === 'PUNT') return 'GK_THROW_PUNT';
    if (ctx.gkAnim === 'POS_ADJUST') return 'GK_POS_ADJUST';
    if (ctx.gkAnim === 'SIDE_STEP') return 'GK_SIDE_STEP';
    if (ctx.gkAnim === 'FORWARD_MOVE') return 'GK_FORWARD_MOVE';
    if (ctx.gkAnim === 'READY') return ctx.speed > 1.2 ? 'GK_STEP_SHUFFLE' : 'GK_READY';
    return ctx.speed > 1.2 ? 'GK_STEP_SHUFFLE' : 'GK_IDLE';
  }

  if (ctx.slideTimer > 0) return 'DEF_SLIDE_TACKLE';
  if (ctx.standingTackleTimer > 0) return ctx.speed > 5.8 ? 'DEF_RUNNING_TACKLE' : 'DEF_STANDING_TACKLE';
  if (ctx.contactLeanTimer > 0) return 'DEF_PUSH_CONTACT';

  if (ctx.blitzAnimTimer > 0) return 'SHOOT_FINESSE';
  if (ctx.crossAnimTimer > 0 && !(ctx.actionAnimTimer > 0 && ctx.actionAnimState?.startsWith('PASS_'))) return 'PASS_CROSS';
  if (ctx.isChargingShot) return 'SHOOT_WINDUP';

  if (ctx.actionAnimTimer > 0 && ctx.actionAnimState) {
    return ctx.actionAnimState;
  }
  if (ctx.kickAnimTimer > 0) {
    return 'SHOOT_GROUND';
  }

  if (ctx.doubleTouchTimer > 0 || (ctx.skillTimer > 0 && ctx.skillType !== 'NONE')) {
    if (ctx.doubleTouchTimer > 0 || ctx.skillType === 'DOUBLE_TOUCH') {
      return 'DRIB_DOUBLE_TOUCH';
    }
    if (ctx.skillType === 'LA_CROQUETA') return 'DRIB_LA_CROQUETA';
    if (ctx.skillType === 'STOP_AND_GO') return 'DRIB_STOP_AND_GO';
    if (ctx.skillType === 'SHOULDER_DROP') return 'DRIB_SHOULDER_FEINT';
    return 'DRIB_SKILL_EXEC';
  }

  if (ctx.controlTouchTimer > 0 && ctx.controlTouchAnim) {
    return ctx.controlTouchAnim;
  }

  // Locomotion & Turning & Context Dribbling / Defending
  if (ctx.turnType === 'TURN_360') return 'TURN_360';
  if (ctx.turnType === 'TURN_180') return 'TURN_180';
  if (ctx.turnType === 'TURN_SLOW') return 'TURN_SLOW';
  if (ctx.turnType === 'TURN_SHARP') return 'TURN_SHARP';
  if (ctx.turnType === 'TURN_90' && ctx.speed > 2.0) return 'TURN_90';
  if (ctx.turnType === 'TURN_45' && ctx.speed > 4.2) return 'TURN_45';

  if (ctx.gait === 'STOPPING') return ctx.speed > 4.2 ? 'LOCO_DECEL_BRAKE' : 'LOCO_SUDDEN_STOP';
  if (ctx.gait === 'JOCKEY') {
    if (ctx.speed > 3.6) return 'DEF_TRACK_ATTACKER';
    return ctx.speed > 0.45 ? 'DEF_JOCKEY' : 'DEF_STANCE';
  }
  if (ctx.gait === 'BACKWARD') return ctx.nearOppThreat ? 'DEF_BACKPEDAL' : 'LOCO_BACKWARD';
  if (ctx.gait === 'STRAFE_LEFT') {
    if (ctx.nearOppThreat) return 'DEF_SIDE_SHUFFLE';
    return ctx.speed < 2.2 ? 'LOCO_SIDE_STEP_LEFT' : 'LOCO_STRAFE_LEFT';
  }
  if (ctx.gait === 'STRAFE_RIGHT') {
    if (ctx.nearOppThreat) return 'DEF_SIDE_SHUFFLE';
    return ctx.speed < 2.2 ? 'LOCO_SIDE_STEP_RIGHT' : 'LOCO_STRAFE_RIGHT';
  }

  if (ctx.hasBall) {
    if (ctx.dribbleMode === 'PROTECTIVE_SHIELD') return 'CTRL_SHIELD_BALL';
    if (ctx.dribbleMode === 'FIRST_TOUCH_DRIBBLE') return 'DRIB_ALT_TOUCH';
    if (ctx.gait === 'EXPLOSIVE_ACCEL') return 'DRIB_SUDDEN_ACCEL';
    if (ctx.nearOppThreat && ctx.speed > 1.0 && ctx.speed < 5.6) return 'DRIB_ONE_ON_ONE';
    if (ctx.dribbleMode === 'CLOSE_CONTROL') {
      return ctx.speed < 3.4 ? 'DRIB_SLOW_CONTROL' : 'DRIB_CLOSE';
    }
    if (ctx.dribbleMode === 'SPRINT_DRIBBLE') {
      return ctx.speed > ctx.sprintSpeed * 0.92 ? 'DRIB_LONG_TOUCH' : 'DRIB_SPRINT';
    }
    if (ctx.dribbleMode === 'AGILE_DRIBBLE' || ctx.dribbleMode === 'DIRECTIONAL_DRIBBLE') {
      if (ctx.turnType !== 'NONE') return 'DRIB_TURN_WITH_BALL';
      if (ctx.dribbleSurface === 'OUTSIDE') return 'DRIB_OUTSIDE_TOUCH';
      if (ctx.dribbleSurface === 'INSIDE') return 'DRIB_INSIDE_TOUCH';
      return ctx.speed > 0.35 ? 'DRIB_AGILE' : 'IDLE_PROTECT_BALL';
    }
    if (ctx.speed > 0.35) {
      if (ctx.dribbleFoot === -1) return 'DRIB_LEFT_FOOT';
      if (ctx.dribbleFoot === 1) return 'DRIB_RIGHT_FOOT';
      return 'DRIB_NORMAL';
    }
    return 'IDLE_PROTECT_BALL';
  }

  if (ctx.speed > 0.35) {
    if (ctx.gait === 'SHIELD_RUN') return 'CTRL_SHIELD_BALL';
    if (ctx.gait === 'SHARP_TURN') return 'PIVOT_SHARP';
    if (ctx.gait === 'EXPLOSIVE_ACCEL') {
      return ctx.speed < 3.0 ? 'LOCO_START_STEP' : 'LOCO_EXPLOSIVE_START';
    }
    if (ctx.gait === 'SPRINT_RECOVERY' || ctx.gait === 'RECOVERY_RUN') return 'LOCO_SPRINT_RECOVERY';
    if (ctx.gait === 'DECEL') return ctx.speed > 3.2 ? 'LOCO_DECEL_BRAKE' : 'LOCO_SUDDEN_STOP';
    if (ctx.gait === 'CURVED_RUN') return 'LOCO_CURVED_RUN';
    if (ctx.gait === 'DIAGONAL_RUN') return ctx.nearOppThreat ? 'DEF_TRACK_ATTACKER' : 'LOCO_DIAGONAL_RUN';
    if (ctx.gait === 'DRIBBLE_RUN') return 'DRIB_CLOSE';
    if (ctx.gait === 'SPRINT' || ctx.gait === 'LOST_POSSESSION_RUN') return 'LOCO_SPRINT';
    if (ctx.gait === 'RUN') return ctx.nearOppThreat ? 'DEF_TRACK_ATTACKER' : 'LOCO_RUN';
    if (ctx.gait === 'JOG') return 'LOCO_JOG';
    return ctx.speed < 1.1 ? 'LOCO_STOP_START_TRANS' : 'LOCO_WALK';
  }

  if (ctx.raiseHand) return 'OTHER_TACTICAL_GESTURE';
  if (ctx.stamina < 30) return 'IDLE_FATIGUED';
  if (ctx.nearOppThreat) return 'DEF_STANCE';
  if (ctx.slotIndex % 4 === 1 && Math.cos(ctx.clockSec * 0.45 + ctx.slotIndex) > 0.65) {
    return 'IDLE_LOOK_AROUND';
  }
  if (ctx.slotIndex % 3 === 0 && Math.sin(ctx.clockSec * 0.4 + ctx.slotIndex) > 0.65) {
    return 'IDLE_TACTICAL_SCAN';
  }
  return ctx.hasBall ? 'IDLE_PROTECT_BALL' : 'IDLE_BREATHE';
}

/**
 * Compute full procedural skeletal target pose for any AnimationStateId into `out` (zero GC allocation!).
 */
export function computeTargetPoseForState(
  state: AnimationStateId,
  ctx: AnimationContext,
  out: RigPose,
): void {
  // Baseline reset
  out.bodyY = 0;
  out.bodyRotX = 0;
  out.bodyRotY = 0;
  out.bodyRotZ = 0;
  out.torsoRotX = 0.04;
  out.torsoRotY = 0;
  out.torsoRotZ = 0;
  out.headRotX = 0;
  out.headRotY = 0;
  out.leftArmRotX = 0.08;
  out.leftArmRotZ = 0.04;
  out.rightArmRotX = ctx.raiseHand ? -2.65 : -0.08;
  out.rightArmRotZ = -0.04;
  out.leftForearmRotX = -0.22;
  out.rightForearmRotX = ctx.raiseHand ? -0.14 : -0.22;
  out.leftLegRotX = -0.04;
  out.leftLegRotZ = 0;
  out.rightLegRotX = 0.04;
  out.rightLegRotZ = 0;
  out.leftShinRotX = 0.08;
  out.rightShinRotX = 0.08;

  const s = Math.sin(ctx.stridePhase);
  const c = Math.cos(ctx.stridePhase);
  const timeWave = Math.sin(ctx.clockSec * 2.8 + ctx.slotIndex * 1.1);

  switch (state) {
    case 'IDLE_BREATHE': {
      out.torsoRotX = 0.04 + timeWave * 0.025;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'IDLE_READY':
    case 'IDLE_PROTECT_BALL': {
      out.torsoRotX = 0.16;
      out.leftLegRotZ = 0.14;
      out.rightLegRotZ = -0.14;
      out.leftShinRotX = 0.30;
      out.rightShinRotX = 0.30;
      out.leftArmRotZ = 0.42;
      out.rightArmRotZ = -0.42;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'IDLE_FATIGUED': {
      const puff = Math.sin(ctx.clockSec * 5.2 + ctx.slotIndex);
      out.torsoRotX = 0.30 + puff * 0.06;
      out.headRotX = 0.16;
      out.leftArmRotX = 0.32;
      out.rightArmRotX = ctx.raiseHand ? -2.4 : 0.32;
      out.leftShinRotX = 0.22;
      out.rightShinRotX = 0.22;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'IDLE_TACTICAL_SCAN': {
      out.headRotY = Math.sin(ctx.clockSec * 2.2 + ctx.slotIndex) * 0.45;
      out.torsoRotX = 0.06;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'OTHER_TACTICAL_GESTURE': {
      out.torsoRotX = 0.08;
      out.rightArmRotX = -2.75;
      out.rightForearmRotX = -0.15;
      out.leftArmRotZ = 0.25;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'IDLE_LOOK_AROUND': {
      out.headRotY = Math.sin(ctx.clockSec * 1.6 + ctx.slotIndex * 0.7) * 0.62;
      out.torsoRotY = Math.sin(ctx.clockSec * 0.9 + ctx.slotIndex) * 0.16;
      out.leftArmRotZ = 0.12;
      out.rightArmRotZ = -0.12;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'LOCO_WALK':
    case 'LOCO_JOG':
    case 'LOCO_RUN':
    case 'LOCO_SPRINT':
    case 'LOCO_EXPLOSIVE_START':
    case 'LOCO_START_STEP':
    case 'LOCO_DECEL_BRAKE':
    case 'LOCO_STOP_START_TRANS':
    case 'LOCO_DIAGONAL_RUN':
    case 'LOCO_CURVED_RUN':
    case 'LOCO_SPRINT_RECOVERY': {
      const st = ctx.style;
      const strideMult = st?.strideScale ?? 1;
      const leanMult = st?.leanScale ?? 1;
      const kneeMult = st?.kneeLift ?? 1;
      const armFlare = st?.armFlare ?? 0.08;
      const spNorm = clamp(ctx.speed / Math.max(1, ctx.sprintSpeed), 0.15, 1.0);
      const isSprint = state === 'LOCO_SPRINT' || state === 'LOCO_EXPLOSIVE_START';
      const isBrake = state === 'LOCO_DECEL_BRAKE' || state === 'LOCO_SPRINT_RECOVERY';
      const isCurved = state === 'LOCO_CURVED_RUN';
      const isDiag = state === 'LOCO_DIAGONAL_RUN';
      const amp = (state === 'LOCO_START_STEP' ? 0.56 : 0.28 + spNorm * 0.72) * strideMult;
      const lean = clamp(
        (ctx.leanPitch + (isSprint ? 0.08 : state === 'LOCO_SPRINT_RECOVERY' ? -0.10 : isBrake ? -0.18 : 0)) * leanMult,
        -0.22,
        0.42,
      );

      out.bodyRotX = 0;
      out.bodyRotZ = clamp(ctx.leanBank * (isCurved ? 1.32 : 1.0), -0.34, 0.34);
      out.torsoRotX = lean;
      out.torsoRotY = s * (0.10 + spNorm * 0.08) + (isDiag ? Math.sign(ctx.leanBank || 1) * 0.22 : 0);
      out.headRotX = -lean * 0.62;
      out.headRotY = -out.torsoRotY * 0.55;

      out.leftLegRotX = s * amp;
      out.rightLegRotX = -s * amp;
      out.leftLegRotZ = isCurved ? Math.max(0, c) * 0.12 : isDiag ? 0.09 : 0;
      out.rightLegRotZ = isCurved ? -Math.max(0, -c) * 0.12 : isDiag ? -0.09 : 0;
      out.leftShinRotX = Math.max(0, -c) * amp * (1.12 + spNorm * 0.30) * kneeMult + (s < 0 ? 0.12 : 0.02);
      out.rightShinRotX = Math.max(0, c) * amp * (1.12 + spNorm * 0.30) * kneeMult + (s > 0 ? 0.12 : 0.02);

      out.leftArmRotX = -s * amp * (0.82 + spNorm * 0.2);
      out.rightArmRotX = ctx.raiseHand ? -2.72 : s * amp * (0.82 + spNorm * 0.2);
      out.leftArmRotZ = armFlare + spNorm * 0.08 + (isCurved ? 0.10 : 0);
      out.rightArmRotZ = -(armFlare + spNorm * 0.08 + (isCurved ? 0.10 : 0));
      out.leftForearmRotX = -0.78 - spNorm * 0.36;
      out.rightForearmRotX = ctx.raiseHand ? -0.15 : -0.78 - spNorm * 0.36;

      // Ground-planted pelvis offset keeping planted boot firmly integrated into turf
      const footGroundY = solveFootPlacementY(out);
      const flightLift = isSprint ? Math.abs(c) * 0.022 * spNorm : 0;
      out.bodyY = footGroundY + flightLift;
      break;
    }

    // Dedicated Running-With-Ball (Ball-Carrying) Biomechanical Animation for all players
    case 'DRIB_NORMAL':
    case 'DRIB_CLOSE':
    case 'DRIB_SPRINT':
    case 'DRIB_AGILE':
    case 'DRIB_LEFT_FOOT':
    case 'DRIB_RIGHT_FOOT':
    case 'DRIB_ALT_TOUCH':
    case 'DRIB_INSIDE_TOUCH':
    case 'DRIB_OUTSIDE_TOUCH':
    case 'DRIB_SLOW_CONTROL':
    case 'DRIB_LONG_TOUCH':
    case 'DRIB_TURN_WITH_BALL':
    case 'DRIB_SUDDEN_ACCEL':
    case 'DRIB_ONE_ON_ONE': {
      const st = ctx.style;
      const strideMult = st?.strideScale ?? 1;
      const leanMult = st?.leanScale ?? 1;
      const kneeMult = st?.kneeLift ?? 1;
      const baseFlare = st?.armFlare ?? 0.12;
      const spNorm = clamp(ctx.speed / Math.max(1, ctx.sprintSpeed), 0.14, 1.0);
      const isClose = state === 'DRIB_CLOSE' || state === 'DRIB_SLOW_CONTROL' || state === 'DRIB_ONE_ON_ONE';
      const isSprintDrib = state === 'DRIB_SPRINT' || state === 'DRIB_LONG_TOUCH' || state === 'DRIB_SUDDEN_ACCEL';
      const isAgile = state === 'DRIB_AGILE' || state === 'DRIB_TURN_WITH_BALL' || state === 'DRIB_ONE_ON_ONE';

      // Athletic lowered center of gravity & forward lean over the ball
      const dribPhase = isClose ? ctx.stridePhase * 1.15 : ctx.stridePhase;
      const ds = Math.sin(dribPhase);
      const dc = Math.cos(dribPhase);
      const amp = (isClose ? 0.36 + spNorm * 0.18 : isSprintDrib ? 0.44 + spNorm * 0.62 : 0.34 + spNorm * 0.46) * strideMult;
      const lean = clamp(
        (ctx.leanPitch + (isSprintDrib ? 0.16 : isClose ? 0.22 : 0.15)) * leanMult,
        0.08,
        0.48,
      );

      out.bodyRotX = isClose ? 0.08 : 0.09 * spNorm;
      out.bodyRotZ = clamp(
        ctx.leanBank * 1.18 + (state === 'DRIB_TURN_WITH_BALL' ? 0.22 : isAgile ? dc * 0.11 : dc * 0.04),
        -0.36,
        0.36,
      );
      out.torsoRotX = lean;
      out.torsoRotY = ds * (isClose ? 0.20 : 0.16 + spNorm * 0.10);
      // Player glances down at ball with active close-control head scan
      out.headRotX = -lean * 0.30 + 0.18 + Math.abs(dc) * 0.05;
      out.headRotY = -out.torsoRotY * 0.72;

      // Sync pronounced foot-tap push pulse to whichever boot is manipulating the ball
      const touchFoot = state === 'DRIB_LEFT_FOOT' ? -1 : state === 'DRIB_RIGHT_FOOT' ? 1 : (ctx.dribbleFoot ?? 1);
      const leftTouchWindow = Math.pow(Math.max(0, -ds), 1.4);
      const rightTouchWindow = Math.pow(Math.max(0, ds), 1.4);
      const tapGain = isSprintDrib ? 0.32 : isClose ? 0.24 : 0.28;
      const leftTap = touchFoot === -1 || state === 'DRIB_ALT_TOUCH' || state === 'DRIB_AGILE' ? leftTouchWindow * tapGain : 0;
      const rightTap = touchFoot === 1 || state === 'DRIB_ALT_TOUCH' || state === 'DRIB_AGILE' ? rightTouchWindow * tapGain : 0;

      // Surface modulation (inside instep pocket vs outside-boot push)
      const isOutside = state === 'DRIB_OUTSIDE_TOUCH' || ctx.dribbleSurface === 'OUTSIDE';
      const isInside = state === 'DRIB_INSIDE_TOUCH' || ctx.dribbleSurface === 'INSIDE' || isClose;
      const leftRoll = isOutside ? 0.24 * leftTouchWindow : isInside ? -0.18 * leftTouchWindow : 0.08 * leftTouchWindow;
      const rightRoll = isOutside ? -0.24 * rightTouchWindow : isInside ? 0.18 * rightTouchWindow : -0.08 * rightTouchWindow;

      out.leftLegRotX = ds * amp - leftTap;
      out.rightLegRotX = -ds * amp - rightTap;
      out.leftLegRotZ = clamp(leftRoll + (touchFoot === -1 ? 0.08 : 0.03), -0.22, 0.28);
      out.rightLegRotZ = clamp(rightRoll - (touchFoot === 1 ? 0.08 : 0.03), -0.28, 0.22);

      // Persistent athletic knee flex keeps foot close to grass for instant cuts
      const baseKneeFlex = isClose ? 0.32 : 0.18;
      out.leftShinRotX =
        baseKneeFlex +
        Math.max(0, -dc) * amp * (1.06 + spNorm * 0.28) * kneeMult +
        leftTap * 0.65;
      out.rightShinRotX =
        baseKneeFlex +
        Math.max(0, dc) * amp * (1.06 + spNorm * 0.28) * kneeMult +
        rightTap * 0.65;

      // Protective balance arms flare wider when carrying/shielding the ball
      const threatFlare = ctx.nearOppThreat ? 0.24 : 0.10;
      const armSpread = baseFlare + threatFlare + (isClose ? 0.28 : 0.14 + spNorm * 0.08);
      out.leftArmRotX = -ds * amp * (0.76 + spNorm * 0.16) - 0.22;
      out.rightArmRotX = ctx.raiseHand ? -2.72 : ds * amp * (0.76 + spNorm * 0.16) - 0.22;
      out.leftArmRotZ = armSpread;
      out.rightArmRotZ = -armSpread;
      out.leftForearmRotX = isClose ? -1.14 : -0.96 - spNorm * 0.24;
      out.rightForearmRotX = ctx.raiseHand ? -0.15 : isClose ? -1.14 : -0.96 - spNorm * 0.24;

      const footGroundY = solveFootPlacementY(out);
      const dribBounce = isSprintDrib ? Math.abs(dc) * 0.018 * spNorm : Math.abs(dc) * 0.012;
      out.bodyY = footGroundY - 0.03 + dribBounce;
      break;
    }

    case 'LOCO_BACKWARD': {
      const amp = clamp(ctx.speed / 5.5, 0.25, 0.68);
      out.torsoRotX = -0.10;
      out.leftLegRotX = -s * amp;
      out.rightLegRotX = s * amp;
      out.leftShinRotX = 0.24 + Math.max(0, s) * 0.35;
      out.rightShinRotX = 0.24 + Math.max(0, -s) * 0.35;
      out.leftArmRotZ = 0.28;
      out.rightArmRotZ = -0.28;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'LOCO_STRAFE_LEFT':
    case 'LOCO_STRAFE_RIGHT':
    case 'LOCO_SIDE_STEP_LEFT':
    case 'LOCO_SIDE_STEP_RIGHT':
    case 'DEF_SIDE_SHUFFLE': {
      const dir = state === 'LOCO_STRAFE_RIGHT' || state === 'LOCO_SIDE_STEP_RIGHT' ? 1 : -1;
      const step = Math.abs(s) * (state.startsWith('LOCO_SIDE_STEP') ? 0.32 : 0.44);
      out.torsoRotX = 0.22;
      out.bodyRotZ = -dir * 0.14;
      out.leftLegRotZ = 0.16 + step * 0.38;
      out.rightLegRotZ = -(0.16 + (0.44 - step) * 0.38);
      out.leftShinRotX = 0.34;
      out.rightShinRotX = 0.34;
      out.leftArmRotZ = 0.56;
      out.rightArmRotZ = -0.56;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'LOCO_SUDDEN_STOP':
    case 'PIVOT_SHARP':
    case 'TURN_45':
    case 'TURN_90':
    case 'TURN_180':
    case 'TURN_360':
    case 'TURN_SLOW':
    case 'TURN_SHARP': {
      const bank = clamp(ctx.leanBank * (state === 'TURN_SHARP' ? 1.65 : state === 'TURN_SLOW' ? 0.95 : 1.45), -0.36, 0.36);
      const stepOsc = Math.sin(ctx.stridePhase);
      out.bodyRotZ = bank;
      out.torsoRotX = state === 'LOCO_SUDDEN_STOP' ? -0.18 : state === 'TURN_SLOW' ? 0.28 : 0.24;
      out.torsoRotY = clamp(-bank * 1.25, -0.40, 0.40);
      out.leftLegRotX = state === 'TURN_SLOW' ? stepOsc * 0.24 - 0.16 : -0.36;
      out.rightLegRotX = state === 'TURN_SLOW' ? -stepOsc * 0.24 + 0.16 : 0.32;
      out.leftLegRotZ = state === 'TURN_SHARP' ? 0.20 : 0.14;
      out.rightLegRotZ = state === 'TURN_SHARP' ? -0.20 : -0.14;
      out.leftShinRotX = state === 'TURN_SHARP' ? 0.68 : 0.56;
      out.rightShinRotX = state === 'TURN_SHARP' ? 0.52 : 0.44;
      out.leftArmRotZ = state === 'TURN_SLOW' ? 0.78 : 0.68;
      out.rightArmRotZ = state === 'TURN_SLOW' ? -0.78 : -0.68;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'CTRL_SHIELD_BALL': {
      const wave = Math.sin(ctx.clockSec * 9.5) * 0.18;
      out.bodyRotY = 0.36;
      out.bodyRotZ = -0.12;
      out.torsoRotX = 0.24;
      out.leftArmRotZ = 1.05;
      out.leftArmRotX = -0.35;
      out.rightArmRotZ = -0.42;
      out.leftLegRotX = wave;
      out.rightLegRotX = -wave;
      out.leftShinRotX = 0.38;
      out.rightShinRotX = 0.38;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'CTRL_FIRST_TOUCH':
    case 'CTRL_FIRST_TOUCH_TURN':
    case 'CTRL_FIRST_TOUCH_FWD':
    case 'CTRL_FIRST_TOUCH_SIDE':
    case 'CTRL_FIRST_TOUCH_BACK':
    case 'CTRL_FIRST_TOUCH_PRESSURE':
    case 'CTRL_FOOT_TO_FOOT':
    case 'CTRL_RECEIVE_GROUND':
    case 'CTRL_RECEIVE_MOVING':
    case 'CTRL_CUSHION':
    case 'CTRL_TRAP':
    case 'CTRL_TRAP_HIGH':
    case 'CTRL_TRAP_BOUNCE':
    case 'CTRL_TOUCH_LEFT':
    case 'CTRL_TOUCH_RIGHT':
    case 'CTRL_INSIDE_FOOT':
    case 'CTRL_OUTSIDE_FOOT':
    case 'CTRL_RECEIVE_AIR': {
      const t = clamp(ctx.controlTouchTimer / 0.26, 0, 1);
      const wave = Math.sin(t * Math.PI);
      const lift =
        state === 'CTRL_RECEIVE_AIR' || state === 'CTRL_TRAP_HIGH'
          ? 0.92
          : state === 'CTRL_TRAP_BOUNCE'
          ? 0.62
          : state === 'CTRL_FIRST_TOUCH_PRESSURE'
          ? 0.36
          : 0.44;
      const sideLift =
        state === 'CTRL_TOUCH_LEFT' || state === 'CTRL_INSIDE_FOOT' || state === 'CTRL_FIRST_TOUCH_SIDE'
          ? 0.36
          : state === 'CTRL_TOUCH_RIGHT' || state === 'CTRL_OUTSIDE_FOOT'
          ? -0.34
          : 0;
      out.bodyRotY =
        state === 'CTRL_FIRST_TOUCH_TURN' || state === 'CTRL_FIRST_TOUCH_BACK'
          ? ctx.kickFoot * (state === 'CTRL_FIRST_TOUCH_BACK' ? 0.64 : 0.45) * wave
          : state === 'CTRL_FIRST_TOUCH_SIDE'
          ? ctx.kickFoot * 0.30 * wave
          : 0;
      out.torsoRotX =
        state === 'CTRL_CUSHION' || state === 'CTRL_TRAP_BOUNCE' || state === 'CTRL_FIRST_TOUCH_BACK'
          ? -0.16 * wave
          : state === 'CTRL_FIRST_TOUCH_FWD'
          ? 0.28 * wave
          : state === 'CTRL_FIRST_TOUCH_PRESSURE'
          ? 0.32 * wave
          : 0.18 * wave;
      if (state === 'CTRL_FOOT_TO_FOOT') {
        const tick = Math.sin(ctx.clockSec * 16) * 0.32 * wave;
        out.leftLegRotZ = 0.22 + tick;
        out.rightLegRotZ = -0.22 + tick;
        out.leftShinRotX = 0.34;
        out.rightShinRotX = 0.34;
      } else if (ctx.kickFoot === 1) {
        out.rightLegRotX = -lift * wave;
        out.rightLegRotZ = sideLift * wave;
        out.rightShinRotX = 0.48 * wave;
        out.leftLegRotX = state === 'CTRL_RECEIVE_MOVING' || state === 'CTRL_FIRST_TOUCH_FWD' ? -0.24 * wave : 0.16;
        out.leftShinRotX = state === 'CTRL_FIRST_TOUCH_PRESSURE' ? 0.44 : 0.26;
      } else {
        out.leftLegRotX = -lift * wave;
        out.leftLegRotZ = -sideLift * wave;
        out.leftShinRotX = 0.48 * wave;
        out.rightLegRotX = state === 'CTRL_RECEIVE_MOVING' || state === 'CTRL_FIRST_TOUCH_FWD' ? -0.24 * wave : 0.16;
        out.rightShinRotX = state === 'CTRL_FIRST_TOUCH_PRESSURE' ? 0.44 : 0.26;
      }
      const armGuard = state === 'CTRL_FIRST_TOUCH_PRESSURE' ? 0.92 : 0.56;
      out.leftArmRotZ = armGuard;
      out.rightArmRotZ = -armGuard;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'CTRL_CHEST': {
      const wave = Math.sin(clamp(ctx.controlTouchTimer / 0.30, 0, 1) * Math.PI);
      out.torsoRotX = -0.38 * wave;
      out.headRotX = 0.22 * wave;
      out.leftArmRotZ = 0.92 * wave;
      out.rightArmRotZ = -0.92 * wave;
      out.leftArmRotX = 0.32 * wave;
      out.rightArmRotX = 0.32 * wave;
      out.leftShinRotX = 0.28 * wave;
      out.rightShinRotX = 0.28 * wave;
      out.bodyY = solveFootPlacementY(out) + 0.08 * wave;
      break;
    }
    case 'CTRL_THIGH': {
      const wave = Math.sin(clamp(ctx.controlTouchTimer / 0.28, 0, 1) * Math.PI);
      out.torsoRotX = -0.14 * wave;
      if (ctx.kickFoot === 1) {
        out.rightLegRotX = -1.25 * wave;
        out.rightShinRotX = 1.48 * wave;
      } else {
        out.leftLegRotX = -1.25 * wave;
        out.leftShinRotX = 1.48 * wave;
      }
      out.leftArmRotZ = 0.68 * wave;
      out.rightArmRotZ = -0.68 * wave;
      out.bodyY = solveFootPlacementY(out) + 0.04 * wave;
      break;
    }
    case 'CTRL_HEAD_CONTROL': {
      const wave = Math.sin(clamp(ctx.controlTouchTimer / 0.32, 0, 1) * Math.PI);
      out.bodyY = 0.42 * wave;
      out.torsoRotX = -0.26 * wave;
      out.headRotX = -0.34 * wave;
      out.leftArmRotZ = 0.85 * wave;
      out.rightArmRotZ = -0.85 * wave;
      out.leftLegRotX = 0.32 * wave;
      out.rightLegRotX = -0.22 * wave;
      break;
    }

    case 'SHOOT_WINDUP': {
      const wp = clamp(ctx.chargePower, 0, 1);
      out.torsoRotX = -0.20 * wp;
      if (ctx.kickFoot === 1) {
        out.rightLegRotX = 0.88 * wp;
        out.rightShinRotX = 0.94 * wp;
        out.leftLegRotX = -0.20;
      } else {
        out.leftLegRotX = 0.88 * wp;
        out.leftShinRotX = 0.94 * wp;
        out.rightLegRotX = -0.20;
      }
      out.leftArmRotX = -0.72 * wp;
      out.rightArmRotX = 0.58 * wp;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'SHOOT_LOW_DRIVEN': {
      // Clinical low-driven grass-cutter: deep chest-over-ball lean, locked ankle punch, wide balance sweep
      const k = clamp(Math.max(ctx.actionAnimTimer, ctx.kickAnimTimer) / 0.36, 0, 1);
      const p = 1 - k;
      const strikeEnv = Math.sin(p * Math.PI);
      const backPull = p < 0.28 ? 0.56 * (1 - p / 0.28) : 0;
      const swing = p < 0.28 ? backPull : -1.26 * Math.sin(clamp((p - 0.28) / 0.72, 0, 1) * Math.PI * 0.78);
      if (ctx.kickFoot === 1) {
        out.rightLegRotX = swing;
        out.rightLegRotZ = -0.16 * strikeEnv;
        out.rightShinRotX = p < 0.35 ? 0.72 : 0.18;
        out.leftLegRotX = 0.28 * strikeEnv;
        out.leftShinRotX = 0.34 * strikeEnv;
      } else {
        out.leftLegRotX = swing;
        out.leftLegRotZ = 0.16 * strikeEnv;
        out.leftShinRotX = p < 0.35 ? 0.72 : 0.18;
        out.rightLegRotX = 0.28 * strikeEnv;
        out.rightShinRotX = 0.34 * strikeEnv;
      }
      out.bodyRotX = 0.12 * strikeEnv;
      out.bodyRotZ = ctx.kickFoot * 0.24 * strikeEnv;
      out.torsoRotX = 0.48 * strikeEnv;
      out.torsoRotY = -ctx.kickFoot * 0.28 * strikeEnv;
      out.headRotX = 0.18 * strikeEnv;
      out.leftArmRotX = ctx.kickFoot === 1 ? -0.92 * strikeEnv : 0.64 * strikeEnv;
      out.rightArmRotX = ctx.kickFoot === 1 ? 0.64 * strikeEnv : -0.92 * strikeEnv;
      out.leftArmRotZ = 0.42 * strikeEnv;
      out.rightArmRotZ = -0.42 * strikeEnv;
      out.bodyY = solveFootPlacementY(out) - 0.04 * strikeEnv;
      break;
    }

    case 'SHOOT_POWER':
    case 'SHOOT_LONG_RANGE':
    case 'SHOOT_KNUCKLE': {
      // Explosive Top-90 / Power Rifle: coiled plant, whip-through extension, dynamic follow-through lift
      const k = clamp(Math.max(ctx.actionAnimTimer, ctx.kickAnimTimer) / 0.36, 0, 1);
      const p = 1 - k;
      const whip = Math.sin(p * Math.PI);
      const windup = p < 0.30 ? 0.92 * Math.sin((p / 0.30) * Math.PI * 0.5) : 0;
      const follow = p >= 0.30 ? Math.sin(clamp((p - 0.30) / 0.70, 0, 1) * Math.PI * 0.74) : 0;
      const legRot = p < 0.30 ? windup : -1.56 * follow;
      if (ctx.kickFoot === 1) {
        out.rightLegRotX = legRot;
        out.rightLegRotZ = state === 'SHOOT_KNUCKLE' ? 0.14 * whip : -0.18 * whip;
        out.rightShinRotX = p < 0.34 ? 0.94 : 0.14;
        out.leftLegRotX = 0.32 * whip;
        out.leftShinRotX = 0.28 * whip;
      } else {
        out.leftLegRotX = legRot;
        out.leftLegRotZ = state === 'SHOOT_KNUCKLE' ? -0.14 * whip : 0.18 * whip;
        out.leftShinRotX = p < 0.34 ? 0.94 : 0.14;
        out.rightLegRotX = 0.32 * whip;
        out.rightShinRotX = 0.28 * whip;
      }
      out.bodyRotX = p < 0.30 ? 0.08 * whip : -0.16 * follow;
      out.bodyRotZ = ctx.kickFoot * 0.32 * whip;
      out.torsoRotX = p < 0.30 ? 0.28 * whip : -0.12 * follow;
      out.torsoRotY = -ctx.kickFoot * 0.44 * whip;
      out.leftArmRotX = ctx.kickFoot === 1 ? -1.18 * whip : 0.78 * whip;
      out.rightArmRotX = ctx.kickFoot === 1 ? 0.78 * whip : -1.18 * whip;
      out.leftArmRotZ = 0.36 * whip;
      out.rightArmRotZ = -0.36 * whip;
      out.bodyY = solveFootPlacementY(out) + (p > 0.46 ? 0.08 * Math.sin(clamp((p - 0.46) / 0.54, 0, 1) * Math.PI) : 0);
      break;
    }

    case 'PASS_SHORT':
    case 'PASS_LONG':
    case 'PASS_THROUGH':
    case 'PASS_LOFTED':
    case 'PASS_LOB':
    case 'PASS_DRIVEN':
    case 'PASS_ONE_TOUCH':
    case 'PASS_TWO_TOUCH':
    case 'PASS_FIRST_TIME':
    case 'PASS_FIRST_TIME_THROUGH':
    case 'PASS_DIAGONAL':
    case 'PASS_UNDER_PRESSURE':
    case 'PASS_WEAK_FOOT':
    case 'PASS_OUTSIDE_FOOT':
    case 'PASS_NO_LOOK':
    case 'PASS_EMERGENCY':
    case 'PASS_CUTBACK':
    case 'SHOOT_GROUND':
    case 'SHOOT_PLACED':
    case 'SHOOT_TOE_POKE':
    case 'SHOOT_FIRST_TIME':
    case 'SHOOT_RUNNING':
    case 'SHOOT_OFF_BALANCE':
    case 'SHOOT_WEAK_FOOT': {
      const dur = state === 'SHOOT_TOE_POKE' ? 0.22 : state.startsWith('PASS_') ? 0.26 : 0.36;
      const k = clamp(Math.max(ctx.actionAnimTimer, ctx.kickAnimTimer) / dur, 0, 1);
      const env = Math.sin(k * Math.PI);
      const isBig = state === 'PASS_DRIVEN' || state === 'SHOOT_GROUND' || state === 'SHOOT_RUNNING';
      const isOffBal = state === 'SHOOT_OFF_BALANCE' || state === 'PASS_EMERGENCY';
      const isToePoke = state === 'SHOOT_TOE_POKE';
      const isPlaced = state === 'SHOOT_PLACED';
      const fluidity = state === 'SHOOT_WEAK_FOOT' || state === 'PASS_WEAK_FOOT' ? ctx.style?.weakFootFluidity ?? 0.82 : 1.0;
      const swing = env * (isToePoke ? 0.78 : isBig ? 1.28 : isPlaced ? 0.98 : state === 'PASS_LOB' ? 0.96 : 1.12) * (0.85 + fluidity * 0.15);
      const sideTwist =
        state === 'PASS_OUTSIDE_FOOT'
          ? -0.34
          : state === 'PASS_CUTBACK' || isPlaced
          ? 0.36
          : state === 'PASS_DIAGONAL' || state === 'PASS_FIRST_TIME_THROUGH'
          ? 0.28
          : 0;
      const wfTilt = state === 'SHOOT_WEAK_FOOT' || state === 'PASS_WEAK_FOOT' ? -0.18 * (2 - fluidity) : 0;
      if (ctx.kickFoot === 1) {
        out.rightLegRotX = -swing;
        out.rightLegRotZ = sideTwist * env;
        out.rightShinRotX = isToePoke ? 0.08 : (1 - k) * (state === 'PASS_LOB' ? 0.62 : 0.45);
        out.leftLegRotX = state === 'SHOOT_RUNNING' ? -0.32 * env : 0.24;
      } else {
        out.leftLegRotX = -swing;
        out.leftLegRotZ = -sideTwist * env;
        out.leftShinRotX = isToePoke ? 0.08 : (1 - k) * (state === 'PASS_LOB' ? 0.62 : 0.45);
        out.rightLegRotX = state === 'SHOOT_RUNNING' ? -0.32 * env : 0.24;
      }
      if (state === 'PASS_NO_LOOK') {
        out.headRotY = -ctx.kickFoot * 0.68 * env;
        out.torsoRotY = ctx.kickFoot * 0.24 * env;
      }
      out.torsoRotX =
        state === 'PASS_UNDER_PRESSURE' || state === 'PASS_EMERGENCY'
          ? 0.28
          : state === 'PASS_CUTBACK'
          ? 0.20
          : state === 'PASS_LOFTED' || state === 'PASS_LOB'
          ? -0.22
          : isOffBal
          ? -0.26 * env
          : isToePoke
          ? 0.30 * env
          : state === 'SHOOT_GROUND' || state === 'SHOOT_RUNNING'
          ? 0.24
          : 0.16;
      out.bodyRotZ =
        (ctx.kickFoot * (state === 'SHOOT_GROUND' ? 0.20 : isOffBal ? -0.36 : isPlaced ? 0.24 : 0.16) + wfTilt) * env;
      out.leftArmRotX = state === 'PASS_UNDER_PRESSURE' || state === 'PASS_EMERGENCY' ? -0.95 : isOffBal ? -1.45 * env : -0.62;
      out.rightArmRotX = isOffBal ? -1.35 * env : 0.64;
      out.leftArmRotZ = isOffBal ? 0.88 * env : 0.34 * env;
      out.rightArmRotZ = isOffBal ? -0.88 * env : -0.34 * env;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'SHOOT_CHIP': {
      // Dedicated delicate scooping lob/chip shot animation:
      // Phase 1 (t 0 -> 0.40): lean back slightly, wedge kicking knee tight beneath ball
      // Phase 2 (t 0.40 -> 1.0): soft upward scoop lift & balanced hold follow-through
      const dur = 0.42;
      const rem = clamp(Math.max(ctx.actionAnimTimer, ctx.kickAnimTimer) / dur, 0, 1);
      const progress = 1 - rem;
      const scoopEnv = Math.sin(progress * Math.PI);
      const liftPhase = clamp((progress - 0.18) / 0.52, 0, 1);
      const smoothLift = Math.sin(liftPhase * Math.PI * 0.5);
      const backLean = -0.26 * scoopEnv - 0.08 * smoothLift;
      const hipSwing = progress < 0.28 ? 0.34 * (1 - progress / 0.28) : -0.82 * smoothLift * (1 - Math.max(0, (progress - 0.72) / 0.28) * 0.45);
      const kneeBend = progress < 0.32 ? 0.74 : 0.74 - 0.58 * smoothLift;
      const plantHip = 0.28 * scoopEnv;
      const plantKnee = 0.36 * scoopEnv;

      if (ctx.kickFoot === 1) {
        out.rightLegRotX = hipSwing;
        out.rightShinRotX = kneeBend;
        out.rightLegRotZ = -0.10 * scoopEnv;
        out.leftLegRotX = plantHip;
        out.leftShinRotX = plantKnee;
      } else {
        out.leftLegRotX = hipSwing;
        out.leftShinRotX = kneeBend;
        out.leftLegRotZ = 0.10 * scoopEnv;
        out.rightLegRotX = plantHip;
        out.rightShinRotX = plantKnee;
      }
      out.bodyRotX = -0.11 * scoopEnv;
      out.torsoRotX = backLean;
      out.torsoRotY = -ctx.kickFoot * 0.22 * scoopEnv;
      out.bodyRotZ = -ctx.kickFoot * 0.15 * scoopEnv;
      // Wide delicate balance arms (distinct from aggressive power-shot swing)
      out.leftArmRotZ = 0.68 * scoopEnv;
      out.rightArmRotZ = -0.68 * scoopEnv;
      out.leftArmRotX = -0.22 * scoopEnv;
      out.rightArmRotX = -0.22 * scoopEnv;
      out.leftForearmRotX = -0.35 * scoopEnv;
      out.rightForearmRotX = -0.35 * scoopEnv;
      out.bodyY = solveFootPlacementY(out) + 0.05 * Math.sin(liftPhase * Math.PI);
      break;
    }

    case 'PASS_BACKHEEL': {
      const k = clamp(Math.max(ctx.actionAnimTimer, ctx.kickAnimTimer) / 0.28, 0, 1);
      const kick = Math.sin(k * Math.PI);
      out.torsoRotX = 0.26 * kick;
      out.torsoRotY = -ctx.kickFoot * 0.28 * kick;
      if (ctx.kickFoot === 1) {
        out.rightLegRotX = 0.98 * kick;
        out.rightShinRotX = 0.62 * kick;
        out.leftLegRotX = -0.24 * kick;
        out.leftShinRotX = 0.30 * kick;
      } else {
        out.leftLegRotX = 0.98 * kick;
        out.leftShinRotX = 0.62 * kick;
        out.rightLegRotX = -0.24 * kick;
        out.rightShinRotX = 0.30 * kick;
      }
      out.leftArmRotZ = 0.58 * kick;
      out.rightArmRotZ = -0.58 * kick;
      out.bodyY = solveFootPlacementY(out);
      break;
    }

    case 'PASS_CROSS':
    case 'PASS_LOW_CROSS':
    case 'PASS_HIGH_CROSS':
    case 'PASS_EARLY_CROSS': {
      const cr = Math.sin(clamp(Math.max(ctx.crossAnimTimer, ctx.actionAnimTimer) / 0.42, 0, 1) * Math.PI);
      const isLow = state === 'PASS_LOW_CROSS';
      const isHigh = state === 'PASS_HIGH_CROSS';
      out.bodyRotZ = (isLow ? 0.22 : isHigh ? 0.42 : 0.34) * cr;
      out.torsoRotX = (isLow ? 0.22 : isHigh ? -0.28 : -0.16) * cr;
      out.torsoRotY = (state === 'PASS_EARLY_CROSS' ? -0.50 : -0.38) * cr;
      if (ctx.kickFoot === 1) {
        out.rightLegRotX = (isLow ? -1.08 : -1.32) * cr;
        out.rightLegRotZ = 0.32 * cr;
        out.leftLegRotX = 0.32 * cr;
      } else {
        out.leftLegRotX = (isLow ? -1.08 : -1.32) * cr;
        out.leftLegRotZ = -0.32 * cr;
        out.rightLegRotX = 0.32 * cr;
      }
      out.leftArmRotZ = 0.92 * cr;
      out.rightArmRotZ = -0.62 * cr;
      out.bodyY = (isHigh ? 0.14 : 0.08) * cr;
      break;
    }

    case 'SHOOT_FINESSE':
    case 'SHOOT_CURLED': {
      const bz = clamp(Math.max(ctx.blitzAnimTimer, ctx.actionAnimTimer) / 0.44, 0, 1);
      const whip = Math.sin(bz * Math.PI);
      const curlSign = ctx.kickFoot === -1 ? -1 : 1;
      out.bodyY = 0.12 * whip;
      out.bodyRotX = -0.18 * whip;
      out.bodyRotZ = curlSign * (state === 'SHOOT_CURLED' ? 0.48 : 0.42) * whip;
      out.torsoRotX = -0.22 * whip;
      out.torsoRotY = curlSign * 0.58 * whip;
      if (ctx.kickFoot === -1) {
        out.leftLegRotX = -1.48 * whip;
        out.leftLegRotZ = 0.30 * whip;
        out.leftShinRotX = 0.35 * whip;
        out.rightLegRotX = 0.38 * whip;
      } else {
        out.rightLegRotX = -1.48 * whip;
        out.rightLegRotZ = -0.30 * whip;
        out.rightShinRotX = 0.35 * whip;
        out.leftLegRotX = 0.38 * whip;
      }
      out.leftArmRotX = -0.95 * whip;
      out.leftArmRotZ = 0.85 * whip;
      out.rightArmRotX = 0.72 * whip;
      break;
    }

    case 'SHOOT_VOLLEY':
    case 'SHOOT_HALF_VOLLEY': {
      const dur = state === 'SHOOT_HALF_VOLLEY' ? 0.40 : 0.50;
      const arc = Math.sin(clamp(Math.max(ctx.bicycleTimer, ctx.actionAnimTimer) / dur, 0, 1) * Math.PI);
      out.bodyY = (state === 'SHOOT_HALF_VOLLEY' ? 0.24 : 0.58) * arc;
      out.bodyRotX = (state === 'SHOOT_HALF_VOLLEY' ? -0.32 : -0.85) * arc;
      out.bodyRotZ = (state === 'SHOOT_HALF_VOLLEY' ? 0.58 : 1.15) * arc;
      out.rightLegRotX = -1.65 * arc;
      out.leftLegRotX = 0.55 * arc;
      out.leftArmRotX = 0.85 * arc;
      out.rightArmRotX = -0.75 * arc;
      break;
    }
    case 'SHOOT_SCISSOR': {
      const arc = Math.sin(clamp(Math.max(ctx.bicycleTimer, ctx.actionAnimTimer) / 0.56, 0, 1) * Math.PI);
      out.bodyY = 0.92 * arc;
      out.bodyRotX = -1.65 * arc;
      out.bodyRotZ = 1.32 * arc;
      out.rightLegRotX = -1.85 * arc;
      out.leftLegRotX = 1.25 * arc;
      out.leftArmRotZ = 1.15 * arc;
      out.rightArmRotZ = -1.15 * arc;
      break;
    }
    case 'SHOOT_SLIDING': {
      const arc = Math.sin(clamp(Math.max(ctx.slideTimer, ctx.actionAnimTimer) / 0.44, 0, 1) * Math.PI);
      out.bodyY = -0.34;
      out.bodyRotX = -0.86;
      out.bodyRotZ = 0.28;
      out.rightLegRotX = -1.42 * Math.max(0.5, arc);
      out.rightShinRotX = 0.08;
      out.leftLegRotX = 0.48;
      out.leftShinRotX = 1.18;
      out.leftArmRotX = -0.92;
      out.rightArmRotX = 0.72;
      break;
    }
    case 'SHOOT_BICYCLE': {
      const arc = Math.sin(clamp(ctx.bicycleTimer / 0.62, 0, 1) * Math.PI);
      out.bodyY = 1.15 * arc;
      out.bodyRotX = -2.85 * arc;
      out.bodyRotZ = 0.26 * arc;
      out.rightLegRotX = -1.75 * arc;
      out.leftLegRotX = 1.05 * arc;
      out.leftArmRotX = 1.45 * arc;
      out.rightArmRotX = 1.45 * arc;
      break;
    }
    case 'SHOOT_DIVING_HEADER': {
      const arc = Math.sin(clamp(ctx.bicycleTimer / 0.50, 0, 1) * Math.PI);
      out.bodyY = 0.85 * arc;
      out.bodyRotX = 1.48 * arc;
      out.torsoRotX = 0.25 * arc;
      out.leftArmRotX = -1.6 * arc;
      out.rightArmRotX = -1.6 * arc;
      out.leftLegRotX = 0.35 * arc;
      out.rightLegRotX = 0.55 * arc;
      break;
    }
    case 'SHOOT_HEADER':
    case 'DEF_HEADER': {
      const arc = Math.sin(clamp(Math.max(ctx.headerTimer, ctx.actionAnimTimer) / 0.44, 0, 1) * Math.PI);
      out.bodyY = (state === 'DEF_HEADER' ? 0.84 : 0.72) * arc;
      out.bodyRotX = (state === 'DEF_HEADER' ? -0.18 : 0.28) * arc;
      out.torsoRotX = (state === 'DEF_HEADER' ? -0.26 : 0.34) * arc;
      out.leftArmRotX = -0.85 * arc;
      out.rightArmRotX = -0.85 * arc;
      out.leftLegRotX = 0.45 * arc;
      out.rightLegRotX = -0.25 * arc;
      break;
    }

    case 'AIR_JUMP':
    case 'AIR_RUNNING_JUMP':
    case 'AIR_STANDING_JUMP':
    case 'AIR_DUEL_SHOULDER': {
      const arc = Math.abs(Math.sin(ctx.clockSec * 5.0 + ctx.slotIndex));
      out.bodyY = (state === 'AIR_STANDING_JUMP' ? 0.62 : 0.74) * arc;
      out.torsoRotX = state === 'AIR_DUEL_SHOULDER' ? 0.14 : -0.12;
      out.bodyRotZ = state === 'AIR_DUEL_SHOULDER' ? 0.26 * ctx.contactLeanDir : 0;
      out.leftArmRotZ = 0.82;
      out.rightArmRotZ = -0.82;
      out.leftLegRotX = state === 'AIR_RUNNING_JUMP' ? -0.45 : 0.22;
      out.rightLegRotX = state === 'AIR_RUNNING_JUMP' ? 0.38 : -0.18;
      out.leftShinRotX = 0.56;
      out.rightShinRotX = 0.56;
      break;
    }
    case 'AIR_LANDING':
    case 'AIR_LANDING_RECOVERY': {
      const recWave = state === 'AIR_LANDING_RECOVERY'
        ? clamp(1 - ctx.recoveryTimer / 0.32, 0.2, 1.0)
        : 1.0;
      const crouch = state === 'AIR_LANDING_RECOVERY' ? Math.sin(recWave * Math.PI) : 1.0;
      out.torsoRotX = 0.26 + 0.14 * crouch;
      out.leftLegRotX = -0.18 * crouch;
      out.rightLegRotX = 0.14 * crouch;
      out.leftShinRotX = 0.42 + 0.38 * crouch;
      out.rightShinRotX = 0.42 + 0.38 * crouch;
      out.leftArmRotZ = 0.52 + 0.18 * crouch;
      out.rightArmRotZ = -(0.52 + 0.18 * crouch);
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'AIR_LOSE_BALANCE': {
      out.bodyY = 0.36;
      out.bodyRotZ = 0.48;
      out.bodyRotX = -0.35;
      out.leftArmRotX = -1.75;
      out.rightArmRotX = -1.45;
      break;
    }

    case 'DEF_STANCE':
    case 'DEF_JOCKEY':
    case 'DEF_TRACK_ATTACKER':
    case 'DEF_BACKPEDAL': {
      const spNorm = clamp(ctx.speed / 5.2, 0, 1);
      const isBack = state === 'DEF_BACKPEDAL';
      const isTrack = state === 'DEF_TRACK_ATTACKER';
      const isJockey = state === 'DEF_JOCKEY';
      const stepAmp = state === 'DEF_STANCE' ? 0 : isBack ? 0.28 + spNorm * 0.42 : isTrack ? 0.26 + spNorm * 0.45 : 0.16 + spNorm * 0.32;
      const shift = Math.sin(ctx.clockSec * 9.0 + ctx.slotIndex) * 0.08;
      out.bodyRotY = isTrack ? shift * 1.4 : shift;
      out.torsoRotX = isBack ? -0.14 : 0.32;
      out.torsoRotY = (isTrack || isJockey) ? -s * 0.14 * spNorm : 0;
      out.leftLegRotX = isBack ? -s * stepAmp : s * stepAmp;
      out.rightLegRotX = isBack ? s * stepAmp : -s * stepAmp;
      out.leftLegRotZ = 0.22 + (isJockey ? Math.max(0, c) * 0.12 : 0);
      out.rightLegRotZ = -(0.22 + (isJockey ? Math.max(0, -c) * 0.12 : 0));
      out.leftShinRotX = 0.42 + Math.max(0, -c) * stepAmp * 0.85;
      out.rightShinRotX = 0.42 + Math.max(0, c) * stepAmp * 0.85;
      out.leftArmRotX = isBack ? -s * stepAmp * 0.45 - 0.18 : -0.24 - s * stepAmp * 0.4;
      out.rightArmRotX = isBack ? s * stepAmp * 0.45 - 0.18 : -0.24 + s * stepAmp * 0.4;
      out.leftArmRotZ = 0.68;
      out.rightArmRotZ = -0.68;
      out.leftForearmRotX = -0.44;
      out.rightForearmRotX = -0.44;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'DEF_STANDING_TACKLE':
    case 'DEF_RUNNING_TACKLE':
    case 'DEF_INTERCEPT':
    case 'DEF_BLOCK_SHOT':
    case 'DEF_BLOCK_PASS':
    case 'DEF_JUMP_BLOCK':
    case 'DEF_TOE_POKE':
    case 'DEF_CLEARANCE':
    case 'DEF_EMERGENCY_RECOVERY': {
      const st = Math.sin(clamp(Math.max(ctx.standingTackleTimer, ctx.actionAnimTimer) / 0.30, 0, 1) * Math.PI);
      const isJumpBlk = state === 'DEF_JUMP_BLOCK';
      out.bodyY = isJumpBlk ? 0.56 * st : state === 'DEF_CLEARANCE' ? 0.06 * st : -0.08 * st;
      out.bodyRotX = state === 'DEF_EMERGENCY_RECOVERY' ? 0.42 * st : state === 'DEF_RUNNING_TACKLE' ? 0.34 * st : 0.26 * st;
      out.bodyRotZ = state === 'DEF_BLOCK_PASS' || isJumpBlk ? 0.28 * st : -0.12 * st;
      out.torsoRotX = state === 'DEF_CLEARANCE' ? -0.20 * st : isJumpBlk ? 0.14 * st : 0.22 * st;
      if (ctx.kickFoot === -1) {
        out.leftLegRotX = (state === 'DEF_CLEARANCE' ? -1.48 : state === 'DEF_TOE_POKE' ? -1.32 : -1.18) * st;
        out.leftShinRotX = state === 'DEF_TOE_POKE' ? 0.04 : 0.16;
        out.rightLegRotX = 0.52 * st;
        out.rightShinRotX = 0.42 * st;
      } else {
        out.rightLegRotX = (state === 'DEF_CLEARANCE' ? -1.48 : state === 'DEF_TOE_POKE' ? -1.32 : -1.18) * st;
        out.rightShinRotX = state === 'DEF_TOE_POKE' ? 0.04 : 0.16;
        out.leftLegRotX = 0.52 * st;
        out.leftShinRotX = 0.42 * st;
      }
      out.leftArmRotZ = state === 'DEF_BLOCK_SHOT' || state === 'DEF_BLOCK_PASS' || isJumpBlk ? 0.96 * st : 0.65 * st;
      out.rightArmRotZ = -(state === 'DEF_BLOCK_SHOT' || state === 'DEF_BLOCK_PASS' || isJumpBlk ? 0.96 * st : 0.65 * st);
      if (isJumpBlk) {
        out.leftArmRotX = -1.25 * st;
        out.rightArmRotX = -1.25 * st;
      }
      break;
    }
    case 'DEF_SLIDE_TACKLE': {
      out.bodyRotX = -0.92;
      out.bodyRotZ = 0.22;
      out.bodyY = -0.32;
      out.torsoRotX = -0.18;
      out.leftLegRotX = -0.98;
      out.leftShinRotX = 0.14;
      out.rightLegRotX = 0.42;
      out.rightShinRotX = 1.25;
      out.leftArmRotX = 0.55;
      out.rightArmRotX = -0.65;
      break;
    }
    case 'DEF_SHOULDER_CHALLENGE':
    case 'DEF_JOSTLE':
    case 'DEF_PUSH_CONTACT':
    case 'CONTACT_MIDAIR':
    case 'CONTACT_RECOVER_BALANCE': {
      const ct = Math.sin(clamp(Math.max(ctx.contactLeanTimer, ctx.actionAnimTimer) / 0.28, 0, 1) * Math.PI);
      const jostleOsc = state === 'DEF_JOSTLE' ? Math.sin(ctx.clockSec * 16 + ctx.slotIndex) * 0.14 : 0;
      const airLift = state === 'CONTACT_MIDAIR' ? 0.48 * ct : 0;
      out.bodyRotZ = ctx.contactLeanDir * (state === 'CONTACT_MIDAIR' ? 0.42 : 0.34) * ct + jostleOsc;
      out.torsoRotX = state === 'CONTACT_RECOVER_BALANCE' ? 0.34 * ct : 0.26 * ct;
      out.torsoRotZ = ctx.contactLeanDir * 0.18 * ct;
      out.leftArmRotZ = state === 'CONTACT_MIDAIR' || state === 'CONTACT_RECOVER_BALANCE' ? 0.96 * ct : 0.72 * ct;
      out.rightArmRotZ = -(state === 'CONTACT_MIDAIR' || state === 'CONTACT_RECOVER_BALANCE' ? 0.96 * ct : 0.72 * ct);
      out.leftShinRotX = state === 'CONTACT_RECOVER_BALANCE' ? 0.54 * ct : 0.28;
      out.rightShinRotX = state === 'CONTACT_RECOVER_BALANCE' ? 0.48 * ct : 0.28;
      out.bodyY = solveFootPlacementY(out) - 0.04 * ct + airLift;
      break;
    }

    case 'FALL_LOSE_BALANCE':
    case 'FALL_STUMBLE':
    case 'FALL_STAGGER':
    case 'DRIB_FUMBLE': {
      const st = clamp(Math.max(ctx.staggerTimer, ctx.actionAnimTimer) / 0.48, 0, 1);
      out.bodyRotX = -0.32 * st;
      out.bodyRotZ = Math.sin(ctx.clockSec * 18) * 0.18 * Math.max(0.3, st);
      out.torsoRotX = -0.25 * st;
      out.leftArmRotX = -0.85;
      out.rightArmRotX = -0.85;
      out.leftShinRotX = 0.32;
      out.rightShinRotX = 0.24;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'FALL_BACKWARD': {
      out.bodyY = -0.38;
      out.bodyRotX = -1.25;
      out.leftArmRotX = -1.4;
      out.rightArmRotX = -1.4;
      out.leftLegRotX = -0.45;
      out.rightLegRotX = -0.25;
      break;
    }
    case 'FALL_FORWARD': {
      out.bodyY = -0.38;
      out.bodyRotX = 1.28;
      out.leftArmRotX = -2.1;
      out.rightArmRotX = -2.1;
      out.leftLegRotX = 0.32;
      out.rightLegRotX = 0.48;
      break;
    }
    case 'FALL_SIDE':
    case 'FALL_LANDING': {
      out.bodyY = -0.44;
      out.bodyRotZ = 1.32;
      out.leftArmRotZ = 0.85;
      out.rightArmRotZ = -0.85;
      out.leftShinRotX = 0.55;
      break;
    }
    case 'FALL_GET_UP': {
      const pUp = clamp(1 - ctx.recoveryTimer / 0.42, 0, 1);
      out.bodyY = lerp(-0.34, 0, pUp);
      out.bodyRotX = lerp(0.55, 0.04, pUp);
      out.torsoRotX = lerp(0.52, 0.08, pUp);
      out.leftShinRotX = lerp(1.15, 0.24, pUp);
      out.rightShinRotX = lerp(0.95, 0.24, pUp);
      out.leftArmRotX = lerp(-1.2, 0.08, pUp);
      out.rightArmRotX = lerp(-1.2, -0.08, pUp);
      break;
    }

    case 'GK_IDLE': {
      out.torsoRotX = 0.10 + timeWave * 0.02;
      out.leftArmRotZ = 0.22;
      out.rightArmRotZ = -0.22;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'GK_READY':
    case 'GK_POS_ADJUST':
    case 'GK_SIDE_STEP':
    case 'GK_FORWARD_MOVE':
    case 'GK_STEP_SHUFFLE': {
      const moveIntensity = clamp(ctx.speed / 3.8, 0, 1);
      const isWalk = state === 'GK_FORWARD_MOVE';
      const isSide = state === 'GK_SIDE_STEP' || state === 'GK_STEP_SHUFFLE';
      const isAdjust = state === 'GK_POS_ADJUST';
      const bounce = isWalk || isSide
        ? Math.abs(s) * (0.045 + 0.03 * moveIntensity)
        : Math.abs(Math.sin(ctx.clockSec * 7.5 + ctx.slotIndex)) * 0.025;

      out.torsoRotX = isWalk ? 0.16 + 0.14 * moveIntensity : isSide ? 0.24 : 0.26;
      out.torsoRotY = isWalk ? s * 0.08 * moveIntensity : isSide ? c * 0.06 : 0;

      if (isWalk) {
        // Real forward/backward athletic walking/jogging stride — zero ground sliding!
        const amp = 0.34 + 0.32 * moveIntensity;
        out.leftLegRotX = s * amp;
        out.rightLegRotX = -s * amp;
        out.leftShinRotX = Math.max(0.08, -s * 0.42 * (0.6 + 0.4 * moveIntensity) + 0.18);
        out.rightShinRotX = Math.max(0.08, s * 0.42 * (0.6 + 0.4 * moveIntensity) + 0.18);
        out.leftLegRotZ = 0.06;
        out.rightLegRotZ = -0.06;
        out.leftArmRotX = -s * 0.38 - 0.32;
        out.rightArmRotX = s * 0.38 - 0.32;
        out.leftArmRotZ = 0.24;
        out.rightArmRotZ = -0.24;
        out.leftForearmRotX = -0.58;
        out.rightForearmRotX = -0.58;
      } else if (isSide) {
        // Authentic side-step shuffle with active scissor-stepping feet and knees bent!
        const lateralSwing = 0.20 + 0.22 * moveIntensity;
        out.leftLegRotZ = 0.14 + Math.max(0, s) * lateralSwing;
        out.rightLegRotZ = -(0.14 + Math.max(0, -s) * lateralSwing);
        out.leftLegRotX = s * 0.18;
        out.rightLegRotX = -s * 0.18;
        out.leftShinRotX = 0.34 + Math.max(0, -s) * 0.22;
        out.rightShinRotX = 0.34 + Math.max(0, s) * 0.22;
        out.leftArmRotX = -0.72 + c * 0.08;
        out.rightArmRotX = -0.72 - c * 0.08;
        out.leftArmRotZ = 0.40;
        out.rightArmRotZ = -0.40;
        out.leftForearmRotX = -0.72;
        out.rightForearmRotX = -0.72;
      } else if (isAdjust) {
        // Quick micro-steps settling into angle-bisecting set position
        out.leftLegRotX = s * 0.22;
        out.rightLegRotX = -s * 0.22;
        out.leftLegRotZ = 0.16 + Math.abs(c) * 0.08;
        out.rightLegRotZ = -(0.16 + Math.abs(s) * 0.08);
        out.leftShinRotX = 0.36;
        out.rightShinRotX = 0.36;
        out.leftArmRotX = -0.78;
        out.rightArmRotX = -0.78;
        out.leftArmRotZ = 0.42;
        out.rightArmRotZ = -0.42;
        out.leftForearmRotX = -0.72;
        out.rightForearmRotX = -0.72;
      } else {
        out.leftLegRotZ = 0.18;
        out.rightLegRotZ = -0.18;
        out.leftShinRotX = 0.42;
        out.rightShinRotX = 0.42;
        out.leftArmRotX = -0.78;
        out.rightArmRotX = -0.78;
        out.leftArmRotZ = 0.42;
        out.rightArmRotZ = -0.42;
        out.leftForearmRotX = -0.72;
        out.rightForearmRotX = -0.72;
      }

      out.bodyY = solveFootPlacementY(out) + bounce;
      break;
    }
    case 'GK_TOP_CORNER_FLY':
    case 'GK_FULL_EXTENSION_SAVE':
    case 'GK_DIVE_HIGH':
    case 'GK_DIVE_LEFT':
    case 'GK_DIVE_RIGHT': {
      const dur = state === 'GK_TOP_CORNER_FLY' || state === 'GK_FULL_EXTENSION_SAVE' ? 0.62 : 0.58;
      const t = clamp(1 - Math.max(ctx.diveTimer, ctx.gkAnimTimer) / dur, 0, 1);
      const dir = state === 'GK_DIVE_LEFT' ? -1 : state === 'GK_DIVE_RIGHT' ? 1 : ctx.diveDir || 1;
      sampleGoalkeeperSavePose(
        state === 'GK_FULL_EXTENSION_SAVE' ? 'one-hand-power-tip' : 'top-corner-fly',
        t,
        dir,
        out,
      );
      if (state === 'GK_FULL_EXTENSION_SAVE') {
        out.bodyRotZ *= 1.15;
      }
      break;
    }
    case 'GK_PENALTY_SAVE': {
      const t = clamp(1 - Math.max(ctx.diveTimer, ctx.gkAnimTimer) / 0.60, 0, 1);
      sampleGoalkeeperSavePose('penalty-kick-save', t, ctx.diveDir || 1, out);
      break;
    }
    case 'GK_DOUBLE_REFLEX': {
      const t = clamp(1 - Math.max(ctx.diveTimer, ctx.gkAnimTimer) / 0.78, 0, 1);
      sampleGoalkeeperSavePose('double-reflex-save', t, ctx.diveDir || 1, out);
      break;
    }
    case 'GK_SPLIT_BLOCK': {
      const t = clamp(1 - Math.max(ctx.diveTimer, ctx.gkAnimTimer) / 0.50, 0, 1);
      sampleGoalkeeperSavePose('kick-split-block', t, ctx.diveDir || 1, out);
      break;
    }
    case 'GK_CHEST_SCOOP': {
      const t = clamp(1 - Math.max(ctx.diveTimer, ctx.gkAnimTimer) / 0.52, 0, 1);
      sampleGoalkeeperSavePose('chest-cushion-scoop', t, ctx.diveDir || 1, out);
      break;
    }
    case 'GK_SAVE_ONE_HAND':
    case 'GK_PARRY':
    case 'GK_DEFLECTION': {
      const t = clamp(1 - Math.max(ctx.diveTimer, ctx.gkAnimTimer) / 0.54, 0, 1);
      sampleGoalkeeperSavePose('one-hand-power-tip', t, ctx.diveDir || 1, out);
      break;
    }
    case 'GK_SAVE_TWO_HAND':
    case 'GK_CLOSE_REACTION': {
      const arc = Math.sin(clamp(Math.max(ctx.diveTimer, ctx.gkAnimTimer) / 0.38, 0, 1) * Math.PI);
      out.bodyY = 0.18 * arc;
      out.torsoRotX = -0.22 * arc;
      out.leftArmRotX = -2.45;
      out.rightArmRotX = -2.45;
      out.leftArmRotZ = 0.28;
      out.rightArmRotZ = -0.28;
      out.leftForearmRotX = -0.22;
      out.rightForearmRotX = -0.22;
      out.leftShinRotX = 0.26 * arc;
      out.rightShinRotX = 0.26 * arc;
      break;
    }
    case 'GK_DIVE_LOW': {
      const t = clamp(1 - ctx.diveTimer / 0.58, 0, 1);
      sampleGoalkeeperSavePose('low-ground-dive', t, ctx.diveDir || 1, out);
      break;
    }
    case 'GK_PUNCH':
    case 'GK_CROSS_CLAIM':
    case 'GK_JUMP_CATCH': {
      if (state === 'GK_CROSS_CLAIM' || state === 'GK_JUMP_CATCH') {
        const t = clamp(1 - Math.max(ctx.diveTimer, ctx.gkAnimTimer) / 0.56, 0, 1);
        sampleGoalkeeperSavePose('high-cross-claim', t, ctx.diveDir || 1, out);
      } else {
        const arc = Math.sin(clamp(Math.max(ctx.diveTimer, ctx.gkAnimTimer) / 0.48, 0, 1) * Math.PI);
        out.bodyY = 0.92 * arc;
        out.bodyRotX = 0.14 * arc;
        out.rightArmRotX = -2.95;
        out.leftArmRotX = -0.95;
        out.leftLegRotX = -0.45 * arc;
        out.leftShinRotX = 0.85 * arc;
        out.rightLegRotX = 0.22 * arc;
        out.rightShinRotX = 0.32 * arc;
      }
      break;
    }
    case 'GK_RUSH_SPREAD':
    case 'GK_ONE_ON_ONE': {
      sampleGoalkeeperSavePose('kick-split-block', 0.5, ctx.diveDir || 1, out);
      break;
    }
    case 'GK_REBOUND_RECOVERY':
    case 'GK_GET_UP': {
      const dur = state === 'GK_REBOUND_RECOVERY' ? 0.42 : 0.46;
      const pUp = clamp(1 - Math.max(ctx.gkAnimTimer, ctx.recoveryTimer) / dur, 0, 1);
      const easeUp = pUp * pUp * (3 - 2 * pUp);
      const rollLean = (ctx.diveDir || 1) * 0.48 * (1 - easeUp);
      out.bodyY = lerp(-0.32, 0, easeUp);
      out.bodyRotZ = rollLean;
      out.bodyRotX = lerp(0.54, 0.08, easeUp);
      out.torsoRotX = lerp(0.50, 0.20, easeUp);
      out.leftShinRotX = lerp(1.16, 0.36, easeUp);
      out.rightShinRotX = lerp(0.96, 0.36, easeUp);
      out.leftArmRotX = lerp(-1.35, -0.58, easeUp);
      out.rightArmRotX = lerp(-1.35, -0.58, easeUp);
      out.leftArmRotZ = lerp(0.32, 0.40, easeUp);
      out.rightArmRotZ = lerp(-0.32, -0.40, easeUp);
      break;
    }
    case 'GK_CATCH_LOW': {
      const cp = clamp(1 - ctx.gkAnimTimer / 0.56, 0, 1);
      sampleGoalkeeperSavePose('chest-cushion-scoop', cp, ctx.diveDir || 1, out);
      break;
    }
    case 'GK_CATCH': {
      out.bodyY = -0.04;
      out.torsoRotX = 0.16;
      out.leftArmRotX = -1.15;
      out.rightArmRotX = -1.15;
      out.leftForearmRotX = -1.2;
      out.rightForearmRotX = -1.2;
      break;
    }
    case 'GK_THROW_DIST': {
      // Dedicated overarm/bowling sling distribution (distinct from punt kick!)
      const p = 1 - clamp(ctx.gkAnimTimer / 0.38, 0, 1);
      const arc = Math.sin(p * Math.PI);
      out.torsoRotX = 0.22 * arc;
      out.torsoRotY = (0.65 - p * 1.35) * arc;
      out.rightArmRotX = -2.45 * arc;
      out.rightArmRotZ = -0.42 * arc;
      out.rightForearmRotX = -0.18;
      out.leftArmRotX = -0.55 * arc;
      out.leftArmRotZ = 0.48 * arc;
      out.leftLegRotX = -0.34 * arc;
      out.rightLegRotX = 0.28 * arc;
      out.leftShinRotX = 0.32 * arc;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'GK_THROW_PUNT':
    case 'GK_GOAL_KICK': {
      const k = clamp(ctx.gkAnimTimer / 0.42, 0, 1);
      const swing = Math.sin(k * Math.PI);
      out.bodyY = 0.12 * swing;
      out.torsoRotX = -0.22 * swing;
      out.rightLegRotX = -1.45 * swing;
      out.leftArmRotX = -1.1 * swing;
      out.rightArmRotX = 0.7 * swing;
      break;
    }

    case 'DRIB_DOUBLE_TOUCH':
    case 'DRIB_LA_CROQUETA':
    case 'DRIB_BALL_ROLL':
    case 'DRIB_STEPOVER':
    case 'DRIB_ROULETTE':
    case 'DRIB_ELASTICO':
    case 'DRIB_RAINBOW_FLICK':
    case 'DRIB_DRAG_BACK':
    case 'DRIB_CRUYFF_TURN':
    case 'DRIB_BODY_FEINT':
    case 'DRIB_SHOULDER_FEINT':
    case 'DRIB_STOP_AND_GO': {
      const skillAnimId =
        state === 'DRIB_LA_CROQUETA'
          ? 'double-touch'
          : state === 'DRIB_SHOULDER_FEINT'
          ? 'body-feint'
          : state === 'DRIB_STOP_AND_GO'
          ? 'drag-back'
          : mapAnimationStateToDribbleSkillId(state) ?? 'double-touch';
      const dur = DRIBBLE_SKILL_LIBRARY[skillAnimId].durationSec;
      const timer = state === 'DRIB_DOUBLE_TOUCH' ? Math.max(ctx.doubleTouchTimer, ctx.skillTimer) : ctx.skillTimer;
      const sProg = clamp(1 - timer / Math.max(0.08, dur), 0, 1);
      const footDir: 1 | -1 = ctx.kickFoot < 0 ? -1 : 1;
      sampleDribbleSkillPose(skillAnimId, sProg, footDir, out);
      // Skill-gated execution quality: elite dribblers keep crisp tight composure; exhausted/low-skill players sway slightly
      const skillPoise = ctx.style?.tightControlBias ?? 0.65;
      const fatigueWobble = ctx.stamina < 28 ? (28 - ctx.stamina) / 28 : 0;
      if (skillPoise < 0.5 || fatigueWobble > 0.05) {
        out.bodyRotZ += Math.sin(sProg * Math.PI * 3) * (0.08 * (1 - skillPoise) + fatigueWobble * 0.14);
        out.torsoRotX += fatigueWobble * 0.08;
      }
      break;
    }

    case 'DRIB_SKILL_EXEC': {
      const sk = ctx.proSkillId ?? (ctx.skillType as ProSkillMoveId);
      const spec = SKILL_MOVE_SPECS[sk] ?? SKILL_MOVE_SPECS.SINGLE_STEPOVER;
      const dur = spec.duration;
      const sProg = clamp(1 - ctx.skillTimer / dur, 0, 1);
      const wave = Math.sin(sProg * Math.PI);
      const footDir: 1 | -1 = ctx.kickFoot < 0 ? -1 : 1;

      if (sk === 'ROULETTE') {
        sampleDribbleSkillPose('roulette-360', sProg, footDir, out);
      } else if (sk === 'RAINBOW_FLICK') {
        sampleDribbleSkillPose('rainbow-flick', sProg, footDir, out);
      } else if (sk === 'DRAG_BACK') {
        sampleDribbleSkillPose('drag-back', sProg, footDir, out);
      } else if (sk === 'DOUBLE_TOUCH' || sk === 'LA_CROQUETA') {
        sampleDribbleSkillPose('double-touch', sProg, footDir, out);
      } else if (sk === 'BALL_ROLL_LEFT' || sk === 'BALL_ROLL_RIGHT') {
        sampleDribbleSkillPose('ball-roll-dribble', sProg, sk === 'BALL_ROLL_LEFT' ? -1 : 1, out);
      } else if (sk === 'BODY_FEINT' || sk === 'SHOULDER_DROP') {
        sampleDribbleSkillPose('body-feint', sProg, footDir, out);
      } else if (sk === 'SOMBRERO' || sk === 'FLAIR_HEEL') {
        out.bodyY = wave * 0.18;
        out.bodyRotY = sk === 'FLAIR_HEEL' ? sProg * Math.PI * 1.3 : 0;
        out.torsoRotX = sk === 'SOMBRERO' ? -0.18 * wave : 0.28 * wave;
        out.rightLegRotX = sk === 'SOMBRERO' ? -1.10 * wave : 0.92 * wave;
        out.rightShinRotX = sk === 'SOMBRERO' ? 0.28 : 0.80 * wave;
        out.leftArmRotZ = 0.58;
        out.rightArmRotZ = -0.58;
      } else if (sk === 'RABONA') {
        out.bodyY = wave * 0.12;
        out.bodyRotY = -0.48 * wave;
        out.bodyRotZ = 0.28 * wave;
        out.torsoRotX = 0.22;
        out.leftLegRotX = -0.24;
        out.rightLegRotX = -0.68 * wave;
        out.rightLegRotZ = 0.62 * wave;
        out.rightShinRotX = 1.05 * wave;
        out.leftArmRotZ = 0.85;
        out.rightArmRotZ = -0.55;
      } else if (sk === 'V_TURN' || sk === 'L_TURN' || sk === 'DRAG_PUSH') {
        out.bodyY = wave * 0.06;
        out.bodyRotY = sk === 'V_TURN' ? sProg * Math.PI * 0.72 : -sProg * Math.PI * 0.55;
        out.bodyRotZ = -0.18 * wave;
        out.torsoRotX = 0.26 * wave;
        out.rightLegRotX = 0.62 * Math.sin(sProg * Math.PI * 2);
        out.rightShinRotX = 0.48;
        out.leftArmRotZ = 0.62;
        out.rightArmRotZ = -0.62;
      } else if (sk === 'FAKE_SHOT' || sk === 'FAKE_PASS') {
        const wind = sProg < 0.52 ? sProg / 0.52 : 1 - (sProg - 0.52) / 0.48;
        out.bodyY = sProg > 0.52 ? 0.06 * (1 - wind) : 0;
        out.bodyRotY = (sProg > 0.52 ? 0.62 : -0.2) * wave;
        out.bodyRotZ = sProg > 0.52 ? -0.30 * wave : 0.08;
        out.torsoRotX = 0.34 * wind;
        out.rightLegRotX = 0.92 * wind;
        out.rightShinRotX = 1.15 * wind;
        out.leftArmRotX = -0.92 * wind;
        out.rightArmRotX = 0.68 * wind;
      } else if (sk === 'CHOP_LEFT' || sk === 'CHOP_RIGHT' || sk === 'HEEL_CHOP') {
        const sign = sk === 'CHOP_RIGHT' ? 1 : -1;
        out.bodyY = wave * 0.10;
        out.bodyRotY = sign * wave * 0.72;
        out.bodyRotZ = -sign * 0.28 * wave;
        out.torsoRotX = 0.24;
        out.rightLegRotX = 0.58 * wave;
        out.rightShinRotX = 0.92 * wave;
      } else if (sk === 'NUTMEG') {
        // Subtle bait stance then razor-sharp poke through defender's legs + explosive stride chase
        const trapDone = sProg >= 0.38;
        const poke = trapDone ? clamp((sProg - 0.38) / 0.62, 0, 1) : sProg / 0.38;
        out.bodyY = 0.04 * wave;
        out.torsoRotX = trapDone ? 0.42 * wave : 0.22;
        out.torsoRotY = trapDone ? -0.24 * wave : 0.12 * poke;
        out.leftLegRotX = trapDone ? -0.82 * Math.sin(poke * Math.PI) : 0.16;
        out.rightLegRotX = trapDone ? 0.48 * wave : -0.44 * poke;
        out.rightLegRotZ = trapDone ? 0.18 * wave : -0.22 * poke;
        out.rightShinRotX = trapDone ? 0.22 : 0.65 * poke;
        out.leftArmRotZ = 0.58;
        out.rightArmRotZ = -0.58;
      } else if (sk === 'HEEL_TO_HEEL') {
        // Upright stride flick: trailing heel taps ball forward through front boot
        const flick = Math.sin(sProg * Math.PI * 1.6);
        out.bodyY = 0.09 * wave;
        out.torsoRotX = 0.14 + 0.18 * flick;
        out.leftLegRotX = -0.62 * wave;
        out.leftShinRotX = 0.34;
        out.rightLegRotX = 0.78 * Math.max(0, flick);
        out.rightShinRotX = 0.88 * wave;
        out.leftArmRotX = -0.52 * wave;
        out.rightArmRotX = 0.52 * wave;
        out.leftArmRotZ = 0.48;
        out.rightArmRotZ = -0.48;
      } else if (sk === 'STOP_AND_GO') {
        // Phase 1: sudden sole-brake hesitation; Phase 2: violent burst drive forward
        const isBurst = sProg >= 0.44;
        const burstP = isBurst ? clamp((sProg - 0.44) / 0.56, 0, 1) : 0;
        out.bodyY = isBurst ? 0.05 * Math.sin(burstP * Math.PI) : -0.06;
        out.torsoRotX = isBurst ? 0.44 * Math.sin(burstP * Math.PI * 0.7) : -0.16;
        out.leftLegRotX = isBurst ? -0.78 * burstP : 0.22;
        out.rightLegRotX = isBurst ? 0.72 * burstP : -0.42;
        out.rightShinRotX = isBurst ? 0.26 : 0.52;
        out.leftArmRotX = isBurst ? 0.84 * burstP : -0.45;
        out.rightArmRotX = isBurst ? -0.84 * burstP : -0.45;
        out.leftArmRotZ = 0.52;
        out.rightArmRotZ = -0.52;
      } else if (sk === 'DIRECTIONAL_BURST') {
        const lean = Math.sin(sProg * Math.PI);
        out.bodyY = 0.06 * lean;
        out.bodyRotZ = 0.24 * lean;
        out.torsoRotX = 0.38 * lean;
        out.leftLegRotX = -0.72 * lean;
        out.rightLegRotX = 0.68 * lean;
        out.leftShinRotX = 0.44 * lean;
        out.leftArmRotZ = 0.68;
        out.rightArmRotZ = -0.68;
      } else if (sk === 'SINGLE_STEPOVER' || sk === 'STEP_OVER') {
        sampleDribbleSkillPose('single-stepover', sProg, footDir, out);
      } else if (sk === 'SCISSORS_BURST' || sk === 'DOUBLE_STEPOVER' || sk === 'REVERSE_STEPOVER') {
        const freq = sk === 'DOUBLE_STEPOVER' || sk === 'SCISSORS_BURST' ? 4.2 : 2.6;
        const sc = Math.sin(sProg * Math.PI * freq);
        out.bodyY = wave * 0.08;
        out.bodyRotZ = sc * 0.26;
        out.torsoRotX = 0.28;
        out.leftLegRotX = sc * 0.80;
        out.leftLegRotZ = Math.abs(sc) * 0.30;
        out.rightLegRotX = -sc * 0.80;
        out.rightLegRotZ = -Math.abs(sc) * 0.30;
        out.leftArmRotZ = 0.64;
        out.rightArmRotZ = -0.64;
      } else if (sk === 'MCGEADY_SPIN') {
        // 270-degree inside-outside spin flick unique to McGeady Spin
        out.bodyY = wave * 0.16;
        out.bodyRotY = sProg * Math.PI * 1.5;
        out.bodyRotZ = wave * 0.24;
        out.torsoRotX = 0.22;
        out.rightLegRotX = Math.sin(sProg * Math.PI * 2.5) * 0.76;
        out.rightLegRotZ = -0.34 * wave;
        out.leftLegRotX = -0.34 * wave;
        out.leftArmRotZ = 0.86;
        out.rightArmRotZ = -0.86;
      } else if (sk === 'SCOOP_TURN') {
        // Quick diagonal scoop hop with tucked kicking knee
        out.bodyY = wave * 0.22;
        out.bodyRotY = -sProg * Math.PI * 0.85;
        out.bodyRotZ = -0.26 * wave;
        out.torsoRotX = -0.14 * wave;
        out.rightLegRotX = -0.96 * wave;
        out.rightShinRotX = 0.88 * wave;
        out.leftLegRotX = 0.42 * wave;
        out.leftArmRotZ = 0.72;
        out.rightArmRotZ = -0.72;
      } else if (sk === 'CRUYFF_TURN') {
        sampleDribbleSkillPose('cruyff-turn', sProg, footDir, out);
      } else if (sk === 'ELASTICO' || sk === 'REVERSE_ELASTICO') {
        const isRev = sk === 'REVERSE_ELASTICO';
        sampleDribbleSkillPose('elastico', sProg, isRev ? -1 : 1, out);
      } else if (sk === 'OUTSIDE_FOOT_TOUCH' || sk === 'INSIDE_FOOT_TOUCH') {
        const isOut = sk === 'OUTSIDE_FOOT_TOUCH';
        const flick = Math.sin(sProg * Math.PI);
        out.bodyY = 0.04 * flick;
        out.bodyRotZ = (isOut ? -0.20 : 0.20) * flick;
        out.torsoRotY = (isOut ? 0.22 : -0.22) * flick;
        out.rightLegRotX = -0.38 * flick;
        out.rightLegRotZ = (isOut ? -0.38 : 0.38) * flick;
        out.rightShinRotX = 0.38 * flick;
        out.leftArmRotZ = 0.56;
        out.rightArmRotZ = -0.56;
      } else {
        const dir = -1;
        out.bodyY = wave * 0.08;
        out.bodyRotZ = dir * Math.sin(sProg * Math.PI * 2) * 0.32;
        out.torsoRotX = 0.22;
        out.leftLegRotX = Math.sin(sProg * Math.PI * 3.8) * 0.72;
        out.rightLegRotX = -Math.sin(sProg * Math.PI * 3.8) * 0.72;
        out.rightLegRotZ = -dir * Math.sin(sProg * Math.PI * 2) * 0.36;
      }
      break;
    }

    case 'OTHER_THROW_IN': {
      out.torsoRotX = -0.18;
      out.leftArmRotX = -2.65;
      out.rightArmRotX = -2.65;
      out.leftForearmRotX = -0.45;
      out.rightForearmRotX = -0.45;
      out.leftLegRotX = -0.16;
      out.rightLegRotX = 0.22;
      out.leftShinRotX = 0.1;
      out.rightShinRotX = 0.18;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'OTHER_SET_PIECE': {
      out.torsoRotX = 0.12;
      out.leftLegRotZ = 0.18;
      out.rightLegRotZ = -0.18;
      out.leftArmRotZ = 0.45;
      out.rightArmRotZ = -0.45;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'OTHER_COMPLAINT': {
      out.torsoRotX = -0.14;
      out.leftArmRotX = -1.2;
      out.rightArmRotX = -1.2;
      out.leftArmRotZ = 0.85;
      out.rightArmRotZ = -0.85;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'CELEB_ARMS_RAISED':
    case 'CELEB_TEAM':
    case 'CELEB_GROUP': {
      out.bodyY = Math.abs(Math.sin(ctx.clockSec * 7 + ctx.slotIndex)) * 0.22;
      out.torsoRotX = -0.14;
      out.leftArmRotX = -2.75;
      out.rightArmRotX = -2.75;
      out.leftArmRotZ = 0.36;
      out.rightArmRotZ = -0.36;
      break;
    }
    case 'CELEB_POINT_CROWD': {
      out.torsoRotX = -0.12;
      out.rightArmRotX = -2.35;
      out.rightArmRotZ = -0.45;
      out.leftArmRotX = 0.25;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'CELEB_HUG': {
      out.torsoRotX = 0.20;
      out.leftArmRotX = -1.45;
      out.rightArmRotX = -1.45;
      out.leftArmRotZ = -0.35;
      out.rightArmRotZ = 0.35;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'CELEB_KNEE_SLIDE':
    case 'CELEB_SLIDE': {
      out.bodyY = -0.34;
      out.bodyRotX = -0.22;
      out.torsoRotX = -0.28;
      out.leftLegRotX = -0.85;
      out.rightLegRotX = -0.85;
      out.leftShinRotX = 1.95;
      out.rightShinRotX = 1.95;
      out.leftArmRotX = -1.65;
      out.rightArmRotX = -1.65;
      break;
    }
    case 'REACT_DISAPPOINTED':
    case 'REACT_FRUSTRATION':
    case 'REACT_MISSED_CHANCE': {
      const shake = state === 'REACT_FRUSTRATION' ? Math.sin(ctx.clockSec * 11 + ctx.slotIndex) * 0.22 : 0;
      out.torsoRotX = state === 'REACT_FRUSTRATION' ? 0.18 : 0.28;
      out.headRotX = 0.35;
      out.headRotY = shake;
      out.leftArmRotX = state === 'REACT_FRUSTRATION' ? -1.65 : -2.25;
      out.rightArmRotX = state === 'REACT_FRUSTRATION' ? -1.65 : -2.25;
      out.leftArmRotZ = state === 'REACT_FRUSTRATION' ? 0.75 : 0.18;
      out.rightArmRotZ = state === 'REACT_FRUSTRATION' ? -0.75 : -0.18;
      out.leftForearmRotX = -1.45;
      out.rightForearmRotX = -1.45;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REACT_ANGRY': {
      out.torsoRotX = 0.14;
      out.leftArmRotX = -1.35;
      out.rightArmRotX = -1.35;
      out.leftArmRotZ = 0.72;
      out.rightArmRotZ = -0.72;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REACT_ENCOURAGE': {
      const clap = Math.sin(ctx.clockSec * 12) * 0.22;
      out.leftArmRotX = -1.25;
      out.rightArmRotX = -1.25;
      out.leftArmRotZ = -0.32 + clap;
      out.rightArmRotZ = 0.32 - clap;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REACT_INJURY': {
      const limp = Math.sin(ctx.clockSec * 5.2 + ctx.slotIndex) * 0.14;
      out.bodyRotZ = -0.18;
      out.torsoRotX = 0.38;
      out.headRotX = 0.28;
      out.rightLegRotX = -0.22 + limp;
      out.rightShinRotX = 0.56;
      out.rightArmRotX = -0.45;
      out.rightArmRotZ = -0.24;
      out.leftArmRotZ = 0.42;
      out.bodyY = solveFootPlacementY(out) - 0.04;
      break;
    }
    case 'REACT_SUB': {
      const walk = Math.sin(ctx.clockSec * 5.0 + ctx.slotIndex) * 0.32;
      out.torsoRotX = 0.08;
      out.leftLegRotX = walk;
      out.rightLegRotX = -walk;
      out.leftShinRotX = 0.18;
      out.rightShinRotX = 0.18;
      out.leftArmRotX = -1.15;
      out.rightArmRotX = -1.15;
      out.leftArmRotZ = -0.22;
      out.rightArmRotZ = 0.22;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REACT_VICTORY': {
      out.bodyY = Math.abs(Math.sin(ctx.clockSec * 6.5 + ctx.slotIndex)) * 0.30;
      out.torsoRotX = -0.18;
      out.leftArmRotX = -2.85;
      out.rightArmRotX = -2.85;
      break;
    }
    case 'REACT_DEFEAT': {
      out.torsoRotX = 0.42;
      out.headRotX = 0.46;
      out.leftArmRotX = 0.25;
      out.rightArmRotX = 0.25;
      out.leftShinRotX = 0.22;
      out.rightShinRotX = 0.22;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REACT_FATIGUE': {
      const puff = Math.sin(ctx.clockSec * 5.8 + ctx.slotIndex);
      out.torsoRotX = 0.36 + puff * 0.08;
      out.headRotX = 0.22;
      out.leftArmRotX = 0.42;
      out.rightArmRotX = 0.42;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REF_WHISTLE': {
      out.torsoRotX = 0.06;
      out.rightArmRotX = -2.05;
      out.rightArmRotZ = -0.22;
      out.rightForearmRotX = -1.65;
      out.leftArmRotX = -0.28;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REF_YELLOW_CARD':
    case 'REF_RED_CARD': {
      out.torsoRotX = -0.06;
      out.rightArmRotX = -2.85;
      out.rightArmRotZ = state === 'REF_RED_CARD' ? -0.12 : -0.22;
      out.rightForearmRotX = -0.08;
      out.leftArmRotZ = 0.14;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REF_ADVANTAGE': {
      out.torsoRotX = 0.16;
      out.leftArmRotX = -1.48;
      out.rightArmRotX = -1.48;
      out.leftArmRotZ = 0.25;
      out.rightArmRotZ = -0.25;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REF_FOUL':
    case 'REF_FREE_KICK':
    case 'REF_CORNER': {
      out.rightArmRotX = state === 'REF_CORNER' ? -2.25 : -1.52;
      out.rightArmRotZ = -0.18;
      out.leftArmRotX = state === 'REF_FOUL' ? -2.15 : 0.1;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REF_PENALTY': {
      out.torsoRotX = 0.12;
      out.rightArmRotX = -1.28;
      out.rightArmRotZ = -0.12;
      out.leftArmRotZ = 0.24;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REF_OFFSIDE': {
      out.rightArmRotX = -2.82;
      out.leftArmRotX = -1.45;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REF_GOAL': {
      out.rightArmRotX = -1.55;
      out.leftArmRotX = -0.18;
      out.bodyRotY = 0.15;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    case 'REF_RUN':
    case 'REF_WALK': {
      const amp = state === 'REF_RUN' ? 0.62 : 0.34;
      out.torsoRotX = state === 'REF_RUN' ? 0.12 : 0.04;
      out.leftLegRotX = s * amp;
      out.rightLegRotX = -s * amp;
      out.leftShinRotX = Math.max(0, -c) * amp * 1.1;
      out.rightShinRotX = Math.max(0, c) * amp * 1.1;
      out.leftArmRotX = -s * amp * 0.78;
      out.rightArmRotX = s * amp * 0.78;
      out.leftForearmRotX = -0.65;
      out.rightForearmRotX = -0.65;
      out.bodyY = solveFootPlacementY(out);
      break;
    }
    default: {
      out.bodyY = solveFootPlacementY(out);
      break;
    }
  }
}

/**
 * Exponentially blend `currentPose` toward `targetPose` and apply to `PlayerRig` joints.
 * Guarantees smooth cross-fade transitions (zero visual popping/snapping).
 */
export function blendAndApplyRigPose(
  rig: PlayerRig,
  current: RigPose,
  target: RigPose,
  blendSpeed: number,
  dt: number,
): void {
  const alpha = clamp(1 - Math.exp(-blendSpeed * dt), 0, 1);

  current.bodyY = lerp(current.bodyY, target.bodyY, alpha);
  current.bodyRotX = lerp(current.bodyRotX, target.bodyRotX, alpha);
  current.bodyRotY = lerp(current.bodyRotY, target.bodyRotY, alpha);
  current.bodyRotZ = lerp(current.bodyRotZ, target.bodyRotZ, alpha);
  current.torsoRotX = lerp(current.torsoRotX, target.torsoRotX, alpha);
  current.torsoRotY = lerp(current.torsoRotY, target.torsoRotY, alpha);
  current.torsoRotZ = lerp(current.torsoRotZ, target.torsoRotZ, alpha);
  current.headRotX = lerp(current.headRotX, target.headRotX, alpha);
  current.headRotY = lerp(current.headRotY, target.headRotY, alpha);
  current.leftArmRotX = lerp(current.leftArmRotX, target.leftArmRotX, alpha);
  current.leftArmRotZ = lerp(current.leftArmRotZ, target.leftArmRotZ, alpha);
  current.rightArmRotX = lerp(current.rightArmRotX, target.rightArmRotX, alpha);
  current.rightArmRotZ = lerp(current.rightArmRotZ, target.rightArmRotZ, alpha);
  current.leftForearmRotX = lerp(current.leftForearmRotX, target.leftForearmRotX, alpha);
  current.rightForearmRotX = lerp(current.rightForearmRotX, target.rightForearmRotX, alpha);
  current.leftLegRotX = lerp(current.leftLegRotX, target.leftLegRotX, alpha);
  current.leftLegRotZ = lerp(current.leftLegRotZ, target.leftLegRotZ, alpha);
  current.rightLegRotX = lerp(current.rightLegRotX, target.rightLegRotX, alpha);
  current.rightLegRotZ = lerp(current.rightLegRotZ, target.rightLegRotZ, alpha);
  current.leftShinRotX = lerp(current.leftShinRotX, target.leftShinRotX, alpha);
  current.rightShinRotX = lerp(current.rightShinRotX, target.rightShinRotX, alpha);

  rig.body.position.y = current.bodyY;
  rig.body.rotation.set(current.bodyRotX, current.bodyRotY, current.bodyRotZ);
  rig.torso.rotation.set(current.torsoRotX, current.torsoRotY, current.torsoRotZ);
  rig.head.rotation.set(current.headRotX, current.headRotY, 0);
  rig.leftArm.rotation.set(current.leftArmRotX, 0, current.leftArmRotZ);
  rig.rightArm.rotation.set(current.rightArmRotX, 0, current.rightArmRotZ);
  rig.leftForearm.rotation.x = current.leftForearmRotX;
  rig.rightForearm.rotation.x = current.rightForearmRotX;
  rig.leftLeg.rotation.set(current.leftLegRotX, 0, current.leftLegRotZ);
  rig.rightLeg.rotation.set(current.rightLegRotX, 0, current.rightLegRotZ);
  rig.leftShin.rotation.x = current.leftShinRotX;
  rig.rightShin.rotation.x = current.rightShinRotX;
}

// ============================================================================
// ADVANCED TECHNICAL ANIMATION SYSTEMS
// IK, Foot Locking, Blend Space, Layering, Additive FX, Events, Motion Matching
// ============================================================================

export interface TwoBoneLegIKResult {
  hipRotX: number;
  kneeRotX: number;
  reachable: boolean;
}

/**
 * Analytical 2-bone leg IK solver calibrated to PlayerRig (thigh = 0.455m, shin = 0.471m).
 * Solves hip pitch & knee flexion so the boot accurately hits `(targetFwd, targetDrop)`.
 */
export function solveTwoBoneLegIK(
  targetFwd: number,
  targetDrop: number,
  thighLen = 0.455,
  shinLen = 0.471,
): TwoBoneLegIKResult {
  const maxReach = thighLen + shinLen - 0.01;
  const minReach = Math.abs(shinLen - thighLen) + 0.02;
  const rawDist = Math.hypot(targetFwd, targetDrop);
  const dist = clamp(rawDist, minReach, maxReach);
  const reachable = rawDist >= minReach && rawDist <= maxReach;

  const cosKnee = clamp(
    (thighLen * thighLen + shinLen * shinLen - dist * dist) / (2 * thighLen * shinLen),
    -1,
    1,
  );
  const kneeInterior = Math.acos(cosKnee);
  const kneeRotX = Math.PI - kneeInterior; // 0 = straight, + = bent backward

  const cosHipOffset = clamp(
    (thighLen * thighLen + dist * dist - shinLen * shinLen) / (2 * thighLen * dist),
    -1,
    1,
  );
  const baseAngle = Math.atan2(-targetFwd, Math.max(0.05, targetDrop));
  const hipRotX = baseAngle - Math.acos(cosHipOffset);
  return { hipRotX, kneeRotX, reachable };
}

export interface FootLockState {
  leftLocked: boolean;
  rightLocked: boolean;
  leftAnchorX: number;
  leftAnchorZ: number;
  rightAnchorX: number;
  rightAnchorZ: number;
}

export function createFootLockState(): FootLockState {
  return {
    leftLocked: false,
    rightLocked: false,
    leftAnchorX: 0,
    leftAnchorZ: 0,
    rightAnchorX: 0,
    rightAnchorZ: 0,
  };
}

/**
 * Updates stance-foot locking based on stride phase to minimize foot skating during ground contact.
 */
export function updateFootLock(
  lock: FootLockState,
  worldX: number,
  worldZ: number,
  yaw: number,
  stridePhase: number,
  speed: number,
): void {
  if (speed < 0.35) {
    lock.leftLocked = true;
    lock.rightLocked = true;
    return;
  }
  const s = Math.sin(stridePhase);
  const wantLeftLock = s < -0.55;
  const wantRightLock = s > 0.55;
  const rightX = Math.cos(yaw) * 0.16;
  const rightZ = -Math.sin(yaw) * 0.16;

  if (wantLeftLock && !lock.leftLocked) {
    lock.leftLocked = true;
    lock.leftAnchorX = worldX - rightX;
    lock.leftAnchorZ = worldZ - rightZ;
  } else if (!wantLeftLock) {
    lock.leftLocked = false;
  }

  if (wantRightLock && !lock.rightLocked) {
    lock.rightLocked = true;
    lock.rightAnchorX = worldX + rightX;
    lock.rightAnchorZ = worldZ + rightZ;
  } else if (!wantRightLock) {
    lock.rightLocked = false;
  }
}

export interface BlendSpaceSample {
  walkWeight: number;
  jogWeight: number;
  runWeight: number;
  sprintWeight: number;
  strafeWeight: number;
  backwardWeight: number;
  dribbleWeight: number;
}

/**
 * 2D Locomotion Blend Space mapping continuous velocity & carry context to normalized layer weights.
 */
export function sampleLocomotionBlendSpace(
  speedNorm: number,
  lateralNorm: number,
  backwardNorm: number,
  hasBall: boolean,
): BlendSpaceSample {
  const s = clamp(speedNorm, 0, 1);
  const lat = clamp(Math.abs(lateralNorm), 0, 1);
  const bwd = clamp(backwardNorm, 0, 1);
  const fwdScale = clamp(1 - lat * 0.7 - bwd * 0.85, 0, 1);

  return {
    walkWeight: fwdScale * clamp(1 - Math.abs(s - 0.18) / 0.25, 0, 1),
    jogWeight: fwdScale * clamp(1 - Math.abs(s - 0.45) / 0.28, 0, 1),
    runWeight: fwdScale * clamp(1 - Math.abs(s - 0.72) / 0.28, 0, 1),
    sprintWeight: fwdScale * clamp((s - 0.72) / 0.28, 0, 1),
    strafeWeight: lat,
    backwardWeight: bwd,
    dribbleWeight: hasBall ? clamp(0.45 + s * 0.55, 0, 1) : 0,
  };
}

/**
 * Applies additive procedural micro-layers (breathing heave, fatigue slump, impact recoil)
 * onto `pose` without overwriting base locomotion or action clips.
 */
export function applyAdditiveAnimationLayer(
  pose: RigPose,
  clockSec: number,
  slotIndex: number,
  staminaPct: number,
  impactAmount = 0,
): void {
  const fatigue = clamp(1 - staminaPct / 100, 0, 1);
  const breathFreq = 2.4 + fatigue * 3.8;
  const breathAmp = 0.012 + fatigue * 0.036;
  const breath = Math.sin(clockSec * breathFreq + slotIndex * 1.3) * breathAmp;

  pose.torsoRotX += breath + fatigue * 0.06;
  pose.headRotX += breath * 0.5 + fatigue * 0.04;
  if (impactAmount > 0.01) {
    const shake = Math.sin(clockSec * 38 + slotIndex) * impactAmount * 0.12;
    pose.torsoRotZ += shake;
    pose.headRotY -= shake * 0.6;
  }
}

/**
 * Upper-body / lower-body layer mask: blends only torso, head, and arms from `upper` into `target`.
 */
export function blendUpperBodyLayer(target: RigPose, upper: RigPose, weight: number): void {
  const w = clamp(weight, 0, 1);
  if (w <= 0) return;
  target.torsoRotX = lerp(target.torsoRotX, upper.torsoRotX, w);
  target.torsoRotY = lerp(target.torsoRotY, upper.torsoRotY, w);
  target.torsoRotZ = lerp(target.torsoRotZ, upper.torsoRotZ, w);
  target.headRotX = lerp(target.headRotX, upper.headRotX, w);
  target.headRotY = lerp(target.headRotY, upper.headRotY, w);
  target.leftArmRotX = lerp(target.leftArmRotX, upper.leftArmRotX, w);
  target.leftArmRotZ = lerp(target.leftArmRotZ, upper.leftArmRotZ, w);
  target.rightArmRotX = lerp(target.rightArmRotX, upper.rightArmRotX, w);
  target.rightArmRotZ = lerp(target.rightArmRotZ, upper.rightArmRotZ, w);
  target.leftForearmRotX = lerp(target.leftForearmRotX, upper.leftForearmRotX, w);
  target.rightForearmRotX = lerp(target.rightForearmRotX, upper.rightForearmRotX, w);
}

/**
 * Dynamic Transition Matching: calculates optimal exponential cross-fade speed
 * between any two animation states so actions snap crisply while locomotion glides smoothly.
 */
export function computeDynamicBlendSpeed(
  prevState: AnimationStateId,
  nextState: AnimationStateId,
  speed: number,
): number {
  if (prevState === nextState) return speed > 6.5 ? 12.5 : 10.0;
  // Goalkeeper transitions: snappy into reaction saves, fluid glide through get-up/recovery back to ready
  if (
    nextState.startsWith('GK_DIVE') ||
    nextState === 'GK_TOP_CORNER_FLY' ||
    nextState === 'GK_FULL_EXTENSION_SAVE' ||
    nextState === 'GK_PENALTY_SAVE' ||
    nextState === 'GK_DOUBLE_REFLEX' ||
    nextState === 'GK_SPLIT_BLOCK' ||
    nextState === 'GK_CHEST_SCOOP' ||
    nextState === 'GK_CLOSE_REACTION' ||
    nextState === 'GK_SAVE_ONE_HAND' ||
    nextState === 'GK_SAVE_TWO_HAND' ||
    nextState === 'GK_DEFLECTION' ||
    nextState === 'GK_PARRY'
  ) {
    return 24;
  }
  if (nextState === 'GK_GET_UP' || nextState === 'GK_REBOUND_RECOVERY') {
    return 11.5;
  }
  if (nextState === 'GK_READY' || nextState === 'GK_POS_ADJUST' || nextState === 'GK_SIDE_STEP') {
    return prevState === 'GK_GET_UP' || prevState === 'GK_REBOUND_RECOVERY' ? 10.5 : 13.5;
  }
  if (
    nextState === 'DRIB_SKILL_EXEC' ||
    mapAnimationStateToDribbleSkillId(nextState) !== null
  ) {
    return 20;
  }
  if (nextState.startsWith('SHOOT_') || nextState.startsWith('PASS_') || nextState === 'DEF_JUMP_BLOCK' || nextState === 'DEF_RUNNING_TACKLE') {
    return 20;
  }
  if (nextState.startsWith('FALL_') || nextState.startsWith('CONTACT_') || nextState === 'DEF_SLIDE_TACKLE') {
    return 18.5;
  }
  if (nextState.startsWith('CTRL_')) {
    return 15.0;
  }
  if (nextState.startsWith('DRIB_')) {
    return prevState.startsWith('LOCO_') || prevState.startsWith('CTRL_') ? 16.5 : 14.0;
  }
  if (nextState.startsWith('TURN_') || nextState === 'PIVOT_SHARP') {
    return 13.5;
  }
  if (nextState.startsWith('IDLE_') || nextState.startsWith('REACT_')) {
    return 8.5;
  }
  return speed > 6.5 ? 12.5 : 10.0;
}

export type AnimationEventType =
  | 'FOOT_PLANT_L'
  | 'FOOT_PLANT_R'
  | 'BALL_STRIKE'
  | 'PASS_RELEASE'
  | 'DRIBBLE_TOUCH'
  | 'SAVE_CONTACT'
  | 'LANDING_IMPACT'
  | 'WHISTLE_BLOW';

export interface AnimationEvent {
  type: AnimationEventType;
  state: AnimationStateId;
  phase: number;
}

/**
 * Zero-allocation-capable animation event checker synced to stride phase crossings & state transitions.
 * Pass a reusable `outBuffer` in hot loops to avoid allocating a new array per player per frame.
 */
export function pollAnimationEvents(
  prevStridePhase: number,
  currStridePhase: number,
  state: AnimationStateId,
  prevState: AnimationStateId,
  outBuffer?: AnimationEvent[],
): AnimationEvent[] {
  const events = outBuffer ?? [];
  events.length = 0;
  const prevCycle = Math.floor(prevStridePhase / Math.PI);
  const currCycle = Math.floor(currStridePhase / Math.PI);
  if (
    currCycle > prevCycle &&
    (state.startsWith('LOCO_') ||
      state.startsWith('DRIB_') ||
      state === 'DEF_JOCKEY' ||
      state === 'DEF_TRACK_ATTACKER' ||
      state === 'DEF_BACKPEDAL' ||
      state === 'REF_RUN' ||
      state === 'GK_FORWARD_MOVE' ||
      state === 'GK_SIDE_STEP' ||
      state === 'GK_STEP_SHUFFLE')
  ) {
    events.push({
      type: currCycle % 2 === 0 ? 'FOOT_PLANT_L' : 'FOOT_PLANT_R',
      state,
      phase: currStridePhase % (Math.PI * 2),
    });
    if (state.startsWith('DRIB_') && currCycle % 2 === 1) {
      events.push({
        type: 'DRIBBLE_TOUCH',
        state,
        phase: currStridePhase % (Math.PI * 2),
      });
    }
  }
  if (prevState !== state) {
    if (state.startsWith('SHOOT_') && state !== 'SHOOT_WINDUP') {
      events.push({ type: 'BALL_STRIKE', state, phase: 0 });
    } else if (state.startsWith('PASS_') || state === 'GK_THROW_DIST') {
      events.push({ type: 'PASS_RELEASE', state, phase: 0 });
    } else if (
      state.startsWith('GK_SAVE') ||
      state.startsWith('GK_DIVE') ||
      state === 'GK_TOP_CORNER_FLY' ||
      state === 'GK_FULL_EXTENSION_SAVE' ||
      state === 'GK_PENALTY_SAVE' ||
      state === 'GK_DOUBLE_REFLEX' ||
      state === 'GK_SPLIT_BLOCK' ||
      state === 'GK_CHEST_SCOOP' ||
      state === 'GK_PARRY' ||
      state === 'GK_PUNCH' ||
      state === 'GK_DEFLECTION'
    ) {
      events.push({ type: 'SAVE_CONTACT', state, phase: 0 });
    } else if (state === 'FALL_LANDING' || state === 'AIR_LANDING' || state === 'AIR_LANDING_RECOVERY') {
      events.push({ type: 'LANDING_IMPACT', state, phase: 0 });
    } else if (state === 'REF_WHISTLE') {
      events.push({ type: 'WHISTLE_BLOW', state, phase: 0 });
    } else if (state === 'DRIB_SKILL_EXEC' || mapAnimationStateToDribbleSkillId(state) !== null) {
      events.push({ type: 'DRIBBLE_TOUCH', state, phase: 0 });
    }
  }
  return events;
}

/**
 * Applies smooth upper-body LookAt head turn, calling arm raise, and shoulder-duel protective extension
 * over any lower-body stride pose with zero heap allocations.
 */
export function applyUpperBodyLookAndShieldLayer(
  pose: RigPose,
  params: {
    playerYaw: number;
    targetYawToFocus: number;
    nearOppThreat: boolean;
    raiseHand: boolean;
    hasBall: boolean;
    clockSec: number;
    slotIndex: number;
  },
): void {
  let relYaw = params.targetYawToFocus - params.playerYaw;
  while (relYaw > Math.PI) relYaw -= Math.PI * 2;
  while (relYaw < -Math.PI) relYaw += Math.PI * 2;

  // Natural head swivel toward ball/target within human cervical limit (+/- 0.58 rad)
  const targetHeadY = clamp(relYaw * 0.55, -0.58, 0.58);
  pose.headRotY = lerp(pose.headRotY, targetHeadY, 0.52);

  // Subtle shoulder drop & protective arm bar when shielded/pressured with the ball
  if (params.nearOppThreat && params.hasBall) {
    const shieldSide = relYaw >= 0 ? 1 : -1;
    pose.torsoRotY = clamp(pose.torsoRotY + shieldSide * 0.14, -0.55, 0.55);
    if (shieldSide > 0) {
      pose.leftArmRotZ = Math.max(pose.leftArmRotZ, 0.62);
      pose.leftArmRotX = lerp(pose.leftArmRotX, -0.42, 0.45);
    } else {
      pose.rightArmRotZ = Math.min(pose.rightArmRotZ, -0.62);
      pose.rightArmRotX = lerp(pose.rightArmRotX, -0.42, 0.45);
    }
  }

  // Off-ball tactical hand call-for-run layered cleanly above torso locomotion
  if (params.raiseHand && !params.hasBall) {
    const wave = Math.sin(params.clockSec * 7.5 + params.slotIndex) * 0.14;
    pose.rightArmRotX = lerp(pose.rightArmRotX, -2.55 + wave, 0.72);
    pose.rightArmRotZ = lerp(pose.rightArmRotZ, -0.28, 0.72);
    pose.rightForearmRotX = lerp(pose.rightForearmRotX, -0.18, 0.72);
  }
}

/**
 * Blend-space stride modulation using sampleLocomotionBlendSpace so stride knee-lift and lean transition
 * continuously across walk -> jog -> run -> sprint without discrete threshold snaps.
 */
export function refineLocomotionWithBlendSpace(
  pose: RigPose,
  bs: BlendSpaceSample,
  stridePhase: number,
): void {
  const blendAmp =
    bs.walkWeight * 0.30 +
    bs.jogWeight * 0.50 +
    bs.runWeight * 0.76 +
    bs.sprintWeight * 1.0;
  if (blendAmp <= 0.01) return;
  const weight = clamp(bs.walkWeight + bs.jogWeight + bs.runWeight + bs.sprintWeight, 0, 1);
  if (weight <= 0.05) return;
  const s = Math.sin(stridePhase);
  const c = Math.cos(stridePhase);
  const targetLeg = s * blendAmp;
  const targetKneeL = Math.max(0.04, -c * blendAmp * 1.08);
  const targetKneeR = Math.max(0.04, c * blendAmp * 1.08);
  pose.leftLegRotX = lerp(pose.leftLegRotX, targetLeg, weight * 0.28);
  pose.rightLegRotX = lerp(pose.rightLegRotX, -targetLeg, weight * 0.28);
  pose.leftShinRotX = lerp(pose.leftShinRotX, targetKneeL, weight * 0.24);
  pose.rightShinRotX = lerp(pose.rightShinRotX, targetKneeR, weight * 0.24);
}

/**
 * Computes minor root offset clamping from stance FootLock anchors to minimize cleat skating during decelerations.
 */
export function computeFootLockStabilization(
  lock: FootLockState,
  worldX: number,
  worldZ: number,
  yaw: number,
  maxCorrectionM = 0.06,
): { dx: number; dz: number } {
  if (!lock.leftLocked && !lock.rightLocked) return { dx: 0, dz: 0 };
  const rightX = Math.cos(yaw) * 0.16;
  const rightZ = -Math.sin(yaw) * 0.16;
  let dx = 0;
  let dz = 0;
  let count = 0;
  if (lock.leftLocked) {
    dx += lock.leftAnchorX - (worldX - rightX);
    dz += lock.leftAnchorZ - (worldZ - rightZ);
    count++;
  }
  if (lock.rightLocked) {
    dx += lock.rightAnchorX - (worldX + rightX);
    dz += lock.rightAnchorZ - (worldZ + rightZ);
    count++;
  }
  if (count === 0) return { dx: 0, dz: 0 };
  dx /= count;
  dz /= count;
  const dist = Math.hypot(dx, dz);
  if (dist > maxCorrectionM && dist > 1e-5) {
    const sc = maxCorrectionM / dist;
    dx *= sc;
    dz *= sc;
  }
  return { dx, dz };
}

export interface MotionFeature {
  speedNorm: number;
  turnAngleRad: number;
  hasBall: boolean;
  isDefending: boolean;
  ballHeight: number;
}

/**
 * Lightweight Motion Matching selector choosing the closest biomechanical animation clip
 * from a live movement feature descriptor.
 */
export function matchBestMotionState(f: MotionFeature): AnimationStateId {
  if (f.ballHeight > 1.7 && f.hasBall) return 'CTRL_HEAD_CONTROL';
  if (f.ballHeight > 1.2 && f.hasBall) return 'CTRL_CHEST';
  if (Math.abs(f.turnAngleRad) > 2.4 && f.speedNorm > 0.35) return 'TURN_180';
  if (Math.abs(f.turnAngleRad) > 1.35 && f.speedNorm > 0.3) return 'TURN_90';
  if (f.isDefending) {
    if (f.speedNorm < 0.15) return 'DEF_STANCE';
    if (f.speedNorm < 0.55) return 'DEF_JOCKEY';
    return 'DEF_TRACK_ATTACKER';
  }
  if (f.hasBall) {
    if (f.speedNorm < 0.12) return 'IDLE_PROTECT_BALL';
    if (f.speedNorm < 0.38) return 'DRIB_SLOW_CONTROL';
    if (f.speedNorm < 0.72) return 'DRIB_CLOSE';
    return 'DRIB_SPRINT';
  }
  if (f.speedNorm < 0.08) return 'IDLE_BREATHE';
  if (f.speedNorm < 0.28) return 'LOCO_WALK';
  if (f.speedNorm < 0.54) return 'LOCO_JOG';
  if (f.speedNorm < 0.80) return 'LOCO_RUN';
  return 'LOCO_SPRINT';
}

/**
 * Computes safe root-motion forward/lateral offset deltas for diving/sliding/lunge animations.
 */
export function computeRootMotionDelta(
  state: AnimationStateId,
  yaw: number,
  dt: number,
): { dx: number; dz: number } {
  let fwd = 0;
  if (state === 'DEF_SLIDE_TACKLE' || state === 'SHOOT_SLIDING') fwd = 3.2;
  else if (state === 'SHOOT_DIVING_HEADER') fwd = 2.4;
  else if (state === 'LOCO_EXPLOSIVE_START') fwd = 1.2;
  if (fwd === 0) return { dx: 0, dz: 0 };
  return { dx: Math.sin(yaw) * fwd * dt, dz: Math.cos(yaw) * fwd * dt };
}
