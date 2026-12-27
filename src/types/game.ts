import type { Gameplay100Snapshot } from '../game/gameplay100Expansion';
export type Language = 'ar' | 'en';
export type MatchMode = '11v11';
export type WeatherMode = 'DAY' | 'SUNSET' | 'NIGHT' | 'RAIN' | 'SNOW';
export type DifficultyLevel = 'BEGINNER' | 'EASY' | 'NORMAL' | 'HARD' | 'PRO' | 'LEGEND';
export type TacticStyle =
  | 'BALANCED'
  | 'HIGH_PRESS'
  | 'COUNTER'
  | 'TIKI_TAKA'
  | 'WING_PLAY'
  | 'LONG_BALL'
  | 'LOW_BLOCK';
export type TacticMentality = 'DEFENSIVE' | 'BALANCED' | 'ATTACKING';
export type MatchTempo = 'SIM_SLOW' | 'SLOW' | 'BALANCED' | 'FAST';
export type GraphicsQuality = 'AUTO' | 'VERY_LOW' | 'SMOOTH' | 'BALANCED' | 'ULTRA';
export type PcGraphicsProfile = 'VERY_LOW' | 'LOW' | 'MEDIUM' | 'HIGH' | 'ULTRA';
export type PcDisplayMode = 'WINDOWED' | 'BORDERLESS' | 'FULLSCREEN';
export type PcTargetFps = 60 | 120 | 144 | 0;
export type PcInputProfileId = 'DEFAULT' | 'PES_CLASSIC' | 'EA_FC' | 'CUSTOM';
export type PcActionKey =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'pass'
  | 'shoot'
  | 'through'
  | 'cross'
  | 'sprint'
  | 'switchPlayer'
  | 'skill'
  | 'finesse'
  | 'chip'
  | 'driven'
  | 'closeControl'
  | 'pause';

export interface PcPlatformSettings {
  displayMode: PcDisplayMode;
  targetFps: PcTargetFps;
  monitorIndex: number;
  resolutionScale: number;
  dynamicResolution: boolean;
  graphicsProfile: PcGraphicsProfile;
  pauseOnFocusLost: boolean;
  vibrationEnabled: boolean;
  vibrationIntensity: number;
  gamepadDeadzone: number;
  gamepadSensitivity: number;
  activeInputProfile: PcInputProfileId;
  keyBindings: Record<PcActionKey, string>;
  gamepadBindings: Record<PcActionKey, number>;
}

export interface PcRuntimeTelemetry {
  fps: number;
  avgFrameTimeMs: number;
  p95FrameTimeMs: number;
  droppedFrames: number;
  heapMb: number;
  pixelRatio: number;
  profile: PcGraphicsProfile;
}
export type CameraPreset =
  | 'FIRST_PERSON'
  | 'BROADCAST'
  | 'PES_WIDE'
  | 'WIDE'
  | 'DYNAMIC'
  | 'CLOSE'
  | 'TACTICAL'
  | 'GOAL_NET'
  | 'END_TO_END'
  | 'STADIUM_HIGH';
export type PassAssist = 'MANUAL' | 'BALANCED' | 'ASSISTED';
export type AimGuideMode = 'ALWAYS' | 'ON_HOLD' | 'OFF';
export type AppScreen =
  | 'MENU'
  | 'MATCH_HUB'
  | 'PRE_MATCH'
  | 'MATCH'
  | 'SQUAD'
  | 'REWARDS'
  | 'PACKS'
  | 'STORE'
  | 'CUP'
  | 'MANAGER_CAREER'
  | 'PLAYER_CAREER'
  | 'MASTER_LEAGUE'
  | 'MULTIPLAYER'
  | 'ANIMATION_STUDIO'
  | 'ANIMATION_PACK_3D'
  | 'ENGINE_STUDIO'
  | 'SETTINGS'
  | 'ADMIN';

export type CustomEnginePresetId =
  | 'PRO_HYBRID'
  | 'ARCADE_BLITZ'
  | 'TACTICAL_REALISM'
  | 'CARTOON_ULTRA'
  | 'CUSTOM';

export interface CustomEngineProfile {
  id: CustomEnginePresetId;
  name: string;
  nameAr: string;
  ballGravityScale: number;
  ballAirDragScale: number;
  shotPowerScale: number;
  passSpeedScale: number;
  dribbleAgilityScale: number;
  sprintSpeedScale: number;
  gkReflexScale: number;
  aiTempoScale: number;
  animBlendSpeedScale: number;
  strideFrequencyScale: number;
  updatedAt: number;
}

