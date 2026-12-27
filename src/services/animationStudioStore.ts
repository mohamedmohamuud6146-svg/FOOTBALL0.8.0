import {
  computeTargetPoseForState,
  createNeutralPose,
  type AnimationContext,
  type AnimationStateId,
} from '../game/animationSystem';
import { getAnimationClipMeta } from '../game/animationLibrary';
import { DRIBBLE_SKILL_LIBRARY, mapAnimationStateToDribbleSkillId } from '../game/dribbleSkillAnimations';
import { createNeutralPoseSnapshot } from '../game/customEngine';
import type { CustomAnimationClip, CustomAnimationKeyframe, RigPoseSnapshot } from '../types/game';

export const BINDABLE_MATCH_STATES: Array<{ id: AnimationStateId; ar: string; en: string }> = [
  { id: 'CELEB_ARMS_RAISED', ar: 'احتفال الهدف (رفع اليدين)', en: 'Goal Celebration (Arms Raised)' },
  { id: 'CELEB_KNEE_SLIDE', ar: 'احتفال الانزلاق على الركبة', en: 'Goal Celebration (Knee Slide)' },
  { id: 'CELEB_POINT_CROWD', ar: 'احتفال الإشارة للجماهير', en: 'Goal Celebration (Point Crowd)' },
  { id: 'SHOOT_LOW_DRIVEN', ar: 'تسديدة أرضية زاحفة (Low Driven)', en: 'Low Driven Ground Shot' },
  { id: 'SHOOT_POWER', ar: 'تسديدة صاروخية زاوية 90 (Power)', en: 'Top-90 Power Shot' },
  { id: 'SHOOT_FINESSE', ar: 'تسديدة مقوسة (Finesse)', en: 'Finesse Shot' },
  { id: 'SHOOT_CURLED', ar: 'تسديدة كيرل (Blitz Curl)', en: 'Blitz Curled Shot' },
  { id: 'SHOOT_GROUND', ar: 'تسديدة أرضية عادية', en: 'Standard Ground Shot' },
  { id: 'SHOOT_CHIP', ar: 'تسديدة لوب ساقطة (Chip)', en: 'Chip / Lob Shot' },
  { id: 'SHOOT_VOLLEY', ar: 'تسديدة على الطائر (Volley)', en: 'Volley Shot' },
  { id: 'DRIB_DOUBLE_TOUCH', ar: 'دبل تاتش (لا كروكيتا)', en: 'Double Touch (La Croqueta)' },
  { id: 'DRIB_BALL_ROLL', ar: 'الدربل وسحب الكرة بباطن القدم', en: 'Sole Ball-Roll Dribble' },
  { id: 'DRIB_STEPOVER', ar: 'ستب أوفر (مقص المراوغة)', en: 'Single Stepover (Scissors)' },
  { id: 'DRIB_ROULETTE', ar: 'دوران روليت 360°', en: 'Marseille 360° Roulette' },
  { id: 'DRIB_ELASTICO', ar: 'إيلاستيكو (فليب فلاب)', en: 'Elastico (Flip-Flap)' },
  { id: 'DRIB_RAINBOW_FLICK', ar: 'رينبو فليك (قوس قزح)', en: 'Rainbow Flick' },
  { id: 'DRIB_DRAG_BACK', ar: 'سحب الكرة للخلف (دراج باك)', en: 'Drag-Back Turn' },
  { id: 'DRIB_CRUYFF_TURN', ar: 'دوران كرويف', en: 'Cruyff Turn' },
  { id: 'DRIB_BODY_FEINT', ar: 'تمويه الجسم وإسقاط الكتف', en: 'Body Feint & Shoulder Drop' },
  { id: 'DRIB_SKILL_EXEC', ar: 'تنفيذ مهارة المراوغة', en: 'Skill Move Execution' },
  { id: 'DRIB_NORMAL', ar: 'الجري والمراوغة بالكرة', en: 'Running Dribble' },
  { id: 'DRIB_SPRINT', ar: 'انطلاق سريع بالكرة (Sprint)', en: 'Sprint Dribble' },
  { id: 'DRIB_CLOSE', ar: 'مراوغة ولمسات ضيقة', en: 'Close-Control Dribble' },
  { id: 'PASS_CROSS', ar: 'رفعة عرضية من الطرف', en: 'Wing Cross Delivery' },
  { id: 'PASS_THROUGH', ar: 'تمريرة بينية (Through)', en: 'Through Pass' },
  { id: 'GK_TOP_CORNER_FLY', ar: 'تصدي تفاعلي: طيران للزاوية العليا', en: 'GK Top-Corner Flying Save' },
  { id: 'GK_PENALTY_SAVE', ar: 'التصدي لركلة جزاء حاسمة', en: 'GK Penalty Kick Save' },
  { id: 'GK_DOUBLE_REFLEX', ar: 'التصدي برد فعل مزدوج', en: 'GK Double Reflex Save' },
  { id: 'GK_SPLIT_BLOCK', ar: 'التصدي بالقدمين (إغلاق الزاوية)', en: 'GK Kick-Split Block' },
  { id: 'GK_CHEST_SCOOP', ar: 'التصدي بالصدر والالتقاط الآمن', en: 'GK Chest Cushion Scoop' },
  { id: 'GK_SAVE_ONE_HAND', ar: 'تصدي الحارس بيد واحدة', en: 'GK One-Hand Save' },
  { id: 'GK_DIVE_HIGH', ar: 'قفزة وتصدي عالي للحارس', en: 'GK High Dive Save' },
  { id: 'GK_DIVE_LOW', ar: 'تمدد وتصدي أرضي للحارس', en: 'GK Low Dive Save' },
  { id: 'IDLE_READY', ar: 'وقفة الاستعداد', en: 'Ready Stance' },
];

