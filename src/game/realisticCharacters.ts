import type * as THREE from 'three';
import type {
  CustomCharacterProfile,
  FacialExpressionState,
  FacialHairStyle,
  HairStyle,
  HumanPrototypeId,
  PlayerProfile,
} from '../types/game';
import type { PlayerRig } from './models';

export interface HumanPrototypeSpec {
  id: HumanPrototypeId;
  labelEn: string;
  labelAr: string;
  shoulderScale: number;
  chestDepthScale: number;
  waistScale: number;
  thighScale: number;
  calfScale: number;
  armScale: number;
  armLengthMult: number;
  legLengthMult: number;
  headScale: number;
  gaitPostureLean: number;
  strideLiftMult: number;
}

/** 5 Realistic Human Footballer Anatomical Prototypes */
export const HUMAN_PROTOTYPES: Record<HumanPrototypeId, HumanPrototypeSpec> = {
  SPRINTER_LEAN: {
    id: 'SPRINTER_LEAN',
    labelEn: 'Explosive Sprinter',
    labelAr: 'عدّاء جناح رشيق',
    shoulderScale: 0.96,
    chestDepthScale: 0.94,
    waistScale: 0.90,
    thighScale: 0.98,
    calfScale: 0.96,
    armScale: 0.92,
    armLengthMult: 1.0,
    legLengthMult: 1.03,
    headScale: 0.98,
    gaitPostureLean: 0.045,
    strideLiftMult: 1.08,
  },
  POWER_STRIKER: {
    id: 'POWER_STRIKER',
    labelEn: 'Power Athlete',
    labelAr: 'مهاجم/مدافع قوي البنية',
    shoulderScale: 1.08,
    chestDepthScale: 1.07,
    waistScale: 1.03,
    thighScale: 1.09,
    calfScale: 1.06,
    armScale: 1.07,
    armLengthMult: 1.01,
    legLengthMult: 1.0,
    headScale: 1.0,
    gaitPostureLean: 0.02,
    strideLiftMult: 0.98,
  },
  PLAYMAKER_BALANCED: {
    id: 'PLAYMAKER_BALANCED',
    labelEn: 'Technical Playmaker',
    labelAr: 'صانع ألعاب متوازن',
    shoulderScale: 1.0,
    chestDepthScale: 1.0,
    waistScale: 0.97,
    thighScale: 1.0,
    calfScale: 1.0,
    armScale: 0.98,
    armLengthMult: 1.0,
    legLengthMult: 1.0,
    headScale: 0.99,
    gaitPostureLean: -0.015,
    strideLiftMult: 1.01,
  },
  TOWER_KEEPER: {
    id: 'TOWER_KEEPER',
    labelEn: 'Athletic Goalkeeper',
    labelAr: 'حارس مرمى طويل القامة',
    shoulderScale: 1.09,
    chestDepthScale: 1.04,
    waistScale: 1.01,
    thighScale: 1.03,
    calfScale: 1.02,
    armScale: 1.04,
    armLengthMult: 1.07,
    legLengthMult: 1.03,
    headScale: 0.97,
    gaitPostureLean: 0.03,
    strideLiftMult: 0.96,
  },
  STOCKY_DRIBBLER: {
    id: 'STOCKY_DRIBBLER',
    labelEn: 'Low-CG Dribbler',
    labelAr: 'مراوغ بمركز ثقل منخفض',
    shoulderScale: 0.98,
    chestDepthScale: 1.02,
    waistScale: 0.98,
    thighScale: 1.07,
    calfScale: 1.08,
    armScale: 0.97,
    armLengthMult: 0.97,
    legLengthMult: 0.96,
    headScale: 1.01,
    gaitPostureLean: 0.055,
    strideLiftMult: 1.04,
  },
};

export interface IndividualFaceIdentity {
  seed: number;
  jawWidthMult: number;
  jawDropMult: number;
  cheekboneWidthMult: number;
  noseWidthMult: number;
  noseLengthMult: number;
  browThicknessMult: number;
  browAngleRad: number;
  eyeSpacingMult: number;
  earScaleMult: number;
  skinWarmthShift: number;
  facialHair: FacialHairStyle;
  hairStyleOverride: HairStyle;
}

export interface CharacterMorphResult {
  prototype: HumanPrototypeSpec;
  face: IndividualFaceIdentity;
  bodyWeightMult: number;
}