export interface RigPoseSnapshot {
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

export interface CustomAnimationKeyframe {
  timeNorm: number;
  pose: RigPoseSnapshot;
}

export interface CustomAnimationClip {
  id: string;
  name: string;
  nameAr: string;
  durationSec: number;
  looping: boolean;
  boundState?: string;
  keyframes: CustomAnimationKeyframe[];
  updatedAt: number;
}

export type Position = 'GK' | 'CB' | 'LB' | 'RB' | 'CDM' | 'CM' | 'CAM' | 'LW' | 'RW' | 'ST';
export type Rarity = 'STANDARD' | 'ELITE' | 'EPIC' | 'LEGEND';
export type PlayingStyle =
  | 'GOAL_POACHER'
  | 'FOX_IN_BOX'
  | 'TARGET_MAN'
  | 'HOLE_PLAYER'
  | 'PLAYMAKER'
  | 'BOX_TO_BOX'
  | 'ANCHOR_MAN'
  | 'PROLIFIC_WINGER'
  | 'OFFENSIVE_FB'
  | 'BUILD_UP'
  | 'DESTROYER'
  | 'OFFENSIVE_GK'
  | 'DEFENSIVE_GK';

export type PlayerSkill =
  | 'ONE_TOUCH_PASS'
  | 'THROUGH_PASSING'
  | 'WEIGHTED_PASS'
  | 'PINPOINT_CROSS'
  | 'LONG_RANGE_SHOT'
  | 'FIRST_TIME_SHOT'
  | 'RISING_SHOT'
  | 'DIPPING_SHOT'
  | 'CHIP_SHOT'
  | 'OUTSIDE_CURLER'
  | 'DOUBLE_TOUCH'
  | 'MARSEILLE_TURN'
  | 'STEP_OVER'
  | 'DRAG_BACK'
  | 'LONG_THROW'
  | 'INTERCEPTION'
  | 'SLIDING_TACKLE'
  | 'AERIAL_SUPERIORITY'
  | 'GK_REFLEXES'
  | 'GK_1V1_SAVER';

export interface PlayerAttributes {
  pac: number;
  acc: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
  sta: number;
  cur: number;
  pos: number;
}

/** Dedicated individual AI personality driving on-pitch behavior */
export interface PlayerAIPersonality {
  riskTaking: number; // 0..1 willingness for through-balls & long shots
  passBias: number; // 0..1 pass vs dribble preference
  shootRange: number; // meters from goal willing to shoot
  pressTendency: number; // 0..1 aggressive closing down
  runFrequency: number; // 0..1 making forward runs calling for ball
  composure: number; // 0..1 resistance to pressure mistakes
  sweeperRadius: number; // GK meters off line
  widthBias: number; // 0..1 hugs touchline vs stays central
}

export interface PlayerProfile {
  id: string;
  name: string;
  nameAr: string;
  shirtName: string;
  number: number;
  position: Position;
  ovr: number;
  rarity: Rarity;
  style: PlayingStyle;
  preferredFoot: 'R' | 'L';
  heightCm: number;
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  bootColor: string;
  club: string;
  attrs: PlayerAttributes;
  skills: PlayerSkill[];
  level: number;
  faceSeed?: number;
  prototypeId?: HumanPrototypeId;
  facialHair?: FacialHairStyle;
}

export type HumanPrototypeId =
  | 'SPRINTER_LEAN'
  | 'POWER_STRIKER'
  | 'PLAYMAKER_BALANCED'
  | 'TOWER_KEEPER'
  | 'STOCKY_DRIBBLER';

export type HairStyle = 'short' | 'fade' | 'curly' | 'buzz' | 'swept' | 'undercut' | 'ponytail';
export type FacialHairStyle = 'NONE' | 'STUBBLE' | 'GOATEE' | 'FULL_BEARD';
export type FacialExpressionState = 'CALM' | 'FOCUSED' | 'EFFORT' | 'JOY' | 'PAIN';

export interface CustomCharacterProfile {
  id: string;
  name: string;
  nameAr: string;
  prototypeId: HumanPrototypeId;
  heightCm: number;
  weightKg: number;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  facialHair: FacialHairStyle;
  bootColor: string;
  updatedAt: number;
}

export interface CustomStadiumData {
  id: string;
  name: string;
  nameAr: string;
  city: string;
  cityAr: string;
  capacity: string;
  primarySeat: string;
  secondarySeat: string;
  roofColor: string;
  concreteColor: string;
  accentGlow: string;
  turfTint: string;
  crowdColors: string[];
  signature:
    | 'CLASSIC_TRUSS'
    | 'MODERN_AERO'
    | 'COLOSSEUM_BOWL'
    | 'CYBER_NIGHT'
    | 'RETRACTABLE_DOME'
    | 'TRAINING_GROUND'
    | 'LOUVERED_ROOF'
    | 'BOWL_RIM'
    | 'RED_TRUSSES'
    | 'SPIRAL_TOWERS'
    | 'GLOW_SHELL'
    | 'WEMBLEY_ARCH';
}

export interface FormationSlot {
  role: Position;
  nx: number;
  nz: number;
}

export type FormationId = '4-3-3' | '4-4-2' | '3-5-2' | '1-2-1' | '2-2' | '1-1-2';

export interface TeamKit {
  name: string;
  nameAr: string;
  shortName: string;
  primary: string;
  secondary: string;
  shorts: string;
  socks: string;
  gkPrimary: string;
  gkSecondary: string;
  accent: string;
}

export interface PitchSpec {
  mode: MatchMode;
  length: number;
  width: number;
  halfL: number;
  halfW: number;
  goalWidth: number;
  goalHeight: number;
  goalDepth: number;
  penAreaLength: number;
  penAreaWidth: number;
  goalAreaLength: number;
  goalAreaWidth: number;
  penaltySpot: number;
  centerRadius: number;
  cornerRadius: number;
  runoffX: number;
  runoffZ: number;
}

/** Realistic proportional football size: diameter 0.36m — crisp & readable yet natural next to boots */
export const BALL_RADIUS = 0.18;
export const BALL_MASS = 0.43;
export const PLAYER_BASE_HEIGHT = 1.85;

/** Grand expansive championship stadium pitch giving wide tactical lanes, sweeping diagonals & deep billowing nets */
export const PITCH_PRESETS: Record<MatchMode, PitchSpec> = {
  '11v11': {
    mode: '11v11',
    length: 140,
    width: 92,
    halfL: 70,
    halfW: 46,
    goalWidth: 11.2,
    goalHeight: 3.65,
    goalDepth: 4.3,
    penAreaLength: 21.0,
    penAreaWidth: 50,
    goalAreaLength: 7.4,
    goalAreaWidth: 23.0,
    penaltySpot: 13.2,
    centerRadius: 11.2,
    cornerRadius: 1.65,
    runoffX: 12,
    runoffZ: 11,
  },
};

export type Formation11Id =
  | '4-3-3'
  | '4-2-3-1'
  | '4-4-2'
  | '4-3-2-1'
  | '3-5-2'
  | '3-4-3'
  | '5-3-2'
  | '4-1-4-1'
  | '4-2-2-2'
  | '4-3-1-2';

export type IndividualInstructionId =
  | 'DEFAULT'
  | 'ATTACKING_FB'
  | 'DEFENSIVE_FB'
  | 'DEEP_PLAYMAKER'
  | 'BOX_TO_BOX'
  | 'ANCHOR_MAN'
  | 'TARGET_MAN'
  | 'POACHER'
  | 'FALSE_NINE'
  | 'CREATIVE_PLAYMAKER'
  | 'ROAMING_FLANK'
  | 'HOLE_PLAYER'
  | 'DESTROYER';

export interface CustomFormationSlotOverride {
  role?: Position;
  nx: number;
  nz: number;
}

export const FORMATION_11_IDS: readonly Formation11Id[] = [
  '4-3-3',
  '4-2-3-1',
  '4-4-2',
  '4-3-2-1',
  '3-5-2',
  '3-4-3',
  '5-3-2',
  '4-1-4-1',
  '4-2-2-2',
  '4-3-1-2',
] as const;

export const FORMATIONS_11: Record<Formation11Id, FormationSlot[]> = {
  '4-3-3': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.66, nz: -0.72 },
    { role: 'CB', nx: -0.74, nz: -0.25 },
    { role: 'CB', nx: -0.74, nz: 0.25 },
    { role: 'RB', nx: -0.66, nz: 0.72 },
    { role: 'CDM', nx: -0.47, nz: 0 },
    { role: 'CM', nx: -0.34, nz: -0.38 },
    { role: 'CM', nx: -0.34, nz: 0.38 },
    { role: 'LW', nx: -0.14, nz: -0.68 },
    { role: 'ST', nx: -0.09, nz: 0 },
    { role: 'RW', nx: -0.14, nz: 0.68 },
  ],
  '4-2-3-1': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.67, nz: -0.73 },
    { role: 'CB', nx: -0.75, nz: -0.25 },
    { role: 'CB', nx: -0.75, nz: 0.25 },
    { role: 'RB', nx: -0.67, nz: 0.73 },
    { role: 'CDM', nx: -0.50, nz: -0.24 },
    { role: 'CDM', nx: -0.50, nz: 0.24 },
    { role: 'LW', nx: -0.28, nz: -0.68 },
    { role: 'CAM', nx: -0.28, nz: 0 },
    { role: 'RW', nx: -0.28, nz: 0.68 },
    { role: 'ST', nx: -0.09, nz: 0 },
  ],
  '4-4-2': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.68, nz: -0.72 },
    { role: 'CB', nx: -0.74, nz: -0.24 },
    { role: 'CB', nx: -0.74, nz: 0.24 },
    { role: 'RB', nx: -0.68, nz: 0.72 },
    { role: 'LW', nx: -0.38, nz: -0.70 },
    { role: 'CM', nx: -0.42, nz: -0.22 },
    { role: 'CM', nx: -0.42, nz: 0.22 },
    { role: 'RW', nx: -0.38, nz: 0.70 },
    { role: 'ST', nx: -0.10, nz: -0.23 },
    { role: 'ST', nx: -0.10, nz: 0.23 },
  ],
  '4-3-2-1': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.67, nz: -0.72 },
    { role: 'CB', nx: -0.75, nz: -0.25 },
    { role: 'CB', nx: -0.75, nz: 0.25 },
    { role: 'RB', nx: -0.67, nz: 0.72 },
    { role: 'CM', nx: -0.46, nz: -0.42 },
    { role: 'CDM', nx: -0.51, nz: 0 },
    { role: 'CM', nx: -0.46, nz: 0.42 },
    { role: 'CAM', nx: -0.26, nz: -0.32 },
    { role: 'CAM', nx: -0.26, nz: 0.32 },
    { role: 'ST', nx: -0.09, nz: 0 },
  ],
  '3-5-2': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'CB', nx: -0.74, nz: -0.44 },
    { role: 'CB', nx: -0.76, nz: 0 },
    { role: 'CB', nx: -0.74, nz: 0.44 },
    { role: 'LB', nx: -0.42, nz: -0.76 },
    { role: 'CDM', nx: -0.48, nz: -0.18 },
    { role: 'CAM', nx: -0.28, nz: 0 },
    { role: 'CDM', nx: -0.48, nz: 0.18 },
    { role: 'RB', nx: -0.42, nz: 0.76 },
    { role: 'ST', nx: -0.09, nz: -0.23 },
    { role: 'ST', nx: -0.09, nz: 0.23 },
  ],
  '3-4-3': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'CB', nx: -0.74, nz: -0.44 },
    { role: 'CB', nx: -0.76, nz: 0 },
    { role: 'CB', nx: -0.74, nz: 0.44 },
    { role: 'LB', nx: -0.43, nz: -0.72 },
    { role: 'CM', nx: -0.45, nz: -0.20 },
    { role: 'CM', nx: -0.45, nz: 0.20 },
    { role: 'RB', nx: -0.43, nz: 0.72 },
    { role: 'LW', nx: -0.16, nz: -0.64 },
    { role: 'ST', nx: -0.09, nz: 0 },
    { role: 'RW', nx: -0.16, nz: 0.64 },
  ],
  '5-3-2': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.64, nz: -0.76 },
    { role: 'CB', nx: -0.75, nz: -0.38 },
    { role: 'CB', nx: -0.77, nz: 0 },
    { role: 'CB', nx: -0.75, nz: 0.38 },
    { role: 'RB', nx: -0.64, nz: 0.76 },
    { role: 'CM', nx: -0.42, nz: -0.42 },
    { role: 'CDM', nx: -0.48, nz: 0 },
    { role: 'CM', nx: -0.42, nz: 0.42 },
    { role: 'ST', nx: -0.11, nz: -0.24 },
    { role: 'ST', nx: -0.11, nz: 0.24 },
  ],
  '4-1-4-1': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.68, nz: -0.72 },
    { role: 'CB', nx: -0.75, nz: -0.25 },
    { role: 'CB', nx: -0.75, nz: 0.25 },
    { role: 'RB', nx: -0.68, nz: 0.72 },
    { role: 'CDM', nx: -0.53, nz: 0 },
    { role: 'LW', nx: -0.32, nz: -0.70 },
    { role: 'CM', nx: -0.35, nz: -0.24 },
    { role: 'CM', nx: -0.35, nz: 0.24 },
    { role: 'RW', nx: -0.32, nz: 0.70 },
    { role: 'ST', nx: -0.09, nz: 0 },
  ],
  '4-2-2-2': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.67, nz: -0.72 },
    { role: 'CB', nx: -0.75, nz: -0.25 },
    { role: 'CB', nx: -0.75, nz: 0.25 },
    { role: 'RB', nx: -0.67, nz: 0.72 },
    { role: 'CDM', nx: -0.49, nz: -0.24 },
    { role: 'CDM', nx: -0.49, nz: 0.24 },
    { role: 'CAM', nx: -0.29, nz: -0.52 },
    { role: 'CAM', nx: -0.29, nz: 0.52 },
    { role: 'ST', nx: -0.10, nz: -0.22 },
    { role: 'ST', nx: -0.10, nz: 0.22 },
  ],
  '4-3-1-2': [
    { role: 'GK', nx: -0.94, nz: 0 },
    { role: 'LB', nx: -0.67, nz: -0.72 },
    { role: 'CB', nx: -0.75, nz: -0.25 },
    { role: 'CB', nx: -0.75, nz: 0.25 },
    { role: 'RB', nx: -0.67, nz: 0.72 },
    { role: 'CM', nx: -0.44, nz: -0.44 },
    { role: 'CDM', nx: -0.50, nz: 0 },
    { role: 'CM', nx: -0.44, nz: 0.44 },
    { role: 'CAM', nx: -0.26, nz: 0 },
    { role: 'ST', nx: -0.09, nz: -0.24 },
    { role: 'ST', nx: -0.09, nz: 0.24 },
  ],
};