export function createSamplePreviewContext(stridePhase: number, clockSec: number): AnimationContext {
  return {
    isGK: false,
    gkAnim: 'NONE',
    gkAnimTimer: 0.28,
    diveTimer: 0.28,
    diveDir: 1,
    isThrowing: false,
    isCelebrating: false,
    acrobaticKind: 'NONE',
    bicycleTimer: 0.26,
    headerTimer: 0.22,
    slideTimer: 0.24,
    standingTackleTimer: 0.16,
    fallTimer: 0.26,
    fallKind: 'NONE',
    recoveryTimer: 0.22,
    staggerTimer: 0.18,
    contactLeanTimer: 0.18,
    contactLeanDir: 1,
    blitzAnimTimer: 0,
    crossAnimTimer: 0,
    doubleTouchTimer: 0,
    kickAnimTimer: 0.18,
    kickFoot: 1,
    actionAnimState: null,
    actionAnimTimer: 0.18,
    controlTouchAnim: null,
    controlTouchTimer: 0.16,
    skillTimer: 0.24,
    skillType: 'STEP_OVER',
    skillPhase: 'EXECUTION',
    isChargingShot: false,
    chargePower: 0.72,
    hasBall: true,
    dribbleMode: 'DIRECTIONAL_DRIBBLE',
    gait: 'RUN',
    turnType: 'NONE',
    speed: 5.6,
    sprintSpeed: 8.6,
    stamina: 88,
    leanPitch: 0.08,
    leanBank: 0,
    stridePhase,
    raiseHand: false,
    nearOppThreat: false,
    clockSec,
    slotIndex: 0,
    dribbleFoot: 1,
  };
}