export type CharacterLodTier = 'HIGH' | 'MEDIUM' | 'LOW';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function hashPlayerSeed(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededFloat(seed: number, salt: number): number {
  let x = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x85ebca6b) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

/** Pick one of the 5 human anatomical prototypes + deterministic individual facial anatomy */
export function resolveCharacterAnatomy(
  player: PlayerProfile,
  isGK: boolean,
  customChars?: ReadonlyArray<CustomCharacterProfile>,
): CharacterMorphResult {
  const custom = customChars?.find((c) => c.id === player.id || c.name === player.name);

  let protoId: HumanPrototypeId;
  if (custom?.prototypeId && HUMAN_PROTOTYPES[custom.prototypeId]) {
    protoId = custom.prototypeId;
  } else if (isGK || player.position === 'GK') {
    protoId = 'TOWER_KEEPER';
  } else if (player.heightCm <= 174 && player.attrs.dri >= 84) {
    protoId = 'STOCKY_DRIBBLER';
  } else if (player.attrs.phy >= 83 || player.heightCm >= 186) {
    protoId = 'POWER_STRIKER';
  } else if (player.attrs.pac >= 88 && (player.position === 'LW' || player.position === 'RW' || player.position === 'ST')) {
    protoId = 'SPRINTER_LEAN';
  } else {
    protoId = 'PLAYMAKER_BALANCED';
  }

  const prototype = HUMAN_PROTOTYPES[protoId];
  const seed = hashPlayerSeed(`${player.id}_${player.name}_${player.number}`);
  const r1 = seededFloat(seed, 1);
  const r2 = seededFloat(seed, 2);
  const r3 = seededFloat(seed, 3);
  const r4 = seededFloat(seed, 4);
  const r5 = seededFloat(seed, 5);
  const r6 = seededFloat(seed, 6);
  const r7 = seededFloat(seed, 7);
  const r8 = seededFloat(seed, 8);
  const r9 = seededFloat(seed, 9);

  const facialRoll = seededFloat(seed, 10);
  const defaultFacialHair: FacialHairStyle =
    facialRoll < 0.42
      ? 'NONE'
      : facialRoll < 0.72
      ? 'STUBBLE'
      : facialRoll < 0.88
      ? 'GOATEE'
      : 'FULL_BEARD';

  const facialHair: FacialHairStyle = custom?.facialHair ?? defaultFacialHair;
  const hairStyleOverride: HairStyle = custom?.hairStyle ?? player.hairStyle;

  const weightNorm = custom?.weightKg
    ? clamp((custom.weightKg - 64) / 28, 0, 1)
    : clamp((player.attrs.phy - 55) / 44, 0, 1);

  return {
    prototype,
    bodyWeightMult: clamp(0.94 + weightNorm * 0.13, 0.92, 1.12),
    face: {
      seed,
      jawWidthMult: 0.90 + r1 * 0.22,
      jawDropMult: 0.92 + r2 * 0.18,
      cheekboneWidthMult: 0.93 + r3 * 0.15,
      noseWidthMult: 0.86 + r4 * 0.30,
      noseLengthMult: 0.90 + r5 * 0.24,
      browThicknessMult: 0.85 + r6 * 0.42,
      browAngleRad: (r7 - 0.5) * 0.16,
      eyeSpacingMult: 0.92 + r8 * 0.16,
      earScaleMult: 0.88 + r9 * 0.24,
      skinWarmthShift: (r3 - 0.5) * 0.08,
      facialHair,
      hairStyleOverride,
    },
  };
}

/** Smooth Foot IK + Ground Anti-Slip Compensation so planted cleats stay flush at y >= 0 */
export function solveFootIKAndGrounding(params: {
  basePelvisY: number;
  leftThighRotX: number;
  leftKneeRotX: number;
  rightThighRotX: number;
  rightKneeRotX: number;
  totalHeightScale: number;
  legLengthMult: number;
}): {
  pelvisYOffset: number;
  leftAnklePitch: number;
  rightAnklePitch: number;
  minFootHeightM: number;
} {
  const thighLen = 0.455 * params.legLengthMult * params.totalHeightScale;
  const shinLen = 0.488 * params.legLengthMult * params.totalHeightScale;
  const hipWorldY = (0.945 + params.basePelvisY) * params.totalHeightScale;

  // Forward kinematics vertical drop for left and right cleats
  const lKneeY = hipWorldY - Math.cos(params.leftThighRotX) * thighLen;
  const lFootY = lKneeY - Math.cos(params.leftThighRotX + params.leftKneeRotX) * shinLen;

  const rKneeY = hipWorldY - Math.cos(params.rightThighRotX) * thighLen;
  const rFootY = rKneeY - Math.cos(params.rightThighRotX + params.rightKneeRotX) * shinLen;

  const lowestFootY = Math.min(lFootY, rFootY);
  // Lift or subtly seat pelvis so the lowest boot never clips underground OR hovers mid-sprint unfairly
  let pelvisYOffset = 0;
  if (lowestFootY < 0.0) {
    pelvisYOffset = (-lowestFootY + 0.004) / Math.max(0.75, params.totalHeightScale);
  } else if (lowestFootY > 0.025 && params.basePelvisY <= 0.08 && params.leftKneeRotX < 0.9 && params.rightKneeRotX < 0.9) {
    pelvisYOffset = -Math.min(0.055, (lowestFootY - 0.012) * 0.68) / Math.max(0.75, params.totalHeightScale);
  }

  // Natural ankle counter-pitch keeps the cleat parallel to turf on plant phase
  const leftAnklePitch = clamp(-(params.leftThighRotX + params.leftKneeRotX) * 0.32, -0.34, 0.34);
  const rightAnklePitch = clamp(-(params.rightThighRotX + params.rightKneeRotX) * 0.32, -0.34, 0.34);

  return {
    pelvisYOffset: clamp(pelvisYOffset, -0.07, 0.16),
    leftAnklePitch,
    rightAnklePitch,
    minFootHeightM: Math.max(0, lowestFootY + pelvisYOffset * params.totalHeightScale),
  };
}

/** Smooth Eye Tracking, Natural Periodic Blinking & Dynamic Facial Expression updater (zero GC) */
export function updateFacialExpressionAndEyeTracking(
  rig: PlayerRig,
  params: {
    expression: FacialExpressionState;
    lookTargetX: number;
    lookTargetY: number;
    lookTargetZ: number;
    playerX: number;
    playerZ: number;
    playerYaw: number;
    clockSec: number;
    lod: CharacterLodTier;
    slotSeed?: number;
    isSurprised?: boolean;
    stamina?: number;
  },
): void {
  if (params.lod === 'LOW') return;

  const seedOffset = ((params.slotSeed ?? 0) * 1.37) % 3.6;
  const blinkPeriod = 3.6;
  const blinkLocal = (params.clockSec + seedOffset) % blinkPeriod;
  const isBlinking = blinkLocal < 0.14;
  const blinkClose = isBlinking ? Math.sin((blinkLocal / 0.14) * Math.PI) : 0;
  const surpriseEyeScale = params.isSurprised ? 1.18 : 1.0;
  const eyeScaleY = clamp((1 - blinkClose * 0.88) * surpriseEyeScale, 0.08, 1.25);

  // Eye Tracking toward ball / target within realistic anatomical socket range
  if (rig.leftEye && rig.rightEye) {
    const dx = params.lookTargetX - params.playerX;
    const dz = params.lookTargetZ - params.playerZ;
    const dist = Math.hypot(dx, dz) || 1;
    const worldBearing = Math.atan2(dx, dz);
    let relYaw = worldBearing - params.playerYaw;
    while (relYaw > Math.PI) relYaw -= Math.PI * 2;
    while (relYaw < -Math.PI) relYaw += Math.PI * 2;
    const gazeYaw = clamp(relYaw * 0.42, -0.28, 0.28);
    const dy = params.lookTargetY - 1.65;
    const gazePitch = clamp(-Math.atan2(dy, dist) * 0.45, -0.22, 0.22);

    rig.leftEye.rotation.y = Math.PI / 2 + gazeYaw;
    rig.rightEye.rotation.y = Math.PI / 2 + gazeYaw;
    rig.leftEye.rotation.z = gazePitch;
    rig.rightEye.rotation.z = gazePitch;
    rig.leftEye.scale.y = eyeScaleY;
    rig.rightEye.scale.y = eyeScaleY;
  }

  // Facial Expressions on brow & mouth meshes
  if (rig.browRidge) {
    const baseY = 0.132;
    if (params.isSurprised) {
      rig.browRidge.position.y = baseY + 0.011;
      rig.browRidge.rotation.z = 0;
    } else if (params.expression === 'EFFORT') {
      rig.browRidge.position.y = baseY - 0.004;
      rig.browRidge.rotation.z = 0.07;
    } else if (params.expression === 'JOY') {
      rig.browRidge.position.y = baseY + 0.007;
      rig.browRidge.rotation.z = 0;
    } else if (params.expression === 'PAIN') {
      rig.browRidge.position.y = baseY - 0.006;
      rig.browRidge.rotation.z = -0.095;
    } else if (params.expression === 'FOCUSED') {
      rig.browRidge.position.y = baseY - 0.002;
      rig.browRidge.rotation.z = 0.04;
    } else {
      rig.browRidge.position.y = baseY + Math.sin(params.clockSec * 1.4 + seedOffset) * 0.0012;
      rig.browRidge.rotation.z = 0;
    }
  }

  if (rig.mouthMesh) {
    const fatigueBreath =
      params.stamina !== undefined && params.stamina < 45
        ? Math.abs(Math.sin(params.clockSec * 4.8 + seedOffset)) * 0.42
        : 0;
    if (params.isSurprised) {
      rig.mouthMesh.scale.set(0.95, 1.9, 1.0);
    } else if (params.expression === 'JOY') {
      rig.mouthMesh.scale.set(1.36, 1.52, 1.0);
    } else if (params.expression === 'EFFORT') {
      rig.mouthMesh.scale.set(1.08, 1.65 + fatigueBreath * 0.35, 1.0);
    } else if (params.expression === 'PAIN') {
      rig.mouthMesh.scale.set(0.88, 1.38, 1.0);
    } else if (params.expression === 'FOCUSED') {
      rig.mouthMesh.scale.set(0.96, 0.78 + fatigueBreath, 1.0);
    } else {
      rig.mouthMesh.scale.set(1.04, 0.72 + fatigueBreath, 1.0);
    }
  }
}

/** Dynamic Clothing Sway (jersey hem & sleeve inertia without clipping inside legs/torso) */
export function applyDynamicClothingPhysics(
  rig: PlayerRig,
  params: {
    localFwdSpeed: number;
    localRightSpeed: number;
    leanPitch: number;
    stridePhase: number;
    lod: CharacterLodTier;
  },
): void {
  if (!rig.jerseyHem || params.lod === 'LOW') return;

  // Jersey hem trails smoothly opposite velocity vector and kicks up slightly during sprint stride
  const absFwd = Math.min(10, Math.abs(params.localFwdSpeed));
  const absSide = Math.min(6, Math.abs(params.localRightSpeed));
  const strideRipple = Math.sin(params.stridePhase * 2) * (0.015 + absFwd * 0.004);
  const trailRotX = clamp(-params.localFwdSpeed * 0.014 - params.leanPitch * 0.25 + strideRipple, -0.14, 0.14);
  const trailRotZ = clamp(params.localRightSpeed * 0.016, -0.12, 0.12);

  rig.jerseyHem.rotation.x = trailRotX;
  rig.jerseyHem.rotation.z = trailRotZ;
  // Slightly flare radial scale on air drag so hem stays cleanly OUTSIDE pelvis/shorts (never clips inside)
  const flare = 1.0 + clamp((absFwd + absSide) * 0.0045, 0, 0.055);
  rig.jerseyHem.scale.set(1.08 * flare, 1.0, 0.80 * flare);
}

/** Apply Character LOD Tier so close-up cameras get max detail & distant players keep ultra-fast 60fps */
export function applyCharacterLodTier(rig: PlayerRig, distToCamera: number): CharacterLodTier {
  const tier: CharacterLodTier = distToCamera < 24 ? 'HIGH' : distToCamera < 56 ? 'MEDIUM' : 'LOW';
  if (rig.lodDetailGroup) {
    rig.lodDetailGroup.visible = tier === 'HIGH';
  }
  if (rig.facialDetailGroup) {
    rig.facialDetailGroup.visible = tier !== 'LOW';
  }
  return tier;
}

/** Resolve live facial expression from match gameplay context */
export function resolveFacialExpression(params: {
  isCelebrating: boolean;
  isDisappointed: boolean;
  fallTimer: number;
  staggerTimer: number;
  kickAnimTimer: number;
  isSprinting: boolean;
  hasBall: boolean;
  stamina: number;
}): FacialExpressionState {
  if (params.isCelebrating) return 'JOY';
  if (params.fallTimer > 0 || params.staggerTimer > 0.2 || params.isDisappointed) return 'PAIN';
  if (params.kickAnimTimer > 0 || params.isSprinting || params.stamina < 28) return 'EFFORT';
  if (params.hasBall) return 'FOCUSED';
  return 'CALM';
}

export interface CharacterValidationResult {
  compatible: boolean;
  errors: string[];
  warnings: string[];
  requiredBonesPresent: number;
}

export const REQUIRED_PLAYER_RIG_BONES = [
  'root',
  'body',
  'torso',
  'head',
  'leftArm',
  'rightArm',
  'leftForearm',
  'rightForearm',
  'leftLeg',
  'rightLeg',
  'leftShin',
  'rightShin',
] as const;

/** Verify custom character profile & Three.js PlayerRig bone compatibility across WebGL / Electron / Android */
export function validateCharacterCompatibility(
  profile: Partial<CustomCharacterProfile>,
  rig?: PlayerRig,
): CharacterValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!profile.name || profile.name.trim().length < 2) {
    errors.push('Character name must be at least 2 characters');
  }
  if (profile.heightCm !== undefined && (profile.heightCm < 155 || profile.heightCm > 212)) {
    errors.push('Height out of realistic human range (155..212 cm)');
  }
  if (profile.weightKg !== undefined && (profile.weightKg < 52 || profile.weightKg > 110)) {
    errors.push('Weight out of realistic human range (52..110 kg)');
  }
  if (profile.prototypeId && !HUMAN_PROTOTYPES[profile.prototypeId]) {
    errors.push(`Unknown prototypeId: ${String(profile.prototypeId)}`);
  }

  let requiredBonesPresent: number = REQUIRED_PLAYER_RIG_BONES.length;
  if (rig) {
    requiredBonesPresent = 0;
    for (const bone of REQUIRED_PLAYER_RIG_BONES) {
      if ((rig as unknown as Record<string, THREE.Object3D | undefined>)[bone]) {
        requiredBonesPresent++;
      } else {
        errors.push(`Missing required rig bone: ${bone}`);
      }
    }
    if (!rig.leftEye || !rig.rightEye) {
      warnings.push('Eye tracking meshes missing — gaze tracking will be skipped');
    }
    if (!rig.jerseyHem) {
      warnings.push('Dynamic cloth hem mesh missing — jersey sway disabled');
    }
  }

  return {
    compatible: errors.length === 0,
    errors,
    warnings,
    requiredBonesPresent,
  };
}