export const FORMATIONS_5: Record<'1-2-1' | '2-2' | '1-1-2', FormationSlot[]> = {
  '1-2-1': [
    { role: 'GK', nx: -0.90, nz: 0 },
    { role: 'CB', nx: -0.62, nz: 0 },
    { role: 'CM', nx: -0.36, nz: -0.52 },
    { role: 'CM', nx: -0.36, nz: 0.52 },
    { role: 'ST', nx: -0.12, nz: 0 },
  ],
  '2-2': [
    { role: 'GK', nx: -0.90, nz: 0 },
    { role: 'CB', nx: -0.60, nz: -0.36 },
    { role: 'CB', nx: -0.60, nz: 0.36 },
    { role: 'ST', nx: -0.16, nz: -0.38 },
    { role: 'ST', nx: -0.16, nz: 0.38 },
  ],
  '1-1-2': [
    { role: 'GK', nx: -0.90, nz: 0 },
    { role: 'CB', nx: -0.66, nz: 0 },
    { role: 'CAM', nx: -0.38, nz: 0 },
    { role: 'LW', nx: -0.14, nz: -0.46 },
    { role: 'RW', nx: -0.14, nz: 0.46 },
  ],
};

export const TEMPO_MULTIPLIERS: Record<MatchTempo, number> = {
  SIM_SLOW: 0.78,
  SLOW: 0.88,
  BALANCED: 1.0,
  FAST: 1.12,
};