export function configurePreviewContextForState(
  ctx: AnimationContext,
  stateId: AnimationStateId,
  phaseNorm: number,
  durationSec: number,
  diveDir: number = 1,
): void {
  const t = Math.max(0, Math.min(1, phaseNorm));
  const dur = Math.max(0.25, durationSec);
  const remaining = Math.max(0.001, (1 - t) * dur);
  ctx.diveDir = diveDir < 0 ? -1 : 1;
  ctx.isGK = stateId.startsWith('GK_');
  ctx.isCelebrating = stateId.startsWith('CELEB_');
  if (ctx.isGK) {
    ctx.gkAnim = stateId.slice(3);
    ctx.diveTimer = remaining;
    ctx.gkAnimTimer = remaining;
    ctx.recoveryTimer = remaining;
    if (stateId === 'GK_IDLE' || stateId === 'GK_READY') {
      ctx.diveTimer = 0;
      ctx.speed = 0;
    } else if (stateId === 'GK_STEP_SHUFFLE' || stateId === 'GK_SIDE_STEP' || stateId === 'GK_FORWARD_MOVE' || stateId === 'GK_POS_ADJUST') {
      ctx.diveTimer = 0;
      ctx.speed = 2.4;
    } else if (stateId === 'GK_GET_UP' || stateId === 'GK_REBOUND_RECOVERY' || stateId === 'GK_CATCH' || stateId === 'GK_CATCH_LOW' || stateId === 'GK_CROSS_CLAIM' || stateId === 'GK_JUMP_CATCH' || stateId === 'GK_ONE_ON_ONE' || stateId === 'GK_RUSH_SPREAD' || stateId === 'GK_GOAL_KICK' || stateId === 'GK_THROW_PUNT') {
      ctx.diveTimer = 0;
    }
  }
  if (stateId.startsWith('SHOOT_') || stateId.startsWith('PASS_')) {
    const shotDur = stateId === 'SHOOT_CHIP' ? 0.42 : 0.36;
    const shotRem = Math.max(0.001, (1 - t) * shotDur);
    ctx.hasBall = t < 0.38;
    ctx.kickFoot = diveDir < 0 ? -1 : 1;
    ctx.actionAnimState = stateId;
    ctx.actionAnimTimer = shotRem;
    ctx.kickAnimTimer = shotRem;
    ctx.blitzAnimTimer = stateId === 'SHOOT_FINESSE' || stateId === 'SHOOT_CURLED' ? shotRem : 0;
    ctx.crossAnimTimer = stateId === 'PASS_CROSS' ? shotRem : 0;
    ctx.chargePower = stateId === 'SHOOT_POWER' ? 0.92 : stateId === 'SHOOT_LOW_DRIVEN' ? 0.82 : 0.68;
    ctx.speed = 4.2;
  } else if (stateId === 'DRIB_NORMAL' || stateId === 'DRIB_SPRINT' || stateId === 'DRIB_CLOSE') {
    ctx.hasBall = true;
    ctx.dribbleFoot = t % 0.5 < 0.25 ? 1 : -1;
    ctx.dribbleMode = stateId === 'DRIB_CLOSE' ? 'CLOSE_CONTROL' : stateId === 'DRIB_SPRINT' ? 'SPRINT_DRIBBLE' : 'DIRECTIONAL_DRIBBLE';
    ctx.speed = stateId === 'DRIB_SPRINT' ? 7.8 : stateId === 'DRIB_CLOSE' ? 3.2 : 5.2;
  }
  const dribbleSkillId = mapAnimationStateToDribbleSkillId(stateId);
  if (dribbleSkillId !== null) {
    const spec = DRIBBLE_SKILL_LIBRARY[dribbleSkillId];
    const skillRemaining = Math.max(0.001, (1 - t) * spec.durationSec);
    ctx.hasBall = true;
    ctx.kickFoot = diveDir < 0 ? -1 : 1;
    ctx.dribbleFoot = diveDir < 0 ? -1 : 1;
    ctx.doubleTouchTimer = stateId === 'DRIB_DOUBLE_TOUCH' ? skillRemaining : 0;
    ctx.skillTimer = skillRemaining;
    ctx.skillPhase = t < 0.32 ? 'START' : t > 0.78 ? 'RECOVERY' : 'EXECUTION';
    ctx.skillType =
      stateId === 'DRIB_DOUBLE_TOUCH'
        ? 'DOUBLE_TOUCH'
        : stateId === 'DRIB_BALL_ROLL'
        ? diveDir < 0
          ? 'BALL_ROLL_LEFT'
          : 'BALL_ROLL_RIGHT'
        : stateId === 'DRIB_STEPOVER'
        ? 'SINGLE_STEPOVER'
        : stateId === 'DRIB_ROULETTE'
        ? 'ROULETTE'
        : stateId === 'DRIB_ELASTICO'
        ? diveDir < 0
          ? 'REVERSE_ELASTICO'
          : 'ELASTICO'
        : stateId === 'DRIB_RAINBOW_FLICK'
        ? 'RAINBOW_FLICK'
        : stateId === 'DRIB_DRAG_BACK'
        ? 'DRAG_BACK'
        : stateId === 'DRIB_CRUYFF_TURN'
        ? 'CRUYFF_TURN'
        : 'BODY_FEINT';
    ctx.proSkillId = ctx.skillType as typeof ctx.proSkillId;
    ctx.dribbleMode = 'AGILE_DRIBBLE';
    ctx.speed = 4.6;
  } else if (stateId === 'DRIB_SKILL_EXEC') {
    ctx.hasBall = true;
    ctx.kickFoot = diveDir < 0 ? -1 : 1;
    ctx.skillTimer = remaining;
    ctx.skillPhase = t < 0.32 ? 'START' : t > 0.78 ? 'RECOVERY' : 'EXECUTION';
    ctx.skillType = 'SINGLE_STEPOVER';
    ctx.proSkillId = 'SINGLE_STEPOVER';
  }
}