/** Parse & validate user-imported JSON character blueprint safely */
export function parseCustomCharacterJson(raw: string): {
  ok: boolean;
  character?: CustomCharacterProfile;
  error?: string;
} {
  try {
    const parsed = JSON.parse(raw) as Partial<CustomCharacterProfile>;
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Invalid JSON object' };
    }
    const candidate: CustomCharacterProfile = {
      id: typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id.trim() : `char_${Date.now()}`,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Custom Pro Player',
      nameAr: typeof parsed.nameAr === 'string' && parsed.nameAr.trim() ? parsed.nameAr.trim() : 'لاعب بشري مخصص',
      prototypeId:
        parsed.prototypeId && HUMAN_PROTOTYPES[parsed.prototypeId] ? parsed.prototypeId : 'PLAYMAKER_BALANCED',
      heightCm: typeof parsed.heightCm === 'number' ? clamp(Math.round(parsed.heightCm), 158, 208) : 182,
      weightKg: typeof parsed.weightKg === 'number' ? clamp(Math.round(parsed.weightKg), 55, 105) : 77,
      skinTone: typeof parsed.skinTone === 'string' ? parsed.skinTone : '#d49a6a',
      hairStyle: (parsed.hairStyle as HairStyle) ?? 'fade',
      hairColor: typeof parsed.hairColor === 'string' ? parsed.hairColor : '#1f1a16',
      facialHair: (parsed.facialHair as FacialHairStyle) ?? 'STUBBLE',
      bootColor: typeof parsed.bootColor === 'string' ? parsed.bootColor : '#0ea5e9',
      updatedAt: Date.now(),
    };
    const check = validateCharacterCompatibility(candidate);
    if (!check.compatible) {
      return { ok: false, error: check.errors.join('; ') };
    }
    return { ok: true, character: candidate };
  } catch {
    return { ok: false, error: 'Failed to parse JSON' };
  }
}