export type KitVariantSlot = 'HOME' | 'AWAY' | 'THIRD' | 'CUSTOM';

export type MatchContextType = 'FRIENDLY' | 'CUP' | 'LOCAL_MP' | 'REMOTE_LAN' | 'TRAINING';

export type ControlMode = 'AUTO' | 'TOUCH' | 'DESKTOP';

export type TrainingDrill = 'FREE_PLAY' | 'SHOOTING' | 'CORNERS' | 'FREE_KICKS' | 'PENALTIES';

export type ShotAnglePreset =
  | 'AUTO'
  | 'LOW_DRIVEN_R'
  | 'LOW_DRIVEN_L'
  | 'TOP_90_R'
  | 'TOP_90_L'
  | 'FINESSE_CURVE'
  | 'CHIP_LOB'
  | 'CENTER_POWER';

export interface TrainingStats {
  attempts: number;
  goals: number;
  saved: number;
  missed: number;
  streak: number;
  bestStreak: number;
  passesCompleted: number;
}

export interface GameSettings {
  language: Language;
  mode: MatchMode;
  weather: WeatherMode;
  difficulty: DifficultyLevel;
  tempo: MatchTempo;
  camera: CameraPreset;
  passAssist: PassAssist;
  aimGuides: AimGuideMode;
  matchMinutes: number;
  soundEnabled: boolean;
  soundVolume: number;
  commentaryEnabled: boolean;
  showOffsideLine: boolean;
  formation11: Formation11Id;
  formation5: '1-2-1' | '2-2' | '1-1-2';
  customFormationPositions?: Partial<Record<Formation11Id, Array<CustomFormationSlotOverride | null>>>;
  individualInstructions?: Record<string, IndividualInstructionId>;
  captainId?: string;
  cornerTakerId?: string;
  freeKickTakerId?: string;
  penaltyTakerId?: string;
  coachId: string;
  tacticRunsBehind: boolean;
  tacticQuickCounter: boolean;
  tacticLongShotDefense: boolean;
  homeTeamId?: string;
  awayTeamId?: string;
  homeKitSlot?: KitVariantSlot;
  awayKitSlot?: KitVariantSlot;
  homeKitColorOverride?: string;
  awayKitColorOverride?: string;
  homeSecondaryColorOverride?: string;
  awaySecondaryColorOverride?: string;
  homeShortsColorOverride?: string;
  awayShortsColorOverride?: string;
  homeGkColorOverride?: string;
  awayGkColorOverride?: string;
  homeUseClubSquad?: boolean;
  controlMode?: ControlMode;
  tacticStyle?: TacticStyle;
  graphicsQuality?: GraphicsQuality;
  stadiumId?: string;
  fpv5v5Enabled?: boolean;
  crowdChantsEnabled?: boolean;
  tacticLineHeight?: number;
  tacticWidth?: number;
  tacticCompactness?: number;
  tacticAggression?: number;
  tacticPressing?: 'DROP_BACK' | 'BALANCED' | 'PRESS_HEAVY_TOUCH' | 'CONSTANT_PRESS';
  tacticBuildUp?: 'POSSESSION' | 'BALANCED' | 'LONG_DIRECT';
  tacticChanceCreation?: 'PATIENT' | 'DIRECT_PASSES' | 'FORWARD_RUNS';
  tacticFullbackJoin?: boolean;
  tacticCdmDrop?: boolean;
  mobileHaptics?: boolean;
  floatingJoystick?: boolean;
  mobileBatterySaver?: boolean;
  fpsTarget30?: boolean;
  skillSlowMotion?: boolean;
  skillSlowMoScale?: number;
  menuMusicEnabled?: boolean;
  pc?: PcPlatformSettings;
}