export function sampleEngineStateToCustomClip(
  stateId: AnimationStateId,
  customName?: string,
  customNameAr?: string,
  boundState?: string,
): CustomAnimationClip {
  const meta = getAnimationClipMeta(stateId);
  const sampleCount = stateId.startsWith('GK_') || mapAnimationStateToDribbleSkillId(stateId) !== null ? 7 : 5;
  const pose = createNeutralPose();
  const keyframes: CustomAnimationKeyframe[] = [];

  for (let i = 0; i < sampleCount; i++) {
    const timeNorm = Number((i / (sampleCount - 1)).toFixed(2));
    const ctx = createSamplePreviewContext(timeNorm * Math.PI * 2, timeNorm * meta.durationSec);
    configurePreviewContextForState(ctx, stateId, timeNorm, meta.durationSec, 1);
    computeTargetPoseForState(stateId, ctx, pose);
    keyframes.push({
      timeNorm,
      pose: { ...pose },
    });
  }

  return {
    id: `anim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: customName?.trim() || `${stateId} Custom`,
    nameAr: customNameAr?.trim() || `حركة مخصصة (${stateId})`,
    durationSec: Number(Math.max(0.25, Math.min(4.0, meta.durationSec)).toFixed(2)),
    looping: meta.looping,
    boundState: boundState || undefined,
    keyframes,
    updatedAt: Date.now(),
  };
}

export function createBlankCustomClip(name = 'New Football Motion', nameAr = 'حركة كرة جديدة'): CustomAnimationClip {
  const neutral = createNeutralPoseSnapshot();
  return {
    id: `anim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    nameAr,
    durationSec: 0.8,
    looping: true,
    keyframes: [
      { timeNorm: 0, pose: { ...neutral } },
      { timeNorm: 0.5, pose: { ...neutral, torsoRotX: 0.16, rightArmRotX: -0.65, leftLegRotX: 0.35 } },
      { timeNorm: 1, pose: { ...neutral } },
    ],
    updatedAt: Date.now(),
  };
}

