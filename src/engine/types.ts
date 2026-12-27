export type PositionId = 'GK' | 'DF' | 'MF' | 'WG' | 'ST';

export type AnimationId =
  // Goalkeeper (GK)
  | 'gk_ready'
  | 'gk_dive_high'
  | 'gk_dive_low'
  | 'gk_catch_high'
  | 'gk_parry_reflex'
  | 'gk_1v1_spread'
  | 'gk_kick_goal'
  // Defender (DF)
  | 'df_jockey'
  | 'df_slide_tackle'
  | 'df_standing_tackle'
  | 'df_clearance'
  | 'df_header_clear'
  // Midfielder (MF)
  | 'mf_jog'
  | 'mf_short_pass'
  | 'mf_through_ball'
  | 'mf_turn_receive'
  | 'mf_long_switch'
  // Winger (WG)
  | 'wg_sprint'
  | 'wg_dribble'
  | 'wg_stepover'
  | 'wg_cross'
  | 'wg_cut_inside'
  // Striker (ST)
  | 'st_power_shot'
  | 'st_finesse_shot'
  | 'st_volley'
  | 'st_bicycle'
  | 'st_header_attack'
  | 'st_celebration';

export type PitchTheme = 'night' | 'day' | 'rain' | 'transparent';

export type HairStyle = 'short' | 'fade' | 'curly' | 'long' | 'buzz';

export interface Vec2 {
  x: number;
  y: number;
}

export interface KitConfig {
  jersey: string;
  jerseySecondary: string;
  shorts: string;
  socks: string;
  boots: string;
  gloves: string;
  number: number;
  numberColor: string;
  skin: string;
  hair: string;
  hairStyle: HairStyle;
}

export interface PlayerPose {
  // Root position relative to ground anchor (x: horizontal px in 100-unit human scale, y: vertical height above ground, negative = up)
  rootX: number;
  rootY: number;
  // Whole-body rotation around pelvis (radians, positive = tilt forward/clockwise when facing right)
  bodyTilt: number;
  // Torso lean offset relative to bodyTilt
  torsoLean: number;
  // Head angle relative to torso
  headTilt: number;
  // 2D foreshortening factor for shoulder twist (-1 to 1)
  shoulderTwist: number;
  // Hip joints local offset (already handled by pelvis width, small twist)
  hipTwist: number;
  // Left (back) & Right (front) leg target or joint angles
  backLeg: LimbPose;
  frontLeg: LimbPose;
  backArm: LimbPose;
  frontArm: LimbPose;
  // Flag for goalkeeper gloves / hand grip
  showGloves?: boolean;
  // Squash & stretch subtle realism
  breath?: number;
  // Expression / gaze direction
  gazeUp?: number;
  // Foot orientation overrides (radians, world space)
  backFootAngle?: number;
  frontFootAngle?: number;
  // Back/front z-order swap (e.g. during bicycle kick)
  swapLegs?: boolean;
}

export interface LimbPose {
  // Mode 'fk' uses upper/lower angles relative to vertical down (0 = straight down, + = forward/right, - = backward/left)
  // Mode 'ik' uses target position in player-local space (origin at ground anchor, y negative = up)
  upper: number;
  lower: number;
  // Optional exact world/local effector target for 2-bone IK
  ikTarget?: Vec2;
  ikBendDir?: 1 | -1;
}

export interface BallState {
  visible: boolean;
  x: number; // local units relative to player ground anchor
  y: number; // height above ground (negative = up, 0 = ground minus radius)
  spin: number; // radians
  scale?: number;
  trail?: boolean;
  // Optional shot/pass speed glow intensity (0..1)
  power?: number;
}

export interface GoalState {
  visible: boolean;
  side: 'left' | 'right';
  // x position relative to player ground anchor (100-unit scale)
  x: number;
  // Net ripple amplitude & impact height
  impactTime?: number;
  impactY?: number;
}

export interface FxEvent {
  t: number; // normalized 0..1 trigger moment
  type: 'kick' | 'pass' | 'save' | 'catch' | 'tackle' | 'footstep' | 'net' | 'whistle';
  intensity: number; // 0.2..1
  x?: number; // local fx spawn x
  y?: number; // local fx spawn y
}

export interface EvaluatedFrame {
  pose: PlayerPose;
  ball: BallState;
  goal: GoalState;
  events: FxEvent[];
  phaseLabel: string;
}

export interface AnimationMeta {
  id: AnimationId;
  position: PositionId;
  nameAr: string;
  nameEn: string;
  summaryAr: string;
  durationSec: number;
  loop: boolean;
  usesGoal?: boolean;
  intensity: 'منخفضة' | 'متوسطة' | 'عالية' | 'قصوى';
  keyPhasesAr: string[];
}

export interface PositionMeta {
  id: PositionId;
  nameAr: string;
  nameEn: string;
  roleAr: string;
  defaultKit: KitConfig;
  defaultAnimation: AnimationId;
}

export interface RenderOptions {
  pitchTheme: PitchTheme;
  flipX: boolean;
  showSkeleton: boolean;
  showOnionSkin: boolean;
  showShadow: boolean;
  showGoal: boolean;
  showBall: boolean;
  showParticles: boolean;
  zoom: number;
  isGoalkeeper: boolean;
}