export type ClubCrestShape = 'SHIELD' | 'CROWN' | 'STAR' | 'HEX';

export interface CustomClubIdentity {
  clubName: string;
  clubNameAr: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  shortsColor: string;
  socksColor: string;
  gkPrimaryColor: string;
  accentColor: string;
  crestShape: ClubCrestShape;
}

export const DEFAULT_PC_SETTINGS: PcPlatformSettings = {
  displayMode: 'BORDERLESS',
  targetFps: 60,
  monitorIndex: 0,
  resolutionScale: 1,
  dynamicResolution: true,
  graphicsProfile: 'HIGH',
  pauseOnFocusLost: true,
  vibrationEnabled: true,
  vibrationIntensity: 0.85,
  gamepadDeadzone: 0.16,
  gamepadSensitivity: 1.0,
  activeInputProfile: 'DEFAULT',
  keyBindings: {
    moveUp: 'KeyW',
    moveDown: 'KeyS',
    moveLeft: 'KeyA',
    moveRight: 'KeyD',
    pass: 'KeyJ',
    shoot: 'KeyL',
    through: 'KeyU',
    cross: 'KeyI',
    sprint: 'ShiftLeft',
    switchPlayer: 'Tab',
    skill: 'KeyK',
    finesse: 'KeyZ',
    chip: 'KeyH',
    driven: 'KeyC',
    closeControl: 'KeyG',
    pause: 'Escape',
  },
  gamepadBindings: {
    moveUp: 12,
    moveDown: 13,
    moveLeft: 14,
    moveRight: 15,
    pass: 0,
    shoot: 1,
    cross: 2,
    through: 3,
    switchPlayer: 4,
    sprint: 5,
    closeControl: 6,
    finesse: 7,
    pause: 9,
    skill: 10,
    chip: 6,
    driven: 7,
  },
};

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'ar',
  mode: '11v11',
  weather: 'NIGHT',
  difficulty: 'NORMAL',
  tempo: 'SLOW',
  camera: 'BROADCAST',
  passAssist: 'BALANCED',
  aimGuides: 'ON_HOLD',
  matchMinutes: 3,
  soundEnabled: true,
  soundVolume: 0.72,
  commentaryEnabled: true,
  showOffsideLine: false,
  formation11: '4-3-3',
  formation5: '1-2-1',
  coachId: 'coach_counter',
  tacticRunsBehind: true,
  tacticQuickCounter: true,
  tacticLongShotDefense: true,
  homeTeamId: 'team_real_madrid',
  awayTeamId: 'team_barcelona',
  homeUseClubSquad: false,
  controlMode: 'AUTO',
  graphicsQuality: 'AUTO',
  fpv5v5Enabled: false,
  crowdChantsEnabled: true,
  mobileHaptics: true,
  floatingJoystick: true,
  mobileBatterySaver: false,
  skillSlowMotion: true,
  skillSlowMoScale: 0.42,
  menuMusicEnabled: true,
  pc: {
    ...DEFAULT_PC_SETTINGS,
    keyBindings: { ...DEFAULT_PC_SETTINGS.keyBindings },
    gamepadBindings: { ...DEFAULT_PC_SETTINGS.gamepadBindings },
  },
};