export function addKeyframeToClip(
  clip: CustomAnimationClip,
  timeNorm: number,
  pose: RigPoseSnapshot,
): CustomAnimationClip {
  const clampedT = Number(Math.max(0, Math.min(1, timeNorm)).toFixed(2));
  const filtered = clip.keyframes.filter((k) => Math.abs(k.timeNorm - clampedT) > 0.02);
  const nextFrames = [...filtered, { timeNorm: clampedT, pose: { ...pose } }].sort(
    (a, b) => a.timeNorm - b.timeNorm,
  );
  return {
    ...clip,
    keyframes: nextFrames,
    updatedAt: Date.now(),
  };
}

export function removeKeyframeFromClip(
  clip: CustomAnimationClip,
  index: number,
): CustomAnimationClip {
  if (clip.keyframes.length <= 1) return clip;
  const nextFrames = clip.keyframes.filter((_, i) => i !== index);
  return {
    ...clip,
    keyframes: nextFrames,
    updatedAt: Date.now(),
  };
}

export function mirrorPoseLeftRight(pose: RigPoseSnapshot): RigPoseSnapshot {
  return {
    ...pose,
    bodyRotY: -pose.bodyRotY,
    bodyRotZ: -pose.bodyRotZ,
    torsoRotY: -pose.torsoRotY,
    torsoRotZ: -pose.torsoRotZ,
    headRotY: -pose.headRotY,
    leftArmRotX: pose.rightArmRotX,
    leftArmRotZ: -pose.rightArmRotZ,
    rightArmRotX: pose.leftArmRotX,
    rightArmRotZ: -pose.leftArmRotZ,
    leftForearmRotX: pose.rightForearmRotX,
    rightForearmRotX: pose.leftForearmRotX,
    leftLegRotX: pose.rightLegRotX,
    leftLegRotZ: -pose.rightLegRotZ,
    rightLegRotX: pose.leftLegRotX,
    rightLegRotZ: -pose.leftLegRotZ,
    leftShinRotX: pose.rightShinRotX,
    rightShinRotX: pose.leftShinRotX,
  };
}

export function parseCustomClipJson(rawText: string): { ok: boolean; clip?: CustomAnimationClip; error?: string } {
  try {
    const parsed = JSON.parse(rawText) as Partial<CustomAnimationClip>;
    if (!parsed || !Array.isArray(parsed.keyframes) || parsed.keyframes.length === 0) {
      return { ok: false, error: 'Missing keyframes array' };
    }
    const neutral = createNeutralPoseSnapshot();
    const cleanFrames: CustomAnimationKeyframe[] = parsed.keyframes
      .slice(0, 32)
      .map((kf) => ({
        timeNorm:
          typeof kf.timeNorm === 'number' && Number.isFinite(kf.timeNorm)
            ? Math.max(0, Math.min(1, kf.timeNorm))
            : 0,
        pose: { ...neutral, ...(kf.pose ?? {}) },
      }))
      .sort((a, b) => a.timeNorm - b.timeNorm);

    return {
      ok: true,
      clip: {
        id: typeof parsed.id === 'string' && parsed.id.trim() ? parsed.id.slice(0, 48) : `anim_${Date.now()}`,
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.slice(0, 48) : 'Imported Motion',
        nameAr: typeof parsed.nameAr === 'string' && parsed.nameAr.trim() ? parsed.nameAr.slice(0, 48) : 'حركة مستوردة',
        durationSec:
          typeof parsed.durationSec === 'number' && Number.isFinite(parsed.durationSec)
            ? Math.max(0.2, Math.min(4.0, parsed.durationSec))
            : 0.8,
        looping: parsed.looping !== false,
        boundState: typeof parsed.boundState === 'string' ? parsed.boundState : undefined,
        keyframes: cleanFrames,
        updatedAt: Date.now(),
      },
    };
  } catch {
    return { ok: false, error: 'Invalid JSON syntax' };
  }
}
