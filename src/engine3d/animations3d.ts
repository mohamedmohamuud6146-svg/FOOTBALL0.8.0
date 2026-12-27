import * as THREE from 'three';
import { getAnimationMeta } from '../engine/catalog';
import { AnimationId } from '../engine/types';
import { Evaluated3DFrame, Pose3D } from './types3d';

type Tuple3 = [number, number, number];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function easeIO(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeIn(t: number): number {
  return t * t * t;
}

function lerp3(a: Tuple3, b: Tuple3, t: number): Tuple3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function basePose3D(o?: Partial<Pose3D>): Pose3D {
  return {
    rootPos: [0, 0.965, 0],
    rootRot: [0, 0, 0],
    spine: [0.06, 0, 0],
    chest: [0.04, 0, 0],
    neck: [-0.04, 0, 0],
    head: [0, 0, 0],
    hipL: [-0.06, 0, 0.04],
    kneeL: [0.12, 0, 0],
    ankleL: [-0.04, 0, 0],
    hipR: [0.06, 0, -0.04],
    kneeR: [0.12, 0, 0],
    ankleR: [-0.04, 0, 0],
    shoulderL: [0.08, 0, 0.14],
    elbowL: [-0.45, 0, 0],
    wristL: [0, 0, 0],
    shoulderR: [-0.08, 0, -0.14],
    elbowR: [-0.45, 0, 0],
    wristR: [0, 0, 0],
    showGloves: false,
    ...o,
  };
}

function lerpPose3D(a: Pose3D, b: Pose3D, t: number): Pose3D {
  return {
    rootPos: lerp3(a.rootPos, b.rootPos, t),
    rootRot: lerp3(a.rootRot, b.rootRot, t),
    spine: lerp3(a.spine, b.spine, t),
    chest: lerp3(a.chest, b.chest, t),
    neck: lerp3(a.neck, b.neck, t),
    head: lerp3(a.head, b.head, t),
    hipL: lerp3(a.hipL, b.hipL, t),
    kneeL: lerp3(a.kneeL, b.kneeL, t),
    ankleL: lerp3(a.ankleL, b.ankleL, t),
    hipR: lerp3(a.hipR, b.hipR, t),
    kneeR: lerp3(a.kneeR, b.kneeR, t),
    ankleR: lerp3(a.ankleR, b.ankleR, t),
    shoulderL: lerp3(a.shoulderL, b.shoulderL, t),
    elbowL: lerp3(a.elbowL, b.elbowL, t),
    wristL: lerp3(a.wristL, b.wristL, t),
    shoulderR: lerp3(a.shoulderR, b.shoulderR, t),
    elbowR: lerp3(a.elbowR, b.elbowR, t),
    wristR: lerp3(a.wristR, b.wristR, t),
    showGloves: b.showGloves ?? a.showGloves,
  };
}

interface Keyframe3D {
  t: number;
  pose: Pose3D;
  ease?: 'linear' | 'inOut' | 'out' | 'in';
  phase?: string;
}

function sampleKeyframes3D(frames: Keyframe3D[], t: number): { pose: Pose3D; phase: string } {
  if (t <= frames[0].t) return { pose: frames[0].pose, phase: frames[0].phase ?? '' };
  for (let i = 0; i < frames.length - 1; i++) {
    const a = frames[i];
    const b = frames[i + 1];
    if (t >= a.t && t <= b.t) {
      const span = Math.max(0.0001, b.t - a.t);
      let u = (t - a.t) / span;
      if (b.ease === 'out') u = easeOut(u);
      else if (b.ease === 'in') u = easeIn(u);
      else if (b.ease !== 'linear') u = easeIO(u);
      return { pose: lerpPose3D(a.pose, b.pose, u), phase: a.phase ?? '' };
    }
  }
  return { pose: frames[frames.length - 1].pose, phase: frames[frames.length - 1].phase ?? '' };
}

// Parametric 3D grounded running cycle
function evalRunCycle3D(
  phase: number,
  opts: {
    stride: number;
    kneeLift: number;
    backKick: number;
    armSwing: number;
    lean: number;
    bounce: number;
    baseY: number;
    headScan?: number;
  }
): Pose3D {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const s2 = Math.sin(phase + Math.PI);
  const c2 = Math.cos(phase + Math.PI);

  // Remember right-hand X rule: negative hip.x swings leg FORWARD (+Z), positive swings BACKWARD (-Z)
  const hipLX = -s * opts.stride - 0.12;
  const hipRX = -s2 * opts.stride - 0.12;
  const kneeLX = clamp(Math.max(0, c) * opts.kneeLift + Math.max(0, -s) * opts.backKick + 0.15, 0.12, 1.85);
  const kneeRX = clamp(Math.max(0, c2) * opts.kneeLift + Math.max(0, -s2) * opts.backKick + 0.15, 0.12, 1.85);

  const shLX = -s2 * opts.armSwing;
  const shRX = -s * opts.armSwing;
  const elLX = -clamp(0.95 + s2 * 0.48, 0.45, 1.78);
  const elRX = -clamp(0.95 + s * 0.48, 0.45, 1.78);

  const bounceY = Math.cos(phase * 2) * opts.bounce;

  return basePose3D({
    rootPos: [0, opts.baseY + bounceY, 0],
    rootRot: [opts.lean * 0.3, s * 0.08, 0],
    spine: [opts.lean * 0.45, -s * 0.16, 0],
    chest: [opts.lean * 0.25, -s * 0.2, 0],
    neck: [-opts.lean * 0.5, opts.headScan ?? 0, 0],
    head: [-opts.lean * 0.2, (optionsHead(opts.headScan) + s * 0.08), 0],
    hipL: [hipLX, 0, 0.04],
    kneeL: [kneeLX, 0, 0],
    ankleL: [clamp(s * 0.25 - kneeLX * 0.2, -0.45, 0.45), 0, 0],
    hipR: [hipRX, 0, -0.04],
    kneeR: [kneeRX, 0, 0],
    ankleR: [clamp(s2 * 0.25 - kneeRX * 0.2, -0.45, 0.45), 0, 0],
    shoulderL: [shLX, 0, 0.16],
    elbowL: [elLX, 0, -0.08],
    shoulderR: [shRX, 0, -0.16],
    elbowR: [elRX, 0, 0.08],
  });
}

function optionsHead(v?: number) {
  return v ?? 0;
}

const NO_BALL_3D = { visible: false, pos: [0, 0.112, 0] as Tuple3, rot: [0, 0, 0] as Tuple3 };
const NO_GOAL_3D = { visible: false, pos: [0, 0, 3.8] as Tuple3, rotY: Math.PI };

export function evaluate3DAnimation(id: AnimationId, rawT: number): Evaluated3DFrame {
  const t = ((rawT % 1) + 1) % 1;

  switch (id) {
    // =========================================================================
    // GOALKEEPER 3D
    // =========================================================================
    case 'gk_ready': {
      const p = t * Math.PI * 2;
      const bounce = Math.abs(Math.sin(p)) * 0.045;
      const swayX = Math.sin(p * 0.5) * 0.28;
      return {
        pose: basePose3D({
          rootPos: [swayX, 0.84 - bounce, 0],
          spine: [0.28, 0, 0],
          chest: [0.18, Math.sin(p) * 0.06, 0],
          neck: [-0.28, 0, 0],
          head: [-0.14, 0, 0],
          hipL: [-0.52, -0.18, 0.22],
          kneeL: [0.88, 0, 0],
          ankleL: [-0.36, 0, 0],
          hipR: [-0.52, 0.18, -0.22],
          kneeR: [0.88, 0, 0],
          ankleR: [-0.36, 0, 0],
          shoulderL: [-0.72, 0.18, 0.42],
          elbowL: [-1.05, 0, 0],
          shoulderR: [-0.72, -0.18, -0.42],
          elbowR: [-1.05, 0, 0],
          showGloves: true,
        }),
        ball: { visible: true, pos: [Math.sin(p) * 0.4, 0.92 + Math.cos(p) * 0.1, 2.2], rot: [p * 2, p, 0] },
        goal: { visible: true, pos: [0, 0, -0.95], rotY: Math.PI },
        phaseLabel: 'وقفة الاستعداد والارتكاز المتوازن',
        events: [{ t: 0.5, type: 'footstep', intensity: 0.25, pos: [swayX, 0, 0] }],
      };
    }

    case 'gk_dive_high': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'وقفة استعداد',
          pose: basePose3D({
            rootPos: [0.45, 0.85, 0],
            spine: [0.26, 0, 0],
            neck: [-0.25, 0, 0],
            hipL: [-0.45, 0, 0.18],
            kneeL: [0.8, 0, 0],
            hipR: [-0.45, 0, -0.18],
            kneeR: [0.8, 0, 0],
            shoulderL: [-0.65, 0, 0.35],
            elbowL: [-0.95, 0, 0],
            shoulderR: [-0.65, 0, -0.35],
            elbowR: [-0.95, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.16,
          phase: 'انضغاط وتحميل القفز',
          pose: basePose3D({
            rootPos: [0.25, 0.68, 0],
            rootRot: [0, 0, 0.22],
            spine: [0.22, -0.18, 0],
            neck: [-0.24, 0.2, 0],
            hipL: [-0.65, 0, 0.2],
            kneeL: [1.18, 0, 0],
            hipR: [-0.72, 0, -0.25],
            kneeR: [1.22, 0, 0],
            shoulderL: [-0.5, 0, 0.4],
            elbowL: [-0.85, 0, 0],
            shoulderR: [-0.85, 0, -0.45],
            elbowR: [-0.7, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.46,
          ease: 'out',
          phase: 'طيران وامتداد كامل للزاوية العليا!',
          pose: basePose3D({
            rootPos: [-0.92, 1.48, 0.18],
            rootRot: [0.1, -0.18, 1.38],
            spine: [0.06, 0, 0.08],
            chest: [0.05, 0, 0.05],
            neck: [-0.15, 0, -0.35],
            head: [-0.15, 0, -0.25],
            hipL: [0.15, 0, 0.08],
            kneeL: [0.35, 0, 0],
            hipR: [-0.12, 0, -0.08],
            kneeR: [0.22, 0, 0],
            shoulderL: [-2.85, 0, 0.25],
            elbowL: [-0.12, 0, 0],
            shoulderR: [-2.98, 0, -0.12],
            elbowR: [-0.08, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.76,
          ease: 'in',
          phase: 'هبوط جانبي آمن على العشب',
          pose: basePose3D({
            rootPos: [-1.45, 0.26, 0.24],
            rootRot: [0.12, -0.15, 1.5],
            spine: [0.08, 0, 0],
            neck: [-0.15, 0, -0.35],
            hipL: [-0.25, 0, 0.12],
            kneeL: [0.58, 0, 0],
            hipR: [0.12, 0, -0.1],
            kneeR: [0.32, 0, 0],
            shoulderL: [-2.1, 0, 0.22],
            elbowL: [-0.45, 0, 0],
            shoulderR: [-2.45, 0, -0.22],
            elbowR: [-0.35, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 1,
          phase: 'عودة للوقوف',
          pose: basePose3D({
            rootPos: [0.45, 0.85, 0],
            spine: [0.26, 0, 0],
            neck: [-0.25, 0, 0],
            hipL: [-0.45, 0, 0.18],
            kneeL: [0.8, 0, 0],
            hipR: [-0.45, 0, -0.18],
            kneeR: [0.8, 0, 0],
            shoulderL: [-0.65, 0, 0.35],
            elbowL: [-0.95, 0, 0],
            shoulderR: [-0.65, 0, -0.35],
            elbowR: [-0.95, 0, 0],
            showGloves: true,
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      let bx: number;
      let by: number;
      let bz: number;
      if (t < 0.46) {
        const k = t / 0.46;
        bx = lerp(-0.3, -1.92, k);
        by = lerp(0.45, 1.92, Math.pow(k, 0.72));
        bz = lerp(5.4, 0.22, k);
      } else {
        const k = (t - 0.46) / 0.54;
        bx = lerp(-1.92, -3.6, easeOut(k));
        by = 1.92 + Math.sin(k * Math.PI * 0.65) * 0.6 - k * 1.1;
        bz = lerp(0.22, 3.1, k);
      }
      return {
        pose,
        ball: { visible: true, pos: [bx, by, bz], rot: [t * 28, t * 14, t * 18], trail: t > 0.1 && t < 0.85, power: 0.9 },
        goal: { visible: true, pos: [0, 0, -0.95], rotY: Math.PI },
        phaseLabel: phase,
        events: [
          { t: 0.46, type: 'save', intensity: 1, pos: [-1.92, 1.92, 0.22] },
          { t: 0.76, type: 'tackle', intensity: 0.6, pos: [-1.45, 0, 0.24] },
        ],
      };
    }

    case 'gk_dive_low': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'وقفة منخفضة',
          pose: basePose3D({
            rootPos: [0.4, 0.84, 0],
            spine: [0.3, 0, 0],
            hipL: [-0.48, 0, 0.2],
            kneeL: [0.84, 0, 0],
            hipR: [-0.48, 0, -0.2],
            kneeR: [0.84, 0, 0],
            shoulderL: [-0.62, 0, 0.35],
            elbowL: [-0.95, 0, 0],
            shoulderR: [-0.62, 0, -0.35],
            elbowR: [-0.95, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.44,
          ease: 'out',
          phase: 'انقضاض أرضي زاحف',
          pose: basePose3D({
            rootPos: [-0.95, 0.24, 0.22],
            rootRot: [0.1, -0.1, 1.52],
            spine: [0.08, 0, 0],
            neck: [-0.15, 0, -0.32],
            hipL: [-0.28, 0, 0.1],
            kneeL: [0.48, 0, 0],
            hipR: [0.15, 0, -0.05],
            kneeR: [0.22, 0, 0],
            shoulderL: [-2.8, 0, 0.15],
            elbowL: [-0.15, 0, 0],
            shoulderR: [-2.92, 0, -0.15],
            elbowR: [-0.15, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.74,
          phase: 'تثبيت الكرة بالقفازين',
          pose: basePose3D({
            rootPos: [-1.15, 0.22, 0.25],
            rootRot: [0.15, -0.1, 1.53],
            spine: [0.12, 0, 0],
            hipL: [-0.45, 0, 0.12],
            kneeL: [0.75, 0, 0],
            hipR: [0.15, 0, -0.06],
            kneeR: [0.35, 0, 0],
            shoulderL: [-2.2, 0, 0.2],
            elbowL: [-0.78, 0, 0],
            shoulderR: [-2.35, 0, -0.2],
            elbowR: [-0.78, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 1,
          phase: 'استعداد',
          pose: basePose3D({
            rootPos: [0.4, 0.84, 0],
            spine: [0.3, 0, 0],
            hipL: [-0.48, 0, 0.2],
            kneeL: [0.84, 0, 0],
            hipR: [-0.48, 0, -0.2],
            kneeR: [0.84, 0, 0],
            shoulderL: [-0.62, 0, 0.35],
            elbowL: [-0.95, 0, 0],
            shoulderR: [-0.62, 0, -0.35],
            elbowR: [-0.95, 0, 0],
            showGloves: true,
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      const bx = t < 0.44 ? lerp(-0.1, -1.82, t / 0.44) : lerp(-1.82, -1.88, clamp((t - 0.44) / 0.3, 0, 1));
      const bz = t < 0.44 ? lerp(5.2, 0.38, t / 0.44) : 0.38;
      return {
        pose,
        ball: { visible: true, pos: [bx, 0.14, bz], rot: [-t * 24, 0, t * 14], trail: t < 0.44 },
        goal: { visible: true, pos: [0, 0, -0.95], rotY: Math.PI },
        phaseLabel: phase,
        events: [{ t: 0.44, type: 'catch', intensity: 0.9, pos: [-1.82, 0.14, 0.38] }],
      };
    }

    case 'gk_catch_high': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'تتبع العرضية',
          pose: basePose3D({
            rootPos: [0, 0.9, -0.35],
            spine: [0.1, 0, 0],
            neck: [-0.35, 0, 0],
            hipL: [-0.35, 0, 0.12],
            kneeL: [0.6, 0, 0],
            hipR: [-0.3, 0, -0.12],
            kneeR: [0.55, 0, 0],
            shoulderL: [-0.7, 0, 0.25],
            elbowL: [-0.9, 0, 0],
            shoulderR: [-0.7, 0, -0.25],
            elbowR: [-0.9, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.45,
          ease: 'out',
          phase: 'ارتقاء وإمساك الكرة في أعلى نقطة',
          pose: basePose3D({
            rootPos: [0, 1.56, 0.22],
            spine: [-0.08, 0, 0],
            neck: [-0.3, 0, 0],
            hipL: [-1.32, 0, 0.08], // protective raised knee
            kneeL: [1.55, 0, 0],
            hipR: [0.15, 0, -0.06],
            kneeR: [0.22, 0, 0],
            shoulderL: [-2.85, -0.15, 0.15],
            elbowL: [-0.25, 0, 0],
            shoulderR: [-2.85, 0.15, -0.15],
            elbowR: [-0.25, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.76,
          ease: 'in',
          phase: 'هبوط وضم الكرة للصدر',
          pose: basePose3D({
            rootPos: [0, 0.9, 0.3],
            spine: [0.18, 0, 0],
            hipL: [-0.38, 0, 0.12],
            kneeL: [0.65, 0, 0],
            hipR: [-0.32, 0, -0.12],
            kneeR: [0.65, 0, 0],
            shoulderL: [-0.88, 0.38, 0.12],
            elbowL: [-1.45, 0, 0],
            shoulderR: [-0.88, -0.38, -0.12],
            elbowR: [-1.45, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 1,
          phase: 'استعداد',
          pose: basePose3D({
            rootPos: [0, 0.9, -0.35],
            spine: [0.1, 0, 0],
            neck: [-0.35, 0, 0],
            hipL: [-0.35, 0, 0.12],
            kneeL: [0.6, 0, 0],
            hipR: [-0.3, 0, -0.12],
            kneeR: [0.55, 0, 0],
            shoulderL: [-0.7, 0, 0.25],
            elbowL: [-0.9, 0, 0],
            shoulderR: [-0.7, 0, -0.25],
            elbowR: [-0.9, 0, 0],
            showGloves: true,
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      let bx = 0;
      let by = 2.48;
      let bz = 0.45;
      if (t < 0.45) {
        const k = t / 0.45;
        bx = lerp(3.4, 0, k);
        by = lerp(2.8, 2.46, k) + Math.sin(k * Math.PI) * 0.4;
        bz = lerp(1.9, 0.42, k);
      } else if (t < 0.76) {
        const k = (t - 0.45) / 0.31;
        by = lerp(2.46, 1.3, easeIn(k));
        bz = lerp(0.42, 0.56, k);
      } else {
        by = 1.3;
        bz = 0.56;
      }
      return {
        pose,
        ball: { visible: true, pos: [bx, by, bz], rot: [t * 8, t * 5, 0], trail: t < 0.45 },
        goal: { visible: true, pos: [0, 0, -0.95], rotY: Math.PI },
        phaseLabel: phase,
        events: [{ t: 0.45, type: 'catch', intensity: 0.85, pos: [0, 2.46, 0.42] }],
      };
    }

    case 'gk_parry_reflex': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'تركيز قريب',
          pose: basePose3D({
            rootPos: [0, 0.85, 0],
            spine: [0.28, 0, 0],
            hipL: [-0.46, 0, 0.16],
            kneeL: [0.8, 0, 0],
            hipR: [-0.46, 0, -0.16],
            kneeR: [0.8, 0, 0],
            shoulderL: [-0.68, 0, 0.38],
            elbowL: [-0.95, 0, 0],
            shoulderR: [-0.68, 0, -0.38],
            elbowR: [-0.95, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.25,
          ease: 'out',
          phase: 'صد بيد واحدة فوق العارضة!',
          pose: basePose3D({
            rootPos: [-0.15, 1.18, 0],
            rootRot: [0, 0, 0.28],
            spine: [-0.12, -0.2, 0],
            neck: [-0.25, 0, 0],
            hipL: [-0.3, 0, 0.15],
            kneeL: [0.55, 0, 0],
            hipR: [-0.45, 0, -0.18],
            kneeR: [0.68, 0, 0],
            shoulderL: [-0.85, 0, 0.45],
            elbowL: [-0.65, 0, 0],
            shoulderR: [-2.98, 0, -0.22],
            elbowR: [-0.1, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.62,
          phase: 'هبوط وتوازن',
          pose: basePose3D({
            rootPos: [-0.1, 0.88, 0],
            spine: [0.18, 0, 0],
            hipL: [-0.42, 0, 0.15],
            kneeL: [0.72, 0, 0],
            hipR: [-0.42, 0, -0.15],
            kneeR: [0.72, 0, 0],
            shoulderL: [-0.6, 0, 0.3],
            elbowL: [-0.9, 0, 0],
            shoulderR: [-2.1, 0, -0.28],
            elbowR: [-0.45, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 1,
          phase: 'استعداد',
          pose: basePose3D({
            rootPos: [0, 0.85, 0],
            spine: [0.28, 0, 0],
            hipL: [-0.46, 0, 0.16],
            kneeL: [0.8, 0, 0],
            hipR: [-0.46, 0, -0.16],
            kneeR: [0.8, 0, 0],
            shoulderL: [-0.68, 0, 0.38],
            elbowL: [-0.95, 0, 0],
            shoulderR: [-0.68, 0, -0.38],
            elbowR: [-0.95, 0, 0],
            showGloves: true,
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      const bx = t < 0.25 ? lerp(0.4, -0.58, t / 0.25) : lerp(-0.58, -1.25, (t - 0.25) / 0.75);
      const by = t < 0.25 ? lerp(1.15, 2.02, t / 0.25) : lerp(2.02, 3.25, easeOut((t - 0.25) / 0.75));
      const bz = t < 0.25 ? lerp(4.6, 0.15, t / 0.25) : lerp(0.15, -2.5, (t - 0.25) / 0.75);
      return {
        pose,
        ball: { visible: true, pos: [bx, by, bz], rot: [t * 32, 0, t * 20], trail: true, power: 0.95 },
        goal: { visible: true, pos: [0, 0, -0.95], rotY: Math.PI },
        phaseLabel: phase,
        events: [{ t: 0.25, type: 'save', intensity: 1, pos: [-0.58, 2.02, 0.15] }],
      };
    }

    case 'gk_1v1_spread': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'اندفاع للأمام',
          pose: basePose3D({
            rootPos: [0, 0.92, -0.45],
            spine: [0.22, 0, 0],
            hipL: [-0.45, 0, 0.12],
            kneeL: [0.68, 0, 0],
            hipR: [0.35, 0, -0.12],
            kneeR: [0.45, 0, 0],
            shoulderL: [-0.55, 0, 0.3],
            elbowL: [-0.85, 0, 0],
            shoulderR: [0.35, 0, -0.3],
            elbowR: [-0.85, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.35,
          ease: 'out',
          phase: 'فتح الجسم على شكل نجمة وإغلاق الزاوية',
          pose: basePose3D({
            rootPos: [0, 0.62, 0.35],
            spine: [0.16, 0, 0],
            hipL: [-0.35, 0.25, 0.92],
            kneeL: [0.42, 0, 0],
            hipR: [-0.55, -0.25, -0.85],
            kneeR: [0.85, 0, 0],
            shoulderL: [-0.25, 0, 1.65],
            elbowL: [-0.15, 0, 0],
            shoulderR: [-0.25, 0, -1.65],
            elbowR: [-0.15, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 0.68,
          phase: 'صد الكرة وثبات',
          pose: basePose3D({
            rootPos: [0, 0.6, 0.35],
            spine: [0.06, 0, 0],
            hipL: [-0.32, 0.25, 0.98],
            kneeL: [0.45, 0, 0],
            hipR: [-0.5, -0.25, -0.92],
            kneeR: [0.9, 0, 0],
            shoulderL: [-0.3, 0, 1.78],
            elbowL: [-0.18, 0, 0],
            shoulderR: [-0.3, 0, -1.78],
            elbowR: [-0.18, 0, 0],
            showGloves: true,
          }),
        },
        {
          t: 1,
          phase: 'عودة',
          pose: basePose3D({
            rootPos: [0, 0.92, -0.45],
            spine: [0.22, 0, 0],
            hipL: [-0.45, 0, 0.12],
            kneeL: [0.68, 0, 0],
            hipR: [0.35, 0, -0.12],
            kneeR: [0.45, 0, 0],
            showGloves: true,
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      const bz = t < 0.42 ? lerp(4.8, 0.62, t / 0.42) : lerp(0.62, 3.8, (t - 0.42) / 0.58);
      const bx = t < 0.42 ? 0.12 : lerp(0.12, 1.9, (t - 0.42) / 0.58);
      const by = t < 0.42 ? 0.24 : 0.24 + Math.sin(((t - 0.42) / 0.58) * Math.PI) * 0.85;
      return {
        pose,
        ball: { visible: true, pos: [bx, by, bz], rot: [t * 20, t * 10, 0], trail: true, power: 0.8 },
        goal: { visible: true, pos: [0, 0, -0.95], rotY: Math.PI },
        phaseLabel: phase,
        events: [{ t: 0.42, type: 'save', intensity: 1, pos: [0.12, 0.24, 0.62] }],
      };
    }

    case 'gk_kick_goal':
      return buildKick3D(t, 'power', true, 'ركلة مرمى طويلة');

    // =========================================================================
    // DEFENDER 3D
    // =========================================================================
    case 'df_jockey': {
      const p = t * Math.PI * 2;
      const sx = Math.sin(p) * 0.42;
      const step = Math.sin(p * 2);
      return {
        pose: basePose3D({
          rootPos: [sx, 0.86 - Math.abs(step) * 0.03, 0],
          rootRot: [0, Math.sin(p) * 0.28, 0],
          spine: [0.26, -Math.sin(p) * 0.18, 0],
          neck: [-0.25, Math.sin(p) * 0.12, 0],
          hipL: [-0.45 + step * 0.24, 0, 0.15],
          kneeL: [0.76, 0, 0],
          hipR: [-0.45 - step * 0.24, 0, -0.15],
          kneeR: [0.76, 0, 0],
          shoulderL: [-0.55, 0, 0.48],
          elbowL: [-0.75, 0, 0],
          shoulderR: [-0.55, 0, -0.48],
          elbowR: [-0.75, 0, 0],
        }),
        ball: { visible: true, pos: [sx * 0.7, 0.112, 1.55], rot: [0, p, p] },
        goal: NO_GOAL_3D,
        phaseLabel: 'تغطية دفاعية منخفضة ومراقبة حامل الكرة',
        events: [
          { t: 0.25, type: 'footstep', intensity: 0.3, pos: [sx, 0, 0] },
          { t: 0.75, type: 'footstep', intensity: 0.3, pos: [sx, 0, 0] },
        ],
      };
    }

    case 'df_slide_tackle': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'مطاردة الخصم',
          pose: basePose3D({
            rootPos: [0, 0.94, -1.25],
            rootRot: [0.18, 0, 0],
            spine: [0.24, 0, 0],
            hipL: [-0.75, 0, 0.05],
            kneeL: [0.6, 0, 0],
            hipR: [0.68, 0, -0.05],
            kneeR: [0.85, 0, 0],
            shoulderL: [0.65, 0, 0.16],
            elbowL: [-1.05, 0, 0],
            shoulderR: [-0.65, 0, -0.16],
            elbowR: [-1.05, 0, 0],
          }),
        },
        {
          t: 0.42,
          ease: 'out',
          phase: 'انزلاق جانبي وقطع الكرة!',
          pose: basePose3D({
            rootPos: [0.12, 0.22, 0.42],
            rootRot: [-0.95, 0.25, -0.35],
            spine: [0.2, 0.22, 0],
            neck: [0.42, -0.2, 0],
            hipL: [-0.52, 0.18, 0.22],
            kneeL: [1.55, 0, 0], // tucked trailing leg
            hipR: [-1.42, -0.05, -0.06], // fully extended sweeping leg!
            kneeR: [0.06, 0, 0],
            ankleR: [0.35, 0, 0],
            shoulderL: [0.4, 0, 0.45],
            elbowL: [-0.45, 0, 0],
            shoulderR: [-1.2, 0, -0.55],
            elbowR: [-0.4, 0, 0],
          }),
        },
        {
          t: 0.72,
          phase: 'مواصلة الانزلاق على العشب',
          pose: basePose3D({
            rootPos: [0.15, 0.2, 0.95],
            rootRot: [-0.85, 0.22, -0.3],
            spine: [0.28, 0.18, 0],
            neck: [0.38, -0.18, 0],
            hipL: [-0.55, 0.15, 0.2],
            kneeL: [1.48, 0, 0],
            hipR: [-1.35, -0.05, -0.06],
            kneeR: [0.1, 0, 0],
            shoulderL: [0.25, 0, 0.42],
            elbowL: [-0.55, 0, 0],
            shoulderR: [-1.0, 0, -0.48],
            elbowR: [-0.5, 0, 0],
          }),
        },
        {
          t: 1,
          phase: 'النهوض والاستعداد',
          pose: basePose3D({
            rootPos: [0, 0.94, -1.25],
            rootRot: [0.18, 0, 0],
            spine: [0.24, 0, 0],
            hipL: [-0.75, 0, 0.05],
            kneeL: [0.6, 0, 0],
            hipR: [0.68, 0, -0.05],
            kneeR: [0.85, 0, 0],
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      const bz = t < 0.42 ? lerp(2.1, 1.38, t / 0.42) : lerp(1.38, 5.2, easeOut((t - 0.42) / 0.58));
      const bx = t < 0.42 ? -0.14 : lerp(-0.14, -1.4, (t - 0.42) / 0.58);
      const by = t < 0.42 ? 0.112 : 0.112 + Math.sin(clamp((t - 0.42) / 0.42, 0, 1) * Math.PI) * 0.68;
      return {
        pose,
        ball: { visible: true, pos: [bx, by, bz], rot: [t * 24, 0, t * 14], trail: t > 0.42, power: 0.7 },
        goal: NO_GOAL_3D,
        phaseLabel: phase,
        events: [
          { t: 0.4, type: 'tackle', intensity: 1, pos: [0.1, 0, 0.6] },
          { t: 0.43, type: 'kick', intensity: 0.7, pos: [bx, by, bz] },
        ],
      };
    }

    case 'df_standing_tackle': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'مواجهة المهاجم',
          pose: basePose3D({
            rootPos: [0, 0.9, -0.25],
            spine: [0.22, 0, 0],
            hipL: [-0.32, 0, 0.12],
            kneeL: [0.6, 0, 0],
            hipR: [-0.32, 0, -0.12],
            kneeR: [0.6, 0, 0],
            shoulderL: [-0.4, 0, 0.35],
            elbowL: [-0.7, 0, 0],
            shoulderR: [-0.4, 0, -0.35],
            elbowR: [-0.7, 0, 0],
          }),
        },
        {
          t: 0.34,
          ease: 'out',
          phase: 'تدخل حاسم ببطن القدم',
          pose: basePose3D({
            rootPos: [0, 0.84, 0.25],
            rootRot: [0.12, -0.25, 0],
            spine: [0.18, 0.25, 0],
            hipL: [0.55, 0, 0.12],
            kneeL: [0.55, 0, 0],
            hipR: [-0.98, 0.22, -0.06],
            kneeR: [0.1, 0, 0],
            ankleR: [0, 0.35, 0],
            shoulderL: [-0.8, 0, 0.42],
            elbowL: [-0.8, 0, 0],
            shoulderR: [0.55, 0, -0.42],
            elbowR: [-0.55, 0, 0],
          }),
        },
        {
          t: 1,
          phase: 'توازن واستعادة التمركز',
          pose: basePose3D({
            rootPos: [0, 0.9, -0.25],
            spine: [0.22, 0, 0],
            hipL: [-0.32, 0, 0.12],
            kneeL: [0.6, 0, 0],
            hipR: [-0.32, 0, -0.12],
            kneeR: [0.6, 0, 0],
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      const bz = t < 0.34 ? lerp(1.5, 0.95, t / 0.34) : lerp(0.95, 4.2, easeOut((t - 0.34) / 0.66));
      return {
        pose,
        ball: { visible: true, pos: [-0.15, 0.112, bz], rot: [t * 18, 0, 0], trail: t > 0.34 },
        goal: NO_GOAL_3D,
        phaseLabel: phase,
        events: [{ t: 0.34, type: 'pass', intensity: 0.8, pos: [-0.15, 0.112, 0.95] }],
      };
    }

    case 'df_clearance':
      return buildKick3D(t, 'clearance', false, 'تشتيت قوي خارج المنطقة');

    case 'df_header_clear':
      return buildHeader3D(t, 'defensive');

    // =========================================================================
    // MIDFIELDER 3D
    // =========================================================================
    case 'mf_jog': {
      const p = t * Math.PI * 2;
      return {
        pose: evalRunCycle3D(p, {
          stride: 0.48,
          kneeLift: 0.72,
          backKick: 0.56,
          armSwing: 0.48,
          lean: 0.14,
          bounce: 0.04,
          baseY: 0.94,
          headScan: Math.sin(p) * 0.22,
        }),
        ball: NO_BALL_3D,
        goal: NO_GOAL_3D,
        phaseLabel: 'هرولة تكتيكية ومسح مستمر للملعب',
        events: [
          { t: 0.25, type: 'footstep', intensity: 0.28, pos: [0, 0, 0] },
          { t: 0.75, type: 'footstep', intensity: 0.28, pos: [0, 0, 0] },
        ],
      };
    }

    case 'mf_short_pass':
      return buildPass3D(t, 'short');

    case 'mf_through_ball':
      return buildPass3D(t, 'through');

    case 'mf_long_switch':
      return buildPass3D(t, 'long');

    case 'mf_turn_receive': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'فتح الجسد لاستقبال الكرة',
          pose: basePose3D({
            rootPos: [0, 0.93, -0.2],
            rootRot: [0, -0.35, 0],
            spine: [0.16, 0.2, 0],
            hipL: [-0.32, 0, 0.1],
            kneeL: [0.42, 0, 0],
            hipR: [0.22, 0, -0.1],
            kneeR: [0.35, 0, 0],
            shoulderL: [-0.45, 0, 0.35],
            elbowL: [-0.6, 0, 0],
            shoulderR: [0.4, 0, -0.35],
            elbowR: [-0.55, 0, 0],
          }),
        },
        {
          t: 0.3,
          phase: 'اللمسة الأولى وامتصاص الكرة',
          pose: basePose3D({
            rootPos: [0, 0.9, 0],
            rootRot: [0, 0.15, 0],
            spine: [0.22, 0.15, 0],
            hipL: [0.25, 0, 0.1],
            kneeL: [0.55, 0, 0],
            hipR: [-0.62, -0.2, -0.1],
            kneeR: [0.42, 0, 0],
            shoulderL: [-0.6, 0, 0.45],
            elbowL: [-0.75, 0, 0],
            shoulderR: [0.5, 0, -0.45],
            elbowR: [-0.75, 0, 0],
          }),
        },
        {
          t: 0.62,
          ease: 'inOut',
          phase: 'الالتفاف السريع لتجاوز الضغط',
          pose: basePose3D({
            rootPos: [0, 0.88, 0.25],
            rootRot: [0.12, 1.35, 0],
            spine: [0.28, 0.35, 0],
            hipL: [-0.58, 0, 0.12],
            kneeL: [0.75, 0, 0],
            hipR: [0.48, 0, -0.12],
            kneeR: [0.68, 0, 0],
            shoulderL: [0.55, 0, 0.4],
            elbowL: [-0.9, 0, 0],
            shoulderR: [-0.75, 0, -0.4],
            elbowR: [-0.9, 0, 0],
          }),
        },
        {
          t: 1,
          phase: 'استقرار',
          pose: basePose3D({
            rootPos: [0, 0.93, -0.2],
            rootRot: [0, 0, 0],
            spine: [0.16, 0.2, 0],
            hipL: [-0.32, 0, 0.1],
            kneeL: [0.42, 0, 0],
            hipR: [0.22, 0, -0.1],
            kneeR: [0.35, 0, 0],
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      const bz = t < 0.3 ? lerp(2.2, 0.6, t / 0.3) : lerp(0.6, 1.6, (t - 0.3) / 0.7);
      const bx = t < 0.5 ? 0 : lerp(0, 1.2, (t - 0.5) / 0.5);
      return {
        pose,
        ball: { visible: true, pos: [bx, 0.112, bz], rot: [t * 16, t * 8, 0] },
        goal: NO_GOAL_3D,
        phaseLabel: phase,
        events: [{ t: 0.3, type: 'pass', intensity: 0.45, pos: [0, 0.112, 0.6] }],
      };
    }

    // =========================================================================
    // WINGER 3D
    // =========================================================================
    case 'wg_sprint': {
      const p = t * Math.PI * 2;
      return {
        pose: evalRunCycle3D(p, {
          stride: 0.86,
          kneeLift: 1.48,
          backKick: 1.15,
          armSwing: 1.05,
          lean: 0.36,
          bounce: 0.065,
          baseY: 0.92,
        }),
        ball: NO_BALL_3D,
        goal: NO_GOAL_3D,
        phaseLabel: 'جري سريع انفجاري مع ميل أمامي وتناوب الذراعين',
        events: [
          { t: 0.22, type: 'footstep', intensity: 0.55, pos: [0, 0, 0] },
          { t: 0.72, type: 'footstep', intensity: 0.55, pos: [0, 0, 0] },
        ],
      };
    }

    case 'wg_dribble': {
      const p = t * Math.PI * 2;
      const bz = Math.sin(p - 0.8) * 0.24 + 0.78;
      return {
        pose: evalRunCycle3D(p, {
          stride: 0.72,
          kneeLift: 1.15,
          backKick: 0.85,
          armSwing: 0.82,
          lean: 0.28,
          bounce: 0.05,
          baseY: 0.92,
          headScan: 0.14,
        }),
        ball: { visible: true, pos: [-0.08, 0.112 + Math.abs(Math.cos(p)) * 0.02, bz], rot: [t * 28, 0, 0] },
        goal: NO_GOAL_3D,
        phaseLabel: 'مراوغة سريعة مع لمسات متتابعة للكرة',
        events: [{ t: 0.2, type: 'pass', intensity: 0.25, pos: [-0.08, 0.112, bz] }],
      };
    }

    case 'wg_stepover': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'الاقتراب بالكرة',
          pose: basePose3D({
            rootPos: [0, 0.9, -0.25],
            spine: [0.22, 0, 0],
            hipL: [-0.35, 0, 0.1],
            kneeL: [0.6, 0, 0],
            hipR: [-0.35, 0, -0.1],
            kneeR: [0.6, 0, 0],
          }),
        },
        {
          t: 0.26,
          phase: 'تمويه الكتف ولفة القدم اليمنى',
          pose: basePose3D({
            rootPos: [-0.14, 0.82, 0],
            rootRot: [0.1, 0.15, 0.25],
            spine: [0.35, 0.25, 0.18],
            hipL: [-0.42, 0, 0.12],
            kneeL: [0.85, 0, 0],
            hipR: [-0.95, 0.35, -0.32],
            kneeR: [0.85, 0, 0],
            shoulderL: [-0.65, 0, 0.6],
            elbowL: [-0.8, 0, 0],
            shoulderR: [0.35, 0, -0.55],
            elbowR: [-0.95, 0, 0],
          }),
        },
        {
          t: 0.5,
          phase: 'لفة القدم اليسرى العكسية',
          pose: basePose3D({
            rootPos: [0.14, 0.82, 0.15],
            rootRot: [0.1, -0.15, -0.25],
            spine: [0.32, -0.25, -0.18],
            hipL: [-0.95, -0.35, 0.32],
            kneeL: [0.85, 0, 0],
            hipR: [-0.42, 0, -0.12],
            kneeR: [0.85, 0, 0],
            shoulderL: [0.35, 0, 0.55],
            elbowL: [-0.95, 0, 0],
            shoulderR: [-0.65, 0, -0.6],
            elbowR: [-0.8, 0, 0],
          }),
        },
        {
          t: 0.78,
          ease: 'out',
          phase: 'انطلاق خاطف في المساحة',
          pose: basePose3D({
            rootPos: [-0.15, 0.9, 0.85],
            rootRot: [0.22, -0.25, 0],
            spine: [0.32, 0, 0],
            hipL: [-0.85, 0, 0.08],
            kneeL: [0.55, 0, 0],
            hipR: [0.78, 0, -0.08],
            kneeR: [0.95, 0, 0],
            shoulderL: [0.85, 0, 0.25],
            elbowL: [-1.1, 0, 0],
            shoulderR: [-0.85, 0, -0.25],
            elbowR: [-1.1, 0, 0],
          }),
        },
        {
          t: 1,
          phase: 'عودة',
          pose: basePose3D({
            rootPos: [0, 0.9, -0.25],
            spine: [0.22, 0, 0],
            hipL: [-0.35, 0, 0.1],
            kneeL: [0.6, 0, 0],
            hipR: [-0.35, 0, -0.1],
            kneeR: [0.6, 0, 0],
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      const bz = t < 0.55 ? 0.75 : lerp(0.75, 2.25, easeOut((t - 0.55) / 0.45));
      const bx = t < 0.55 ? 0 : lerp(0, -0.55, (t - 0.55) / 0.45);
      return {
        pose,
        ball: { visible: true, pos: [bx, 0.112, bz], rot: [t * 20, 0, 0] },
        goal: NO_GOAL_3D,
        phaseLabel: phase,
        events: [{ t: 0.56, type: 'pass', intensity: 0.5, pos: [0, 0.112, 0.75] }],
      };
    }

    case 'wg_cross':
      return buildPass3D(t, 'cross');

    case 'wg_cut_inside':
      return buildKick3D(t, 'finesse', false, 'دخول للعمق وتسديدة مقوّسة');

    // =========================================================================
    // STRIKER 3D
    // =========================================================================
    case 'st_power_shot':
      return buildKick3D(t, 'power', false, 'تسديدة صاروخية بوجه القدم');

    case 'st_finesse_shot':
      return buildKick3D(t, 'finesse', false, 'تسديدة مقوّسة نحو المقص');

    case 'st_volley': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'ترقب الكرة الهوائية',
          pose: basePose3D({
            rootPos: [0, 0.92, -0.35],
            spine: [0.1, 0, 0],
            neck: [-0.32, 0, 0],
            hipL: [-0.32, 0, 0.12],
            kneeL: [0.55, 0, 0],
            hipR: [-0.32, 0, -0.12],
            kneeR: [0.55, 0, 0],
          }),
        },
        {
          t: 0.28,
          phase: 'ميل جانبي وسحب الساق',
          pose: basePose3D({
            rootPos: [0.08, 0.88, -0.05],
            rootRot: [-0.18, -0.45, -0.35],
            spine: [0.05, -0.35, -0.15],
            hipL: [-0.25, 0, 0.12],
            kneeL: [0.5, 0, 0],
            hipR: [0.75, 0, -0.35],
            kneeR: [1.15, 0, 0],
            shoulderL: [-0.95, 0, 0.65],
            elbowL: [-0.45, 0, 0],
            shoulderR: [0.65, 0, -0.5],
            elbowR: [-0.85, 0, 0],
          }),
        },
        {
          t: 0.45,
          ease: 'out',
          phase: 'التحام هوائي على الطائر!',
          pose: basePose3D({
            rootPos: [0.12, 0.98, 0.12],
            rootRot: [-0.48, 0.35, -0.62],
            spine: [0.1, 0.42, 0],
            neck: [0.22, -0.25, 0],
            hipL: [0.18, 0, 0.15],
            kneeL: [0.38, 0, 0],
            hipR: [-1.42, 0, -0.12],
            kneeR: [0.08, 0, 0],
            ankleR: [0.45, 0, 0],
            shoulderL: [-1.2, 0, 0.95],
            elbowL: [-0.4, 0, 0],
            shoulderR: [0.95, 0, -0.45],
            elbowR: [-0.9, 0, 0],
          }),
        },
        {
          t: 0.72,
          phase: 'متابعة في الهواء',
          pose: basePose3D({
            rootPos: [0.1, 0.9, 0.3],
            rootRot: [-0.22, 0.52, -0.25],
            spine: [0.12, 0.3, 0],
            hipL: [-0.35, 0, 0.1],
            kneeL: [0.55, 0, 0],
            hipR: [-1.65, 0, -0.15],
            kneeR: [0.45, 0, 0],
          }),
        },
        {
          t: 1,
          phase: 'استقرار',
          pose: basePose3D({
            rootPos: [0, 0.92, -0.35],
            spine: [0.1, 0, 0],
            hipL: [-0.32, 0, 0.12],
            kneeL: [0.55, 0, 0],
            hipR: [-0.32, 0, -0.12],
            kneeR: [0.55, 0, 0],
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      let bx: number;
      let by: number;
      let bz: number;
      if (t < 0.45) {
        const k = t / 0.45;
        bx = lerp(1.5, -0.25, k);
        by = lerp(2.8, 1.08, easeIn(k));
        bz = lerp(1.2, 0.98, k);
      } else if (t < 0.85) {
        const k = (t - 0.45) / 0.4;
        bx = lerp(-0.25, 1.15, k);
        by = lerp(1.08, 1.52, k);
        bz = lerp(0.98, 5.32, k);
      } else {
        const k2 = (t - 0.85) / 0.15;
        bx = 1.15;
        by = lerp(1.52, 0.45, k2 * k2);
        bz = lerp(5.32, 4.92, k2);
      }
      return {
        pose,
        ball: { visible: true, pos: [bx, by, bz], rot: [t * 36, t * 18, 0], trail: t > 0.43 && t < 0.88, power: 1 },
        goal: {
          visible: true,
          pos: [0, 0, 3.8],
          rotY: 0,
          impact: t > 0.84 ? (t - 0.84) / 0.16 : 0,
          impactLocal: [1.15, 1.52, 0],
        },
        phaseLabel: phase,
        events: [
          { t: 0.45, type: 'kick', intensity: 1, pos: [-0.25, 1.08, 0.98] },
          { t: 0.85, type: 'net', intensity: 0.9, pos: [1.15, 1.52, 5.32] },
        ],
      };
    }

    case 'st_bicycle': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'ترقب الكرة العالية',
          pose: basePose3D({
            rootPos: [0, 0.92, 0],
            spine: [0.08, 0, 0],
            neck: [-0.38, 0, 0],
            hipL: [-0.38, 0, 0.12],
            kneeL: [0.68, 0, 0],
            hipR: [-0.38, 0, -0.12],
            kneeR: [0.68, 0, 0],
          }),
        },
        {
          t: 0.22,
          phase: 'قفزة تمهيدية ودفع الساق اليسرى',
          pose: basePose3D({
            rootPos: [0, 1.25, 0],
            rootRot: [-0.65, 0, 0],
            spine: [-0.22, 0, 0],
            hipL: [-1.15, 0, 0.1],
            kneeL: [1.05, 0, 0],
            hipR: [0.22, 0, -0.1],
            kneeR: [0.48, 0, 0],
            shoulderL: [-0.95, 0, 0.45],
            elbowL: [-0.55, 0, 0],
            shoulderR: [-0.95, 0, -0.45],
            elbowR: [-0.55, 0, 0],
          }),
        },
        {
          t: 0.46,
          ease: 'out',
          phase: 'ضربة مقصية خلفية في الهواء!',
          pose: basePose3D({
            rootPos: [0, 1.48, -0.1],
            rootRot: [-2.05, 0, 0.12],
            spine: [-0.2, 0, 0],
            neck: [0.25, 0, 0],
            hipL: [0.18, 0, 0.12],
            kneeL: [0.55, 0, 0],
            hipR: [-1.18, 0, -0.06],
            kneeR: [0.05, 0, 0],
            ankleR: [0.45, 0, 0],
            shoulderL: [-1.45, 0, 0.55],
            elbowL: [-0.35, 0, 0],
            shoulderR: [-1.45, 0, -0.55],
            elbowR: [-0.35, 0, 0],
          }),
        },
        {
          t: 0.74,
          ease: 'in',
          phase: 'هبوط على الظهر والذراعين',
          pose: basePose3D({
            rootPos: [0, 0.34, 0.15],
            rootRot: [-1.45, 0, 0],
            spine: [0.15, 0, 0],
            neck: [0.45, 0, 0],
            hipL: [-0.45, 0, 0.12],
            kneeL: [0.85, 0, 0],
            hipR: [-0.85, 0, -0.12],
            kneeR: [0.75, 0, 0],
            shoulderL: [0.4, 0, 0.65],
            elbowL: [-0.45, 0, 0],
            shoulderR: [0.4, 0, -0.65],
            elbowR: [-0.45, 0, 0],
          }),
        },
        {
          t: 1,
          phase: 'وقوف',
          pose: basePose3D({
            rootPos: [0, 0.92, 0],
            spine: [0.08, 0, 0],
            hipL: [-0.38, 0, 0.12],
            kneeL: [0.68, 0, 0],
            hipR: [-0.38, 0, -0.12],
            kneeR: [0.68, 0, 0],
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      let bz: number;
      let by: number;
      if (t < 0.46) {
        const k = t / 0.46;
        bz = lerp(-0.35, -0.82, k);
        by = lerp(3.4, 2.08, easeIn(k));
      } else if (t < 0.84) {
        const k = (t - 0.46) / 0.38;
        bz = lerp(-0.82, -5.22, k);
        by = lerp(2.08, 1.65, k);
      } else {
        const k2 = (t - 0.84) / 0.16;
        bz = lerp(-5.22, -4.85, k2);
        by = lerp(1.65, 0.42, k2 * k2);
      }
      return {
        pose,
        ball: { visible: true, pos: [-0.14, by, bz], rot: [-t * 36, 0, 0], trail: t > 0.44 && t < 0.88, power: 1 },
        goal: {
          visible: true,
          pos: [0, 0, -3.7],
          rotY: Math.PI,
          impact: t > 0.83 ? (t - 0.83) / 0.17 : 0,
          impactLocal: [0.14, 1.65, 0],
        },
        phaseLabel: phase,
        events: [
          { t: 0.46, type: 'kick', intensity: 1, pos: [-0.14, 2.08, -0.82] },
          { t: 0.84, type: 'net', intensity: 1, pos: [-0.14, 1.65, -5.22] },
        ],
      };
    }

    case 'st_header_attack':
      return buildHeader3D(t, 'attacking');

    case 'st_celebration': {
      const frames: Keyframe3D[] = [
        {
          t: 0,
          phase: 'انطلاق للاحتفال',
          pose: basePose3D({
            rootPos: [0, 0.94, -1.4],
            rootRot: [0.18, 0, 0],
            spine: [0.22, 0, 0],
            hipL: [-0.75, 0, 0.08],
            kneeL: [0.6, 0, 0],
            hipR: [0.68, 0, -0.08],
            kneeR: [0.85, 0, 0],
            shoulderL: [-0.8, 0, 0.6],
            elbowL: [-0.5, 0, 0],
            shoulderR: [-0.8, 0, -0.6],
            elbowR: [-0.5, 0, 0],
          }),
        },
        {
          t: 0.38,
          ease: 'out',
          phase: 'تزحلق حماسي على الركبتين!',
          pose: basePose3D({
            rootPos: [0, 0.5, 0.35],
            rootRot: [-0.26, 0, 0],
            spine: [-0.15, 0, 0],
            neck: [-0.18, 0, 0],
            hipL: [-0.42, 0, 0.14],
            kneeL: [1.92, 0, 0],
            hipR: [-0.42, 0, -0.14],
            kneeR: [1.92, 0, 0],
            shoulderL: [-0.45, 0, 1.35],
            elbowL: [-0.25, 0, 0],
            shoulderR: [-0.45, 0, -1.35],
            elbowR: [-0.25, 0, 0],
          }),
        },
        {
          t: 0.78,
          phase: 'رفع الذراعين احتفالاً بالهدف',
          pose: basePose3D({
            rootPos: [0, 0.5, 1.15],
            rootRot: [-0.32, 0, 0],
            spine: [-0.2, 0, 0],
            neck: [-0.28, 0, 0],
            hipL: [-0.45, 0, 0.14],
            kneeL: [1.92, 0, 0],
            hipR: [-0.45, 0, -0.14],
            kneeR: [1.92, 0, 0],
            shoulderL: [-2.2, 0, 0.75],
            elbowL: [-0.35, 0, 0],
            shoulderR: [-2.2, 0, -0.75],
            elbowR: [-0.35, 0, 0],
          }),
        },
        {
          t: 1,
          phase: 'عودة',
          pose: basePose3D({
            rootPos: [0, 0.94, -1.4],
            rootRot: [0.18, 0, 0],
            spine: [0.22, 0, 0],
            hipL: [-0.75, 0, 0.08],
            kneeL: [0.6, 0, 0],
            hipR: [0.68, 0, -0.08],
            kneeR: [0.85, 0, 0],
          }),
        },
      ];
      const { pose, phase } = sampleKeyframes3D(frames, t);
      return {
        pose,
        ball: NO_BALL_3D,
        goal: NO_GOAL_3D,
        phaseLabel: phase,
        events: [{ t: 0.36, type: 'tackle', intensity: 0.9, pos: [0, 0, 0.35] }],
      };
    }

    default:
      return evalRunCycle3DFallback(t);
  }
}

function evalRunCycle3DFallback(t: number): Evaluated3DFrame {
  return {
    pose: evalRunCycle3D(t * Math.PI * 2, {
      stride: 0.8,
      kneeLift: 1.3,
      backKick: 1.0,
      armSwing: 0.9,
      lean: 0.3,
      bounce: 0.055,
      baseY: 0.93,
    }),
    ball: NO_BALL_3D,
    goal: NO_GOAL_3D,
    phaseLabel: 'جري سريع',
    events: [],
  };
}

function buildKick3D(
  t: number,
  style: 'power' | 'finesse' | 'clearance',
  showGloves: boolean,
  titlePhase: string
): Evaluated3DFrame {
  const isFinesse = style === 'finesse';
  const isClear = style === 'clearance';
  const frames: Keyframe3D[] = [
    {
      t: 0,
      phase: 'خطوة الاقتراب',
      pose: basePose3D({
        rootPos: [-0.18, 0.94, -0.88],
        rootRot: [0.14, 0.15, 0],
        spine: [0.22, 0, 0],
        hipL: [-0.55, 0, 0.06],
        kneeL: [0.55, 0, 0],
        hipR: [0.48, 0, -0.06],
        kneeR: [0.68, 0, 0],
        shoulderL: [0.45, 0, 0.25],
        elbowL: [-0.8, 0, 0],
        shoulderR: [-0.45, 0, -0.25],
        elbowR: [-0.8, 0, 0],
        showGloves,
      }),
    },
    {
      t: 0.28,
      phase: 'تثبيت القدم الثابتة وسحب الساق الضاربة',
      pose: basePose3D({
        rootPos: [-0.08, 0.91, -0.08],
        rootRot: [isClear ? -0.08 : 0.08, -0.22, 0.12],
        spine: [isClear ? -0.08 : 0.16, -0.35, 0],
        hipL: [-0.32, 0.1, 0.15], // planted support foot next to ball
        kneeL: [0.35, 0, 0],
        hipR: [0.92, -0.1, -0.15], // deep backswing
        kneeR: [1.45, 0, 0],
        ankleR: [0.45, 0, 0],
        shoulderL: [-0.85, 0, 0.65],
        elbowL: [-0.45, 0, 0],
        shoulderR: [0.65, 0, -0.35],
        elbowR: [-0.75, 0, 0],
        showGloves,
      }),
    },
    {
      t: 0.45,
      ease: 'out',
      phase: titlePhase,
      pose: basePose3D({
        rootPos: [0.02, 0.93, 0.08],
        rootRot: [isFinesse ? -0.08 : isClear ? -0.22 : 0.14, 0.35, 0.18],
        spine: [isFinesse ? -0.04 : 0.16, 0.42, 0],
        hipL: [0.22, 0, 0.12],
        kneeL: [0.28, 0, 0],
        hipR: [-0.95, isFinesse ? 0.25 : 0, -0.08],
        kneeR: [0.08, 0, 0],
        ankleR: [isFinesse ? 0.1 : 0.55, isFinesse ? 0.35 : 0, 0],
        shoulderL: [0.85, 0, 0.55],
        elbowL: [-0.6, 0, 0],
        shoulderR: [-0.95, 0, -0.55],
        elbowR: [-0.55, 0, 0],
        showGloves,
      }),
    },
    {
      t: 0.68,
      ease: 'out',
      phase: 'متابعة كاملة في الهواء',
      pose: basePose3D({
        rootPos: [0.08, 1.06, 0.32],
        rootRot: [-0.26, 0.55, 0.12],
        spine: [-0.08, 0.35, 0],
        hipL: [0.35, 0, 0.1],
        kneeL: [0.45, 0, 0],
        hipR: [-1.58, 0.22, -0.08],
        kneeR: [0.32, 0, 0],
        shoulderL: [0.95, 0, 0.45],
        elbowL: [-0.55, 0, 0],
        shoulderR: [-1.15, 0, -0.45],
        elbowR: [-0.5, 0, 0],
        showGloves,
      }),
    },
    {
      t: 1,
      phase: 'هبوط وتوازن',
      pose: basePose3D({
        rootPos: [-0.18, 0.94, -0.88],
        rootRot: [0.14, 0.15, 0],
        spine: [0.22, 0, 0],
        hipL: [-0.55, 0, 0.06],
        kneeL: [0.55, 0, 0],
        hipR: [0.48, 0, -0.06],
        kneeR: [0.68, 0, 0],
        showGloves,
      }),
    },
  ];
  const { pose, phase } = sampleKeyframes3D(frames, t);
  const showGoal = !isClear && !showGloves;
  const endX = isFinesse ? 1.45 : 0.45;
  const endY = isFinesse ? 1.72 : 1.58;
  let bx = -0.14;
  let by = 0.112;
  let bz = 0.66;
  if (t >= 0.45) {
    if (!showGoal) {
      const k = (t - 0.45) / 0.55;
      bz = lerp(0.66, 6.4, k);
      bx = lerp(-0.14, 0.25, k);
      by = 0.112 + Math.sin(k * Math.PI * 0.65) * 3.1;
    } else if (t < 0.85) {
      const k = (t - 0.45) / 0.4;
      bz = lerp(0.66, 5.34, k);
      bx = isFinesse ? lerp(-0.14, endX, k) + Math.sin(k * Math.PI) * 0.72 : lerp(-0.14, endX, k);
      by = isFinesse ? 0.112 + Math.sin(k * Math.PI * 0.64) * 1.78 : 0.112 + Math.pow(k, 0.75) * (endY - 0.112);
    } else {
      const k2 = (t - 0.85) / 0.15;
      bz = lerp(5.34, 4.94, k2);
      bx = endX;
      by = lerp(endY, 0.35, k2 * k2);
    }
  }
  return {
    pose,
    ball: { visible: true, pos: [bx, by, bz], rot: [t * 32, t * 18, 0], trail: t > 0.45 && t < 0.88, power: 1 },
    goal: {
      visible: showGoal,
      pos: [0, 0, 3.8],
      rotY: 0,
      impact: showGoal && t > 0.84 ? (t - 0.84) / 0.16 : 0,
      impactLocal: [endX, endY, 0],
    },
    phaseLabel: phase,
    events: [
      { t: 0.45, type: 'kick', intensity: 1, pos: [-0.14, 0.16, 0.66] },
      ...(showGoal ? [{ t: 0.85, type: 'net' as const, intensity: 0.9, pos: [endX, endY, 5.34] as Tuple3 }] : []),
    ],
  };
}

function buildPass3D(t: number, style: 'short' | 'through' | 'long' | 'cross'): Evaluated3DFrame {
  const isLong = style === 'long' || style === 'cross';
  const frames: Keyframe3D[] = [
    {
      t: 0,
      phase: 'رؤية الزميل',
      pose: basePose3D({
        rootPos: [-0.08, 0.93, -0.48],
        spine: [0.16, 0, 0],
        hipL: [-0.3, 0, 0.08],
        kneeL: [0.48, 0, 0],
        hipR: [0.3, 0, -0.08],
        kneeR: [0.48, 0, 0],
      }),
    },
    {
      t: 0.3,
      phase: 'وضع القدم الثابتة',
      pose: basePose3D({
        rootPos: [-0.06, 0.91, -0.05],
        rootRot: [isLong ? -0.1 : 0.04, -0.18, 0.08],
        spine: [isLong ? -0.04 : 0.18, -0.25, 0],
        hipL: [-0.26, 0, 0.12],
        kneeL: [0.34, 0, 0],
        hipR: [isLong ? 0.82 : 0.52, -0.1, -0.12],
        kneeR: [isLong ? 1.15 : 0.72, 0, 0],
        shoulderL: [-0.65, 0, 0.5],
        elbowL: [-0.55, 0, 0],
        shoulderR: [0.55, 0, -0.35],
        elbowR: [-0.7, 0, 0],
      }),
    },
    {
      t: 0.48,
      ease: 'out',
      phase:
        style === 'short'
          ? 'تمرير أرضي ببطن القدم'
          : style === 'through'
          ? 'تمريرة بينية قاطعة'
          : style === 'cross'
          ? 'إرسال عرضية مقوّسة'
          : 'تغيير اللعب بكرة طويلة',
      pose: basePose3D({
        rootPos: [0.04, 0.92, 0.08],
        rootRot: [isLong ? -0.2 : 0.06, 0.32, 0.12],
        spine: [isLong ? -0.1 : 0.14, 0.32, 0],
        hipL: [0.18, 0, 0.12],
        kneeL: [0.28, 0, 0],
        hipR: [isLong ? -0.98 : -0.62, 0.18, -0.08],
        kneeR: [0.14, 0, 0],
        ankleR: [0.15, 0.35, 0],
        shoulderL: [0.65, 0, 0.45],
        elbowL: [-0.6, 0, 0],
        shoulderR: [-0.75, 0, -0.45],
        elbowR: [-0.6, 0, 0],
      }),
    },
    {
      t: 1,
      phase: 'عودة للتمركز',
      pose: basePose3D({
        rootPos: [-0.08, 0.93, -0.48],
        spine: [0.16, 0, 0],
        hipL: [-0.3, 0, 0.08],
        kneeL: [0.48, 0, 0],
        hipR: [0.3, 0, -0.08],
        kneeR: [0.48, 0, 0],
      }),
    },
  ];
  const { pose, phase } = sampleKeyframes3D(frames, t);
  let bx = -0.14;
  let by = 0.112;
  let bz = 0.6;
  if (t >= 0.48) {
    const k = (t - 0.48) / 0.52;
    bz = lerp(0.6, isLong ? 6.0 : 4.6, easeOut(k));
    bx = style === 'through' || style === 'cross' ? lerp(-0.14, 0.9, k) + Math.sin(k * Math.PI) * 0.45 : -0.14;
    by = isLong ? 0.112 + Math.sin(k * Math.PI * 0.72) * 2.65 : 0.112;
  }
  return {
    pose,
    ball: { visible: true, pos: [bx, by, bz], rot: [t * 24, t * 8, 0], trail: t > 0.48 && (isLong || style === 'through') },
    goal: NO_GOAL_3D,
    phaseLabel: phase,
    events: [{ t: 0.48, type: isLong ? 'kick' : 'pass', intensity: isLong ? 0.75 : 0.5, pos: [-0.14, 0.14, 0.6] }],
  };
}

function buildHeader3D(t: number, mode: 'defensive' | 'attacking'): Evaluated3DFrame {
  const isAtk = mode === 'attacking';
  const frames: Keyframe3D[] = [
    {
      t: 0,
      phase: 'ترقب الكرة العالية',
      pose: basePose3D({
        rootPos: [0, 0.9, -0.32],
        spine: [0.12, 0, 0],
        neck: [-0.35, 0, 0],
        hipL: [-0.35, 0, 0.12],
        kneeL: [0.62, 0, 0],
        hipR: [-0.35, 0, -0.12],
        kneeR: [0.62, 0, 0],
      }),
    },
    {
      t: 0.22,
      phase: 'انضغاط قبل الارتقاء',
      pose: basePose3D({
        rootPos: [0, 0.72, -0.1],
        spine: [0.34, 0, 0],
        neck: [-0.45, 0, 0],
        hipL: [-0.68, 0, 0.14],
        kneeL: [1.18, 0, 0],
        hipR: [-0.68, 0, -0.14],
        kneeR: [1.18, 0, 0],
        shoulderL: [0.55, 0, 0.28],
        elbowL: [-0.65, 0, 0],
        shoulderR: [0.55, 0, -0.28],
        elbowR: [-0.65, 0, 0],
      }),
    },
    {
      t: 0.42,
      ease: 'out',
      phase: 'تقوّس الظهر في أعلى نقطة',
      pose: basePose3D({
        rootPos: [0, 1.54, 0.1],
        rootRot: [-0.18, 0, 0],
        spine: [-0.24, 0, 0],
        neck: [-0.22, 0, 0],
        hipL: [0.35, 0, 0.1],
        kneeL: [0.85, 0, 0],
        hipR: [-0.38, 0, -0.1],
        kneeR: [0.95, 0, 0],
        shoulderL: [-0.85, 0, 0.85],
        elbowL: [-0.85, 0, 0],
        shoulderR: [-0.85, 0, -0.85],
        elbowR: [-0.85, 0, 0],
      }),
    },
    {
      t: 0.52,
      ease: 'out',
      phase: isAtk ? 'رأسية هجومية قاتلة للأسفل!' : 'تشتيت رأسي عالٍ وبعيد',
      pose: basePose3D({
        rootPos: [0, 1.5, 0.25],
        rootRot: [isAtk ? 0.35 : 0.08, 0, 0],
        spine: [isAtk ? 0.45 : 0.14, 0, 0],
        neck: [isAtk ? 0.35 : -0.2, 0, 0],
        hipL: [0.45, 0, 0.1],
        kneeL: [0.65, 0, 0],
        hipR: [-0.3, 0, -0.1],
        kneeR: [0.75, 0, 0],
        shoulderL: [0.55, 0, 0.95],
        elbowL: [-0.75, 0, 0],
        shoulderR: [0.55, 0, -0.95],
        elbowR: [-0.75, 0, 0],
      }),
    },
    {
      t: 0.82,
      ease: 'in',
      phase: 'هبوط متوازن',
      pose: basePose3D({
        rootPos: [0, 0.86, 0.45],
        spine: [0.28, 0, 0],
        hipL: [-0.45, 0, 0.12],
        kneeL: [0.85, 0, 0],
        hipR: [-0.45, 0, -0.12],
        kneeR: [0.85, 0, 0],
      }),
    },
    {
      t: 1,
      phase: 'عودة',
      pose: basePose3D({
        rootPos: [0, 0.9, -0.32],
        spine: [0.12, 0, 0],
        hipL: [-0.35, 0, 0.12],
        kneeL: [0.62, 0, 0],
        hipR: [-0.35, 0, -0.12],
        kneeR: [0.62, 0, 0],
      }),
    },
  ];
  const { pose, phase } = sampleKeyframes3D(frames, t);
  let bx: number;
  let by: number;
  let bz: number;
  if (t < 0.51) {
    const k = t / 0.51;
    bx = lerp(2.2, 0, k);
    by = lerp(2.75, 2.38, k);
    bz = lerp(2.5, 0.48, k);
  } else if (!isAtk) {
    const k = (t - 0.51) / 0.49;
    bx = lerp(0, 0.8, k);
    by = lerp(2.38, 3.25, k);
    bz = lerp(0.48, 5.5, k);
  } else if (t < 0.85) {
    const k = (t - 0.51) / 0.34;
    bx = lerp(0, 1.05, k);
    by = lerp(2.38, 0.68, k);
    bz = lerp(0.48, 5.34, k);
  } else {
    const k2 = (t - 0.85) / 0.15;
    bx = 1.05;
    by = lerp(0.68, 0.2, k2 * k2);
    bz = lerp(5.34, 4.95, k2);
  }
  return {
    pose,
    ball: { visible: true, pos: [bx, by, bz], rot: [t * 20, t * 12, 0], trail: t > 0.5 && t < 0.88 },
    goal: {
      visible: isAtk,
      pos: [0, 0, 3.8],
      rotY: 0,
      impact: isAtk && t > 0.84 ? (t - 0.84) / 0.16 : 0,
      impactLocal: [1.05, 0.68, 0],
    },
    phaseLabel: phase,
    events: [
      { t: 0.51, type: 'pass', intensity: 0.85, pos: [0, 2.38, 0.48] },
      ...(isAtk ? [{ t: 0.85, type: 'net' as const, intensity: 0.85, pos: [1.05, 0.68, 5.34] as Tuple3 }] : []),
    ],
  };
}

// Build a genuine THREE.AnimationClip for GLB / Three.js AnimationMixer export!
export function buildThreeAnimationClip(actionId: AnimationId, sampleCount = 32): THREE.AnimationClip {
  const meta = getAnimationMeta(actionId);
  const dur = meta.durationSec;
  const times: number[] = [];
  for (let i = 0; i <= sampleCount; i++) {
    times.push((i / sampleCount) * dur);
  }

  const jointKeys: Array<{
    nodeName: string;
    getter: (p: Pose3D) => Tuple3;
  }> = [
    { nodeName: 'Pelvis', getter: (p) => p.rootRot },
    { nodeName: 'Spine', getter: (p) => p.spine },
    { nodeName: 'Chest', getter: (p) => p.chest },
    { nodeName: 'Neck', getter: (p) => p.neck },
    { nodeName: 'Head', getter: (p) => p.head },
    { nodeName: 'HipL', getter: (p) => p.hipL },
    { nodeName: 'KneeL', getter: (p) => p.kneeL },
    { nodeName: 'AnkleL', getter: (p) => p.ankleL },
    { nodeName: 'HipR', getter: (p) => p.hipR },
    { nodeName: 'KneeR', getter: (p) => p.kneeR },
    { nodeName: 'AnkleR', getter: (p) => p.ankleR },
    { nodeName: 'ShoulderL', getter: (p) => p.shoulderL },
    { nodeName: 'ElbowL', getter: (p) => p.elbowL },
    { nodeName: 'WristL', getter: (p) => p.wristL },
    { nodeName: 'ShoulderR', getter: (p) => p.shoulderR },
    { nodeName: 'ElbowR', getter: (p) => p.elbowR },
    { nodeName: 'WristR', getter: (p) => p.wristR },
  ];

  const pelvisPositions: number[] = [];
  const ballPositions: number[] = [];
  const quatBuffers: Record<string, number[]> = {};
  for (const j of jointKeys) quatBuffers[j.nodeName] = [];

  const euler = new THREE.Euler();
  const quat = new THREE.Quaternion();

  for (let i = 0; i <= sampleCount; i++) {
    const t = i / sampleCount;
    const frame = evaluate3DAnimation(actionId, t);
    pelvisPositions.push(frame.pose.rootPos[0], frame.pose.rootPos[1], frame.pose.rootPos[2]);
    ballPositions.push(frame.ball.pos[0], frame.ball.pos[1], frame.ball.pos[2]);

    for (const j of jointKeys) {
      const r = j.getter(frame.pose);
      euler.set(r[0], r[1], r[2], 'XYZ');
      quat.setFromEuler(euler);
      quatBuffers[j.nodeName].push(quat.x, quat.y, quat.z, quat.w);
    }
  }

  const tracks: THREE.KeyframeTrack[] = [
    new THREE.VectorKeyframeTrack('Pelvis.position', times, pelvisPositions),
    new THREE.VectorKeyframeTrack('MatchBall.position', times, ballPositions),
  ];

  for (const j of jointKeys) {
    tracks.push(new THREE.QuaternionKeyframeTrack(`${j.nodeName}.quaternion`, times, quatBuffers[j.nodeName]));
  }

  return new THREE.AnimationClip(actionId, dur, tracks);
}