export type MatchPhase =
  | 'MENU_SHOWCASE'
  | 'INTRO_CINEMATIC'
  | 'KICKOFF'
  | 'PLAYING'
  | 'THROW_IN'
  | 'CORNER'
  | 'GOAL_KICK'
  | 'FREE_KICK'
  | 'PENALTY'
  | 'OFFSIDE'
  | 'GOAL_CELEBRATION'
  | 'HALFTIME'
  | 'FULLTIME';

export type TeamSide = 'home' | 'away';

export interface MinimapSnapshot {
  halfL: number;
  halfW: number;
  ballX: number;
  ballZ: number;
  players: Array<{
    x: number;
    z: number;
    team: TeamSide;
    active: boolean;
    hasBall: boolean;
    isGK: boolean;
  }>;
}

export type HighlightType =
  | 'GOAL'
  | 'SAVE'
  | 'POST_HIT'
  | 'PENALTY'
  | 'YELLOW_CARD'
  | 'RED_CARD'
  | 'OFFSIDE'
  | 'CORNER';

export interface MatchHighlight {
  id: string;
  type: HighlightType;
  minute: number;
  team: TeamSide;
  playerName: string;
  playerNameAr: string;
  x: number;
  z: number;
  detail: string;
  detailAr: string;
  replayClipId?: string;
}

export type ReplayCameraMode = 'TV' | 'BEHIND_GOAL' | 'ORBIT' | 'AERIAL';
export type ReplayClipType = 'GOAL' | 'SAVE' | 'POST_HIT';

export interface ReplayClipSummary {
  id: string;
  type: ReplayClipType;
  minute: number;
  half: 1 | 2;
  team: TeamSide;
  scorerName: string;
  scorerNameAr: string;
  shotKmh: number;
  shotStyle?: ShotStyle;
  scoreHomeAtMoment: number;
  scoreAwayAtMoment: number;
  durationSec: number;
  frameCount: number;
  goalX: number;
  goalZ: number;
}

export interface ReplayPlaybackState {
  active: boolean;
  reelOpen: boolean;
  clipId: string | null;
  clipIndex: number;
  totalClips: number;
  progress: number;
  speed: number;
  paused: boolean;
  camera: ReplayCameraMode;
  loop: boolean;
  autoAdvance: boolean;
  filter: 'GOALS' | 'ALL';
}

export interface MatchStats {
  homeScore: number;
  awayScore: number;
  homeShots: number;
  awayShots: number;
  homeOnTarget: number;
  awayOnTarget: number;
  homePasses: number;
  awayPasses: number;
  homePossessionTicks: number;
  awayPossessionTicks: number;
  homeSaves: number;
  awaySaves: number;
  homeTackles: number;
  awayTackles: number;
  homeCorners: number;
  awayCorners: number;
  homeThrowIns: number;
  awayThrowIns: number;
  homeFouls: number;
  awayFouls: number;
  homeOffsides: number;
  awayOffsides: number;
  homeYellowCards: number;
  awayYellowCards: number;
  homeRedCards: number;
  awayRedCards: number;
}

export interface MatchSnapshot {
  phase: MatchPhase;
  half: 1 | 2;
  clockSeconds: number;
  scoreHome: number;
  scoreAway: number;
  paused: boolean;
  activePlayerName: string;
  activePlayerNumber: number;
  activePlayerStamina: number;
  activePlayerHasBall: boolean;
  activePlayerRole: Position;
  hasTeamPossession: boolean;
  setPieceTeam: TeamSide | null;
  lastEventText: string;
  commentaryText: string;
  lastScorerName: string;
  lastScorerTeam: TeamSide | null;
  lastScorerPlayer?: PlayerProfile | null;
  chargeType: 'NONE' | 'SHOT' | 'PASS' | 'THROUGH' | 'CROSS' | 'THROW';
  chargePower: number;
  inThrowIn: boolean;
  inThrowInHuman: boolean;
  inCorner?: boolean;
  inCornerHuman?: boolean;
  cornerRoutine?: CornerRoutine;
  inKickoffHuman?: boolean;
  inFreeKickHuman?: boolean;
  inPenaltyHuman?: boolean;
  inGoalKickHuman?: boolean;
  freeKickStyle?: FreeKickStyle;
  penaltyRunUpStyle?: PenaltyRunUpStyle;
  setPieceTakerName?: string;
  penGkMindGameDir?: number;
  weatherMode?: WeatherMode;
  shotElevation?: number;
  shotCurve?: number;
  shotStyle?: ShotStyle;
  freeKickAimZ?: number;
  freeKickGoalWidth?: number;
  onlineRole?: 'HOST' | 'GUEST' | null;
  onlineRoomCode?: string;
  onlinePingMs?: number;
  onlineConnected?: boolean;
  onlinePeerLeft?: boolean;
  stats: MatchStats;
  homeKit: TeamKit;
  awayKit: TeamKit;
  minimap: MinimapSnapshot;
  speedKmh: number;
  lastShotKmh: number;
  coinsAwarded: number;
  isLocalMP: boolean;
  awayActiveName: string;
  activeSkillLabel: string;
  skillSlowMoActive?: boolean;
  introProgress: number;
  homeTeamName: string;
  awayTeamName: string;
  coachName?: string;
  coachTacticLabel?: string;
  teamChemistry?: number;
  subsRemaining?: number;
  suggestedSub?: SuggestedSubInfo | null;
  counterAttackActive?: boolean;
  addedMinutes?: number;
  highlights?: MatchHighlight[];
  activePlayerScreenX?: number;
  activePlayerScreenY?: number;
  isTraining?: boolean;
  trainingDrill?: TrainingDrill;
  trainingStats?: TrainingStats;
  tacticStyle?: TacticStyle;
  tacticMentality?: TacticMentality;
  fps?: number;
  graphicsTier?: 'VERY_LOW' | 'SMOOTH' | 'BALANCED' | 'ULTRA';
  passCombo?: number;
  tifoActive?: boolean;
  matchUpActive?: boolean;
  gkRushing?: boolean;
  lastCardEvent?: RefereeCardEvent | null;
  motmName?: string;
  motmRating?: number;
  motmTeam?: TeamSide;
  homeMomentum?: number;
  homeFireActive?: boolean;
  homePassCombo?: number;
  activePlayerTier?: 'ICON' | 'STAR' | 'PRO' | 'BASE';
  activePlayerOvr?: number;
  acrobaticReady?: boolean;
  offsideTrapActive?: boolean;
  activeCamera?: CameraPreset;
  ballStyle?: 'CLASSIC' | 'GOLD' | 'NEON' | 'FIRE';
  celebrationStyle?: string;
  fireReady?: boolean;
  challengeLabel?: string;
  challengeProgress?: string;
  challengeRewardCoins?: number;
  challengeCompleted?: boolean;
  bonusCoinsEarned?: number;
  dribbleMode?: string;
  animState?: string;
  tacticLineHeight?: number;
  tacticWidth?: number;
  tacticPressing?: string;
  tacticBuildUp?: string;
  tacticFullbackJoin?: boolean;
  tacticCdmDrop?: boolean;
  playerLabels?: ProjectedPlayerLabel[];
  trainingOpponentMode?: TrainingOpponentMode;
  trainingShotPreset?: ShotAnglePreset;
  trainingAutoAngles?: boolean;
  lastGkSaveAnim?: string;
  goalProbabilityPct?: number;
  varReview?: VarReviewState | null;
  replayActive?: boolean;
  replayProgress?: number;
  replayAvailable?: boolean;
  replayClips?: ReplayClipSummary[];
  replayState?: ReplayPlaybackState;
  pcTelemetry?: PcRuntimeTelemetry;
  gameplay100?: Gameplay100Snapshot;
  /** Developer-only tactical visualization overlay (populated only when toggled via Alt+D). */
  aiDebugOverlay?: AIDebugOverlaySnapshot;
}

export interface AIDebugPlayerNode {
  id: string;
  team: TeamSide;
  position: string;
  role: string;
  screenX: number;
  screenY: number;
  targetScreenX: number;
  targetScreenY: number;
  markScreenX?: number;
  markScreenY?: number;
  confidence: number;
  crowded: boolean;
}

export interface AIDebugPassLink {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  open: boolean;
}

export interface AIDebugOverlaySnapshot {
  enabled: boolean;
  homeClusters: number;
  awayClusters: number;
  homeAvgSpacing: number;
  awayAvgSpacing: number;
  players: AIDebugPlayerNode[];
  passingLinks: AIDebugPassLink[];
}

export type TrainingOpponentMode = 'SOLO' | 'AI';

export interface VarReviewState {
  id: string;
  type: 'OFFSIDE' | 'GOAL_CHECK' | 'PENALTY_CHECK';
  verdict: 'OFFSIDE' | 'ONSIDE_GOAL' | 'PENALTY_CONFIRMED';
  marginCm: number;
  offsideLineX: number;
  attackerX: number;
  ballX: number;
  spotZ: number;
  team: TeamSide;
}

export interface ProjectedPlayerLabel {
  id: string;
  name: string;
  shirtNumber: number;
  team: TeamSide;
  screenX: number; // 0..1 normalized viewport X
  screenY: number; // 0..1 normalized viewport Y
  isActive: boolean;
  isCarrier: boolean;
  distanceScale: number;
}

export interface RefereeCardEvent {
  id: string;
  team: TeamSide;
  playerName: string;
  type: 'YELLOW' | 'SECOND_YELLOW' | 'RED';
}

export type ShotStyle =
  | 'NORMAL'
  | 'FINESSE'
  | 'CHIP'
  | 'DRIVEN'
  | 'STUNNING'
  | 'RISING'
  | 'DIPPING'
  | 'BLITZ_CURLER';

export interface RemoteGuestInput {
  mx: number;
  mz: number;
  sprint: boolean;
  pass: boolean;
  shoot: boolean;
  through: boolean;
  cross?: boolean;
  finesse?: boolean;
  chip?: boolean;
  driven?: boolean;
  stunning?: boolean;
  skill?: boolean;
  slide?: boolean;
  switchP?: boolean;
  blitz?: boolean;
  doubleTouch?: boolean;
  powerShot?: boolean;
  matchUp?: boolean;
  shotElev?: number;
  shotCurve?: number;
}

export interface OnlineRoomPlayer {
  id: string;
  uid?: string;
  name: string;
  teamId: string;
  ready: boolean;
  role: 'HOST' | 'GUEST';
}

export interface OnlineRoomInfo {
  code: string;
  status: 'LOBBY' | 'PLAYING';
  mode: MatchMode;
  weather: WeatherMode;
  stadiumId: string;
  matchMinutes: number;
  isPublic: boolean;
  host: OnlineRoomPlayer | null;
  guest: OnlineRoomPlayer | null;
  updatedAt: number;
}

export interface OnlineEmoteEvent {
  id: string;
  fromRole: 'HOST' | 'GUEST';
  fromName: string;
  emote: string;
}

export interface PackDefinition {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  cost: number;
  gpCost?: number;
  cardCount: number;
  odds: Record<Rarity, number>;
  accent: string;
}

export interface CoachPackDefinition {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  cost: number;
  gpCost?: number;
  cardCount: number;
  odds: Record<Rarity, number>;
  accent: string;
}

export interface PackOpeningRecord {
  id: string;
  packId: string;
  packNameAr: string;
  timestamp: number;
  cost: number;
  playerIds: string[];
  refundCoins: number;
}

export interface CupProgress {
  round: 1 | 2 | 3 | 4; // 1: QF, 2: SF, 3: Final, 4: Champion
  wins: number;
  titles: number;
  eliminated: boolean;
}

export interface DailyRewardTier {
  day: number; // 1..7
  coins: number;
  gp: number;
  packId?: string;
  labelEn: string;
  labelAr: string;
}

export interface SaveData {
  coins: number;
  gp: number;
  lastDailyClaimDate: string;
  dailyStreak: number;
  ownedPlayerIds: string[];
  ownedCoachIds: string[];
  lineup11Ids: string[];
  lineup5Ids: string[];
  playerLevels: Record<string, number>;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsScored: number;
  packHistory: PackOpeningRecord[];
  cup: CupProgress;
  settings: GameSettings;
  claimedEventIds?: string[];
  claimedGiftIds?: string[];
  engineProfile?: CustomEngineProfile;
  customAnimations?: CustomAnimationClip[];
  customStadiums?: CustomStadiumData[];
  customCharacters?: CustomCharacterProfile[];
  customClub?: CustomClubIdentity;
}

export interface LiveGameSettings {
  coinMultiplier: number;
  gpMultiplier: number;
  defaultWeather: WeatherMode;
  gkSaveCap: number;
  bonusPackDiscountPct: number;
  announcementAr: string;
  announcementEn: string;
  maintenanceNotice: boolean;
}

export interface LiveEvent {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  badgeAr: string;
  badgeEn: string;
  rewardCoins: number;
  rewardGp: number;
  accent: string;
  active: boolean;
  createdAt: number;
}

export interface CustomPackConfig {
  id: string;
  kind: 'PLAYER' | 'COACH';
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  cost: number;
  gpCost?: number;
  cardCount: number;
  odds: Record<Rarity, number>;
  accent: string;
  active: boolean;
  createdAt: number;
}

export interface LiveGiftDrop {
  id: string;
  titleAr: string;
  titleEn: string;
  coins: number;
  gp: number;
  active: boolean;
  createdAt: number;
}

export interface LiveConfig {
  settings: LiveGameSettings;
  events: LiveEvent[];
  customPacks: CustomPackConfig[];
  gifts: LiveGiftDrop[];
  updatedAt: number;
}

export interface LiveBroadcastMessage {
  id: string;
  messageAr: string;
  messageEn: string;
  accent: string;
  ts: number;
}

export type CornerRoutine = 'NEAR_POST' | 'FAR_POST' | 'SHORT' | 'ROUTINE';
export type FreeKickStyle = 'AUTO' | 'CURLED' | 'POWER' | 'KNUCKLEBALL' | 'LOW' | 'INDIRECT';
export type PenaltyRunUpStyle = 'STANDARD' | 'STUTTER' | 'POWER_RUNUP';

export interface SuggestedSubInfo {
  slotIndex: number;
  outPlayerId: string;
  outName: string;
  outNameAr: string;
  outStamina: number;
  outPosition: string;
  inPlayerId: string;
  inName: string;
  inNameAr: string;
  inOvr: number;
  inPosition: string;
}

export interface VirtualInputState {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  passHeld: boolean;
  throughHeld: boolean;
  shootHeld: boolean;
  finesseShot?: boolean;
  chipHeld?: boolean;
  drivenHeld?: boolean;
  stunningHeld?: boolean;
  blitzCurlHeld?: boolean;
  shieldHeld?: boolean;
  shotElevation?: number; // -1 (low driven/dipping) .. 0 (normal) .. +1 (rising/loft/chip)
  shotCurve?: number; // -1 (curl left) .. 0 .. +1 (curl right)
  crossHeld: boolean;
  pressHeld: boolean;
  matchUpHeld?: boolean;
  gkRushHeld?: boolean;
  skillQueued: boolean;
  slideQueued: boolean;
  switchQueued: boolean;
}
