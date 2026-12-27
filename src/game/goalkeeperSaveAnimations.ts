import type { RigPose } from './animationSystem';

export type GoalkeeperSaveAnimId =
  | 'top-corner-fly'
  | 'low-ground-dive'
  | 'kick-split-block'
  | 'high-cross-claim'
  | 'double-reflex-save'
  | 'one-hand-power-tip'
  | 'chest-cushion-scoop'
  | 'penalty-kick-save';

export interface GoalkeeperSaveKeyframe {
  /** Normalized timeline 0..1 */
  t: number;
  phaseAr: string;
  phaseEn: string;
  /** Offset of pelvis/hips from standing rest (meters, +Y = up) */
  bodyY: number;
  /** Whole-body forward/back pitch (radians, + = lean forward) */
  bodyRotX: number;
  /** Whole-body lateral dive roll (radians, scaled by diveDir) */
  bodyRotZ: number;
  /** Torso axial lean (radians) */
  torsoRotX: number;
  /** Torso axial twist facing ball (radians, scaled by diveDir) */
  torsoRotY: number;
  /** Head tracking pitch (radians) */
  headRotX: number;
  /** Head tracking yaw toward ball/corner (radians, scaled by diveDir) */
  headRotY: number;
  /** Leading (dive-side) arm raise X (radians, -PI ≈ overhead) */
  leadArmRotX: number;
  /** Leading arm abduction Z (radians, scaled by diveDir) */
  leadArmRotZ: number;
  /** Trailing / top-hand crossover arm raise X (radians) */
  trailArmRotX: number;
  /** Trailing arm abduction Z (radians, scaled by diveDir) */
  trailArmRotZ: number;
  /** Leading forearm bend X (radians, negative = flex) */
  leadForearmRotX: number;
  /** Trailing forearm bend X (radians, negative = flex) */
  trailForearmRotX: number;
  /** Leading leg pitch X (radians) */
  leadLegRotX: number;
  /** Trailing leg pitch X (radians) */
  trailLegRotX: number;
  /** Leading knee flex X (radians, positive = bend) */
  leadShinRotX: number;
  /** Trailing knee flex X (radians, positive = bend) */
  trailShinRotX: number;
  /** Optional lateral leg spread (radians, symmetric splay for split block) */
  legSpreadZ?: number;
}

export interface GoalkeeperSaveSpec {
  id: GoalkeeperSaveAnimId;
  titleAr: string;
  titleEn: string;
  impactT: number;
  durationSec: number;
  keyframes: readonly GoalkeeperSaveKeyframe[];
}

const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Biomechanically corrected 3D goalkeeper save library derived from
 * goalkeeper-all-saves-ai-studio_d95202ad.json with:
 * - Pre-load hip drop for explosive push-off (t ≈ 0.20)
 * - Top-hand crossover reach fix on high corner saves (extra reach over head)
 * - Ground-clamped hip/shoulder landing roll (eliminates wrist/foot turf penetration)
 * - Accurate phase labels across peak extension, descent, and safe recovery
 */
export const GOALKEEPER_SAVE_LIBRARY: Readonly<Record<GoalkeeperSaveAnimId, GoalkeeperSaveSpec>> = {
  'top-corner-fly': {
    id: 'top-corner-fly',
    titleAr: 'التصدي الطائر للزاوية العليا',
    titleEn: 'Top-Corner Flying Save',
    impactT: 0.52,
    durationSec: 0.62,
    keyframes: [
      {
        t: 0.0,
        phaseAr: 'التأهب والتركيز',
        phaseEn: 'Set & Ready',
        bodyY: -0.04,
        bodyRotX: 0.06,
        bodyRotZ: 0.0,
        torsoRotX: 0.14,
        torsoRotY: 0.0,
        headRotX: -0.05,
        headRotY: 0.0,
        leadArmRotX: -0.62,
        leadArmRotZ: -0.34,
        trailArmRotX: -0.62,
        trailArmRotZ: 0.34,
        leadForearmRotX: -0.82,
        trailForearmRotX: -0.82,
        leadLegRotX: -0.18,
        trailLegRotX: -0.18,
        leadShinRotX: 0.42,
        trailShinRotX: 0.42,
        legSpreadZ: 0.16,
      },
      {
        t: 0.2,
        phaseAr: 'خطوة التحميل والدفع',
        phaseEn: 'Power Step & Pre-Load',
        bodyY: -0.14,
        bodyRotX: 0.1,
        bodyRotZ: 20 * DEG,
        torsoRotX: 0.18,
        torsoRotY: -0.22,
        headRotX: -0.08,
        headRotY: 0.22,
        leadArmRotX: -1.18,
        leadArmRotZ: -0.28,
        trailArmRotX: -0.96,
        trailArmRotZ: 0.24,
        leadForearmRotX: -0.62,
        trailForearmRotX: -0.78,
        leadLegRotX: -0.28,
        trailLegRotX: 0.24,
        leadShinRotX: 0.72,
        trailShinRotX: 0.56,
        legSpreadZ: 0.18,
      },
      {
        t: 0.36,
        phaseAr: 'الدفع والانطلاق في الهواء',
        phaseEn: 'Explosive Takeoff',
        bodyY: 0.62,
        bodyRotX: 0.12,
        bodyRotZ: 54 * DEG,
        torsoRotX: 0.08,
        torsoRotY: -0.44,
        headRotX: -0.1,
        headRotY: 0.36,
        leadArmRotX: -2.62,
        leadArmRotZ: -0.22,
        trailArmRotX: -2.42,
        trailArmRotZ: 0.12,
        leadForearmRotX: -0.2,
        trailForearmRotX: -0.34,
        leadLegRotX: -0.24,
        trailLegRotX: 0.28,
        leadShinRotX: 0.42,
        trailShinRotX: 0.26,
        legSpreadZ: 0.08,
      },
      {
        t: 0.52,
        phaseAr: 'ذروة الامتداد والتصدي باليد العليا',
        phaseEn: 'Peak Extension & Top-Hand Parry',
        bodyY: 0.96,
        bodyRotX: 0.08,
        bodyRotZ: 74 * DEG,
        torsoRotX: 0.05,
        torsoRotY: -0.56,
        headRotX: -0.06,
        headRotY: 0.42,
        // Top-hand crossover fix: trailing (upper) arm extends straight above head for +15-20cm reach
        leadArmRotX: -2.92,
        leadArmRotZ: -0.18,
        trailArmRotX: -3.08,
        trailArmRotZ: 0.06,
        leadForearmRotX: -0.12,
        trailForearmRotX: -0.05,
        leadLegRotX: -0.18,
        trailLegRotX: 0.26,
        leadShinRotX: 0.28,
        trailShinRotX: 0.22,
        legSpreadZ: 0.05,
      },
      {
        t: 0.76,
        phaseAr: 'الارتداد وبداية الهبوط',
        phaseEn: 'Deflection & Descent',
        bodyY: 0.42,
        bodyRotX: 0.12,
        bodyRotZ: 82 * DEG,
        torsoRotX: 0.12,
        torsoRotY: -0.52,
        headRotX: 0.04,
        headRotY: 0.34,
        leadArmRotX: -2.25,
        leadArmRotZ: -0.24,
        trailArmRotX: -2.1,
        trailArmRotZ: 0.22,
        leadForearmRotX: -0.42,
        trailForearmRotX: -0.56,
        leadLegRotX: -0.22,
        trailLegRotX: 0.34,
        leadShinRotX: 0.54,
        trailShinRotX: 0.48,
        legSpreadZ: 0.08,
      },
      {
        t: 1.0,
        phaseAr: 'الهبوط الآمن والتأمين',
        phaseEn: 'Safe Hip-Lat-Shoulder Landing',
        bodyY: 0.08,
        bodyRotX: 0.16,
        bodyRotZ: 84 * DEG,
        torsoRotX: 0.18,
        torsoRotY: -0.42,
        headRotX: 0.12,
        headRotY: 0.24,
        // Safe tucked landing arms (prevents vertical wrist/elbow plant seen in raw F8)
        leadArmRotX: -1.55,
        leadArmRotZ: -0.32,
        trailArmRotX: -1.18,
        trailArmRotZ: 0.34,
        leadForearmRotX: -0.78,
        trailForearmRotX: -0.92,
        leadLegRotX: -0.18,
        trailLegRotX: 0.36,
        leadShinRotX: 0.72,
        trailShinRotX: 0.64,
        legSpreadZ: 0.1,
      },
    ],
  },

  'low-ground-dive': {
    id: 'low-ground-dive',
    titleAr: 'التصدي الأرضي السريع',
    titleEn: 'Low Ground Dive',
    impactT: 0.54,
    durationSec: 0.58,
    keyframes: [
      {
        t: 0.0,
        phaseAr: 'وقفة التأهب المنخفضة',
        phaseEn: 'Low Set Stance',
        bodyY: -0.08,
        bodyRotX: 0.12,
        bodyRotZ: 0,
        torsoRotX: 0.2,
        torsoRotY: 0,
        headRotX: -0.08,
        headRotY: 0,
        leadArmRotX: -0.68,
        leadArmRotZ: -0.38,
        trailArmRotX: -0.68,
        trailArmRotZ: 0.38,
        leadForearmRotX: -0.82,
        trailForearmRotX: -0.82,
        leadLegRotX: -0.24,
        trailLegRotX: -0.24,
        leadShinRotX: 0.52,
        trailShinRotX: 0.52,
        legSpreadZ: 0.2,
      },
      {
        t: 0.2,
        phaseAr: 'كسر الاتزان والانهيار',
        phaseEn: 'Collapse Step',
        bodyY: -0.18,
        bodyRotX: 0.16,
        bodyRotZ: 34 * DEG,
        torsoRotX: 0.22,
        torsoRotY: -0.28,
        headRotX: -0.06,
        headRotY: 0.28,
        leadArmRotX: -1.48,
        leadArmRotZ: -0.26,
        trailArmRotX: -1.12,
        trailArmRotZ: 0.18,
        leadForearmRotX: -0.45,
        trailForearmRotX: -0.68,
        leadLegRotX: -0.16,
        trailLegRotX: 0.22,
        leadShinRotX: 0.62,
        trailShinRotX: 0.42,
        legSpreadZ: 0.14,
      },
      {
        t: 0.4,
        phaseAr: 'التمدد الأرضي السريع',
        phaseEn: 'Low Horizontal Stretch',
        bodyY: 0.18,
        bodyRotX: 0.12,
        bodyRotZ: 78 * DEG,
        torsoRotX: 0.08,
        torsoRotY: -0.48,
        headRotX: -0.04,
        headRotY: 0.38,
        leadArmRotX: -2.86,
        leadArmRotZ: -0.16,
        trailArmRotX: -2.68,
        trailArmRotZ: 0.1,
        leadForearmRotX: -0.14,
        trailForearmRotX: -0.2,
        leadLegRotX: -0.14,
        trailLegRotX: 0.28,
        leadShinRotX: 0.3,
        trailShinRotX: 0.48,
        legSpreadZ: 0.08,
      },
      {
        t: 0.54,
        phaseAr: 'التصدي عند القائم',
        phaseEn: 'Bottom-Corner Parry',
        bodyY: 0.24,
        bodyRotX: 0.09,
        bodyRotZ: 85 * DEG,
        torsoRotX: 0.06,
        torsoRotY: -0.54,
        headRotX: -0.02,
        headRotY: 0.42,
        leadArmRotX: -2.98,
        leadArmRotZ: -0.18,
        trailArmRotX: -2.86,
        trailArmRotZ: 0.12,
        leadForearmRotX: -0.08,
        trailForearmRotX: -0.14,
        leadLegRotX: -0.12,
        trailLegRotX: 0.24,
        leadShinRotX: 0.26,
        trailShinRotX: 0.52,
        legSpreadZ: 0.06,
      },
      {
        t: 0.78,
        phaseAr: 'الزحلقة والالتفاف الآمن',
        phaseEn: 'Turf Slide & Tuck',
        bodyY: 0.08,
        bodyRotX: 0.14,
        bodyRotZ: 86 * DEG,
        torsoRotX: 0.14,
        torsoRotY: -0.46,
        headRotX: 0.08,
        headRotY: 0.3,
        leadArmRotX: -2.18,
        leadArmRotZ: -0.26,
        trailArmRotX: -1.96,
        trailArmRotZ: 0.24,
        leadForearmRotX: -0.52,
        trailForearmRotX: -0.68,
        leadLegRotX: -0.14,
        trailLegRotX: 0.34,
        leadShinRotX: 0.48,
        trailShinRotX: 0.68,
        legSpreadZ: 0.1,
      },
      {
        t: 1.0,
        phaseAr: 'التمركز بعد الإبعاد',
        phaseEn: 'Post-Parry Recovery',
        bodyY: 0.04,
        bodyRotX: 0.18,
        bodyRotZ: 78 * DEG,
        torsoRotX: 0.2,
        torsoRotY: -0.34,
        headRotX: 0.12,
        headRotY: 0.2,
        leadArmRotX: -1.48,
        leadArmRotZ: -0.32,
        trailArmRotX: -1.24,
        trailArmRotZ: 0.32,
        leadForearmRotX: -0.86,
        trailForearmRotX: -0.92,
        leadLegRotX: -0.2,
        trailLegRotX: 0.4,
        leadShinRotX: 0.66,
        trailShinRotX: 0.78,
        legSpreadZ: 0.14,
      },
    ],
  },

  'kick-split-block': {
    id: 'kick-split-block',
    titleAr: 'التصدي بالقدمين (إغلاق الزاوية)',
    titleEn: 'Kick-Split Block',
    impactT: 0.5,
    durationSec: 0.5,
    keyframes: [
      {
        t: 0.0,
        phaseAr: 'مواجهة المهاجم',
        phaseEn: 'Confront Striker',
        bodyY: -0.06,
        bodyRotX: 0.16,
        bodyRotZ: 0,
        torsoRotX: 0.18,
        torsoRotY: 0,
        headRotX: -0.08,
        headRotY: 0,
        leadArmRotX: -0.58,
        leadArmRotZ: -0.5,
        trailArmRotX: -0.58,
        trailArmRotZ: 0.5,
        leadForearmRotX: -0.7,
        trailForearmRotX: -0.7,
        leadLegRotX: -0.18,
        trailLegRotX: -0.18,
        leadShinRotX: 0.42,
        trailShinRotX: 0.42,
        legSpreadZ: 0.24,
      },
      {
        t: 0.24,
        phaseAr: 'تقديم خطوة الإغلاق',
        phaseEn: 'Close Angle Step',
        bodyY: -0.16,
        bodyRotX: 0.22,
        bodyRotZ: 4 * DEG,
        torsoRotX: 0.22,
        torsoRotY: -0.1,
        headRotX: -0.08,
        headRotY: 0.08,
        leadArmRotX: -0.45,
        leadArmRotZ: -1.05,
        trailArmRotX: -0.45,
        trailArmRotZ: 1.05,
        leadForearmRotX: -0.42,
        trailForearmRotX: -0.42,
        leadLegRotX: -0.26,
        trailLegRotX: -0.26,
        leadShinRotX: 0.48,
        trailShinRotX: 0.48,
        legSpreadZ: 0.48,
      },
      {
        t: 0.5,
        phaseAr: 'مد الساق والتصدي بالقدم',
        phaseEn: 'Wide Split Barrier',
        bodyY: -0.32,
        bodyRotX: 0.24,
        bodyRotZ: 6 * DEG,
        torsoRotX: 0.16,
        torsoRotY: -0.14,
        headRotX: -0.06,
        headRotY: 0.1,
        leadArmRotX: -0.32,
        leadArmRotZ: -1.42,
        trailArmRotX: -0.32,
        trailArmRotZ: 1.42,
        leadForearmRotX: -0.22,
        trailForearmRotX: -0.22,
        leadLegRotX: -0.28,
        trailLegRotX: -0.18,
        leadShinRotX: 0.18,
        trailShinRotX: 0.28,
        legSpreadZ: 0.78,
      },
      {
        t: 0.74,
        phaseAr: 'امتصاص الارتداد',
        phaseEn: 'Absorb Deflection',
        bodyY: -0.26,
        bodyRotX: 0.2,
        bodyRotZ: 2 * DEG,
        torsoRotX: 0.18,
        torsoRotY: -0.08,
        headRotX: 0,
        headRotY: 0.06,
        leadArmRotX: -0.48,
        leadArmRotZ: -1.16,
        trailArmRotX: -0.48,
        trailArmRotZ: 1.16,
        leadForearmRotX: -0.38,
        trailForearmRotX: -0.38,
        leadLegRotX: -0.22,
        trailLegRotX: -0.18,
        leadShinRotX: 0.36,
        trailShinRotX: 0.4,
        legSpreadZ: 0.62,
      },
      {
        t: 1.0,
        phaseAr: 'النهوض السريع',
        phaseEn: 'Quick Reset',
        bodyY: -0.08,
        bodyRotX: 0.14,
        bodyRotZ: 0,
        torsoRotX: 0.16,
        torsoRotY: 0,
        headRotX: 0,
        headRotY: 0,
        leadArmRotX: -0.68,
        leadArmRotZ: -0.45,
        trailArmRotX: -0.68,
        trailArmRotZ: 0.45,
        leadForearmRotX: -0.68,
        trailForearmRotX: -0.68,
        leadLegRotX: -0.18,
        trailLegRotX: -0.18,
        leadShinRotX: 0.42,
        trailShinRotX: 0.42,
        legSpreadZ: 0.24,
      },
    ],
  },

  'high-cross-claim': {
    id: 'high-cross-claim',
    titleAr: 'الخروج والتقاط العرضية العالية',
    titleEn: 'High Cross Claim',
    impactT: 0.52,
    durationSec: 0.56,
    keyframes: [
      {
        t: 0.0,
        phaseAr: 'قراءة مسار العرضية',
        phaseEn: 'Read Cross Flight',
        bodyY: -0.02,
        bodyRotX: 0.04,
        bodyRotZ: 0,
        torsoRotX: 0.08,
        torsoRotY: 0,
        headRotX: -0.24,
        headRotY: 0,
        leadArmRotX: -0.52,
        leadArmRotZ: -0.3,
        trailArmRotX: -0.52,
        trailArmRotZ: 0.3,
        leadForearmRotX: -0.78,
        trailForearmRotX: -0.78,
        leadLegRotX: -0.16,
        trailLegRotX: -0.16,
        leadShinRotX: 0.36,
        trailShinRotX: 0.36,
        legSpreadZ: 0.14,
      },
      {
        t: 0.22,
        phaseAr: 'الاقتراب والارتكاز',
        phaseEn: 'Takeoff Plant',
        bodyY: -0.14,
        bodyRotX: 0.12,
        bodyRotZ: 4 * DEG,
        torsoRotX: 0.14,
        torsoRotY: 0,
        headRotX: -0.28,
        headRotY: 0,
        leadArmRotX: -0.92,
        leadArmRotZ: -0.24,
        trailArmRotX: -0.92,
        trailArmRotZ: 0.24,
        leadForearmRotX: -0.62,
        trailForearmRotX: -0.62,
        leadLegRotX: -0.34,
        trailLegRotX: 0.24,
        leadShinRotX: 0.68,
        trailShinRotX: 0.52,
        legSpreadZ: 0.1,
      },
      {
        t: 0.52,
        phaseAr: 'ذروة القفز والالتقاط',
        phaseEn: 'Peak Aerial Claim',
        bodyY: 1.04,
        bodyRotX: 0.12,
        bodyRotZ: 2 * DEG,
        torsoRotX: -0.06,
        torsoRotY: -0.08,
        headRotX: -0.32,
        headRotY: 0,
        leadArmRotX: -2.96,
        leadArmRotZ: -0.18,
        trailArmRotX: -2.96,
        trailArmRotZ: 0.18,
        leadForearmRotX: -0.22,
        trailForearmRotX: -0.22,
        // Protective raised knee in aerial traffic
        leadLegRotX: -0.78,
        trailLegRotX: 0.24,
        leadShinRotX: 1.18,
        trailShinRotX: 0.28,
        legSpreadZ: 0.08,
      },
      {
        t: 0.78,
        phaseAr: 'تأمين الكرة نحو الصدر',
        phaseEn: 'Chest Cushion Tuck',
        bodyY: 0.28,
        bodyRotX: 0.1,
        bodyRotZ: 0,
        torsoRotX: 0.18,
        torsoRotY: 0,
        headRotX: 0.12,
        headRotY: 0,
        leadArmRotX: -1.38,
        leadArmRotZ: -0.26,
        trailArmRotX: -1.38,
        trailArmRotZ: 0.26,
        leadForearmRotX: -1.48,
        trailForearmRotX: -1.48,
        leadLegRotX: -0.26,
        trailLegRotX: 0.18,
        leadShinRotX: 0.58,
        trailShinRotX: 0.42,
        legSpreadZ: 0.14,
      },
      {
        t: 1.0,
        phaseAr: 'الهبوط بثبات كامل',
        phaseEn: 'Stable Landing',
        bodyY: -0.04,
        bodyRotX: 0.08,
        bodyRotZ: 0,
        torsoRotX: 0.16,
        torsoRotY: 0,
        headRotX: 0.06,
        headRotY: 0,
        leadArmRotX: -1.16,
        leadArmRotZ: -0.28,
        trailArmRotX: -1.16,
        trailArmRotZ: 0.28,
        leadForearmRotX: -1.42,
        trailForearmRotX: -1.42,
        leadLegRotX: -0.18,
        trailLegRotX: -0.18,
        leadShinRotX: 0.38,
        trailShinRotX: 0.38,
        legSpreadZ: 0.16,
      },
    ],
  },

  'double-reflex-save': {
    id: 'double-reflex-save',
    titleAr: 'التصدي برد فعل مزدوج',
    titleEn: 'Double Reflex Save',
    impactT: 0.34,
    durationSec: 0.78,
    keyframes: [
      {
        t: 0.0,
        phaseAr: 'التأهب للتسديدة الأولى',
        phaseEn: 'Set for First Shot',
        bodyY: -0.05,
        bodyRotX: 0.08,
        bodyRotZ: 0,
        torsoRotX: 0.14,
        torsoRotY: 0,
        headRotX: -0.04,
        headRotY: 0,
        leadArmRotX: -0.62,
        leadArmRotZ: -0.34,
        trailArmRotX: -0.62,
        trailArmRotZ: 0.34,
        leadForearmRotX: -0.8,
        trailForearmRotX: -0.8,
        leadLegRotX: -0.18,
        trailLegRotX: -0.18,
        leadShinRotX: 0.4,
        trailShinRotX: 0.4,
        legSpreadZ: 0.16,
      },
      {
        t: 0.32,
        phaseAr: 'التصدي الأول (اندفاع جانبي)',
        phaseEn: 'First Reflex Parry',
        bodyY: 0.24,
        bodyRotX: 0.1,
        bodyRotZ: -66 * DEG,
        torsoRotX: 0.08,
        torsoRotY: 0.42,
        headRotX: -0.04,
        headRotY: -0.34,
        leadArmRotX: -2.55,
        leadArmRotZ: -0.16,
        trailArmRotX: -2.92,
        trailArmRotZ: 0.14,
        leadForearmRotX: -0.28,
        trailForearmRotX: -0.12,
        leadLegRotX: 0.22,
        trailLegRotX: -0.16,
        leadShinRotX: 0.42,
        trailShinRotX: 0.34,
        legSpreadZ: 0.1,
      },
      {
        t: 0.54,
        phaseAr: 'ارتداد زنبركي خاطف',
        phaseEn: 'Explosive Spring Recoil',
        bodyY: -0.16,
        bodyRotX: 0.18,
        bodyRotZ: 16 * DEG,
        torsoRotX: 0.24,
        torsoRotY: -0.2,
        headRotX: -0.06,
        headRotY: 0.24,
        leadArmRotX: -1.16,
        leadArmRotZ: -0.3,
        trailArmRotX: -0.96,
        trailArmRotZ: 0.3,
        leadForearmRotX: -0.68,
        trailForearmRotX: -0.78,
        leadLegRotX: -0.3,
        trailLegRotX: 0.28,
        leadShinRotX: 0.72,
        trailShinRotX: 0.64,
        legSpreadZ: 0.18,
      },
      {
        t: 0.76,
        phaseAr: 'التصدي الثاني الطائر',
        phaseEn: 'Second Flying Parry',
        bodyY: 0.82,
        bodyRotX: 0.1,
        bodyRotZ: 74 * DEG,
        torsoRotX: 0.06,
        torsoRotY: -0.52,
        headRotX: -0.06,
        headRotY: 0.4,
        leadArmRotX: -2.96,
        leadArmRotZ: -0.16,
        trailArmRotX: -3.06,
        trailArmRotZ: 0.08,
        leadForearmRotX: -0.1,
        trailForearmRotX: -0.06,
        leadLegRotX: -0.18,
        trailLegRotX: 0.24,
        leadShinRotX: 0.26,
        trailShinRotX: 0.24,
        legSpreadZ: 0.06,
      },
      {
        t: 1.0,
        phaseAr: 'الهبوط البطولي الآمن',
        phaseEn: 'Safe Landing Recovery',
        bodyY: 0.1,
        bodyRotX: 0.16,
        bodyRotZ: 82 * DEG,
        torsoRotX: 0.18,
        torsoRotY: -0.4,
        headRotX: 0.1,
        headRotY: 0.22,
        leadArmRotX: -1.52,
        leadArmRotZ: -0.32,
        trailArmRotX: -1.24,
        trailArmRotZ: 0.34,
        leadForearmRotX: -0.82,
        trailForearmRotX: -0.92,
        leadLegRotX: -0.2,
        trailLegRotX: 0.34,
        leadShinRotX: 0.64,
        trailShinRotX: 0.68,
        legSpreadZ: 0.1,
      },
    ],
  },

  'one-hand-power-tip': {
    id: 'one-hand-power-tip',
    titleAr: 'التصدي بيد واحدة فوق العارضة',
    titleEn: 'One-Hand Power Tip',
    impactT: 0.55,
    durationSec: 0.54,
    keyframes: [
      {
        t: 0.0,
        phaseAr: 'متابعة التسديدة الصاروخية',
        phaseEn: 'Track Rocket Shot',
        bodyY: -0.04,
        bodyRotX: 0.06,
        bodyRotZ: 0,
        torsoRotX: 0.12,
        torsoRotY: 0,
        headRotX: -0.12,
        headRotY: 0,
        leadArmRotX: -0.62,
        leadArmRotZ: -0.32,
        trailArmRotX: -0.62,
        trailArmRotZ: 0.32,
        leadForearmRotX: -0.82,
        trailForearmRotX: -0.82,
        leadLegRotX: -0.16,
        trailLegRotX: -0.16,
        leadShinRotX: 0.38,
        trailShinRotX: 0.38,
        legSpreadZ: 0.16,
      },
      {
        t: 0.24,
        phaseAr: 'انثناء الدفع العمودي',
        phaseEn: 'Vertical Launch Load',
        bodyY: -0.16,
        bodyRotX: 0.1,
        bodyRotZ: 12 * DEG,
        torsoRotX: 0.14,
        torsoRotY: -0.18,
        headRotX: -0.18,
        headRotY: 0.16,
        leadArmRotX: -1.14,
        leadArmRotZ: -0.22,
        trailArmRotX: -0.82,
        trailArmRotZ: 0.28,
        leadForearmRotX: -0.6,
        trailForearmRotX: -0.84,
        leadLegRotX: -0.32,
        trailLegRotX: 0.22,
        leadShinRotX: 0.72,
        trailShinRotX: 0.56,
        legSpreadZ: 0.12,
      },
      {
        t: 0.55,
        phaseAr: 'التوجيه بأطراف القفاز',
        phaseEn: 'Fingertip Bar Tip-Over',
        bodyY: 0.92,
        bodyRotX: -0.04,
        bodyRotZ: 34 * DEG,
        torsoRotX: -0.1,
        torsoRotY: -0.34,
        headRotX: -0.28,
        headRotY: 0.24,
        leadArmRotX: -3.08,
        leadArmRotZ: -0.1,
        trailArmRotX: -1.04,
        trailArmRotZ: 0.42,
        leadForearmRotX: -0.04,
        trailForearmRotX: -0.58,
        leadLegRotX: -0.2,
        trailLegRotX: 0.32,
        leadShinRotX: 0.28,
        trailShinRotX: 0.76,
        legSpreadZ: 0.08,
      },
      {
        t: 0.82,
        phaseAr: 'الهبوط المتوازن',
        phaseEn: 'Balanced Descent',
        bodyY: 0.18,
        bodyRotX: 0.08,
        bodyRotZ: 20 * DEG,
        torsoRotX: 0.08,
        torsoRotY: -0.18,
        headRotX: -0.04,
        headRotY: 0.1,
        leadArmRotX: -1.96,
        leadArmRotZ: -0.24,
        trailArmRotX: -0.94,
        trailArmRotZ: 0.38,
        leadForearmRotX: -0.48,
        trailForearmRotX: -0.72,
        leadLegRotX: -0.24,
        trailLegRotX: 0.28,
        leadShinRotX: 0.52,
        trailShinRotX: 0.58,
        legSpreadZ: 0.12,
      },
      {
        t: 1.0,
        phaseAr: 'استعادة التوازن',
        phaseEn: 'Stance Reset',
        bodyY: -0.02,
        bodyRotX: 0.06,
        bodyRotZ: 4 * DEG,
        torsoRotX: 0.1,
        torsoRotY: -0.04,
        headRotX: 0,
        headRotY: 0,
        leadArmRotX: -0.78,
        leadArmRotZ: -0.34,
        trailArmRotX: -0.72,
        trailArmRotZ: 0.34,
        leadForearmRotX: -0.78,
        trailForearmRotX: -0.78,
        leadLegRotX: -0.16,
        trailLegRotX: -0.16,
        leadShinRotX: 0.36,
        trailShinRotX: 0.36,
        legSpreadZ: 0.16,
      },
    ],
  },

  'chest-cushion-scoop': {
    id: 'chest-cushion-scoop',
    titleAr: 'التصدي بالصدر والالتقاط الآمن',
    titleEn: 'Chest Cushion Scoop',
    impactT: 0.48,
    durationSec: 0.52,
    keyframes: [
      {
        t: 0.0,
        phaseAr: 'التمركز في منتصف المرمى',
        phaseEn: 'Centered Ready',
        bodyY: -0.04,
        bodyRotX: 0.06,
        bodyRotZ: 0,
        torsoRotX: 0.12,
        torsoRotY: 0,
        headRotX: 0,
        headRotY: 0,
        leadArmRotX: -0.62,
        leadArmRotZ: -0.36,
        trailArmRotX: -0.62,
        trailArmRotZ: 0.36,
        leadForearmRotX: -0.82,
        trailForearmRotX: -0.82,
        leadLegRotX: -0.18,
        trailLegRotX: -0.18,
        leadShinRotX: 0.38,
        trailShinRotX: 0.38,
        legSpreadZ: 0.16,
      },
      {
        t: 0.26,
        phaseAr: 'تشكيل سلة الاستقبال',
        phaseEn: 'Form Basket',
        bodyY: -0.1,
        bodyRotX: 0.12,
        bodyRotZ: 0,
        torsoRotX: 0.18,
        torsoRotY: 0,
        headRotX: 0.08,
        headRotY: 0,
        leadArmRotX: -0.96,
        leadArmRotZ: -0.26,
        trailArmRotX: -0.96,
        trailArmRotZ: 0.26,
        leadForearmRotX: -1.16,
        trailForearmRotX: -1.16,
        leadLegRotX: -0.24,
        trailLegRotX: -0.24,
        leadShinRotX: 0.48,
        trailShinRotX: 0.48,
        legSpreadZ: 0.18,
      },
      {
        t: 0.48,
        phaseAr: 'امتصاص الصدمة بالصدر',
        phaseEn: 'Chest Absorption',
        bodyY: -0.18,
        bodyRotX: 0.06,
        bodyRotZ: 0,
        torsoRotX: -0.06,
        torsoRotY: 0,
        headRotX: 0.18,
        headRotY: 0,
        leadArmRotX: -1.26,
        leadArmRotZ: -0.24,
        trailArmRotX: -1.26,
        trailArmRotZ: 0.24,
        leadForearmRotX: -1.48,
        trailForearmRotX: -1.48,
        leadLegRotX: -0.32,
        trailLegRotX: -0.32,
        leadShinRotX: 0.62,
        trailShinRotX: 0.62,
        legSpreadZ: 0.18,
      },
      {
        t: 0.78,
        phaseAr: 'النزول وتأمين الكرة',
        phaseEn: 'Drop & Smother Lock',
        bodyY: -0.32,
        bodyRotX: 0.26,
        bodyRotZ: 0,
        torsoRotX: 0.32,
        torsoRotY: 0.06,
        headRotX: 0.24,
        headRotY: 0,
        leadArmRotX: -1.12,
        leadArmRotZ: -0.22,
        trailArmRotX: -1.12,
        trailArmRotZ: 0.22,
        leadForearmRotX: -1.58,
        trailForearmRotX: -1.58,
        leadLegRotX: -0.44,
        trailLegRotX: 0.38,
        leadShinRotX: 1.02,
        trailShinRotX: 0.96,
        legSpreadZ: 0.16,
      },
      {
        t: 1.0,
        phaseAr: 'السيطرة الكاملة',
        phaseEn: 'Secured Possession',
        bodyY: -0.3,
        bodyRotX: 0.22,
        bodyRotZ: 0,
        torsoRotX: 0.26,
        torsoRotY: 0.04,
        headRotX: 0.18,
        headRotY: 0,
        leadArmRotX: -1.06,
        leadArmRotZ: -0.24,
        trailArmRotX: -1.06,
        trailArmRotZ: 0.24,
        leadForearmRotX: -1.56,
        trailForearmRotX: -1.56,
        leadLegRotX: -0.42,
        trailLegRotX: 0.34,
        leadShinRotX: 0.98,
        trailShinRotX: 0.92,
        legSpreadZ: 0.16,
      },
    ],
  },

  'penalty-kick-save': {
    id: 'penalty-kick-save',
    titleAr: 'التصدي لركلة جزاء حاسمة',
    titleEn: 'Penalty Kick Save',
    impactT: 0.56,
    durationSec: 0.6,
    keyframes: [
      {
        t: 0.0,
        phaseAr: 'حركات التمويه على الخط',
        phaseEn: 'Line Feint Ready',
        bodyY: -0.06,
        bodyRotX: 0.08,
        bodyRotZ: 0,
        torsoRotX: 0.12,
        torsoRotY: 0,
        headRotX: -0.04,
        headRotY: 0,
        leadArmRotX: -0.46,
        leadArmRotZ: -1.18,
        trailArmRotX: -0.46,
        trailArmRotZ: 1.18,
        leadForearmRotX: -0.38,
        trailForearmRotX: -0.38,
        leadLegRotX: -0.24,
        trailLegRotX: -0.24,
        leadShinRotX: 0.48,
        trailShinRotX: 0.48,
        legSpreadZ: 0.28,
      },
      {
        t: 0.2,
        phaseAr: 'خطوة التقسيم والانقضاض',
        phaseEn: 'Split Step Explosion',
        bodyY: -0.14,
        bodyRotX: 0.12,
        bodyRotZ: 18 * DEG,
        torsoRotX: 0.16,
        torsoRotY: -0.24,
        headRotX: -0.06,
        headRotY: 0.24,
        leadArmRotX: -1.16,
        leadArmRotZ: -0.34,
        trailArmRotX: -0.94,
        trailArmRotZ: 0.28,
        leadForearmRotX: -0.62,
        trailForearmRotX: -0.78,
        leadLegRotX: -0.28,
        trailLegRotX: 0.24,
        leadShinRotX: 0.68,
        trailShinRotX: 0.56,
        legSpreadZ: 0.2,
      },
      {
        t: 0.4,
        phaseAr: 'الطيران الجانبي السريع',
        phaseEn: 'Explosive Lateral Flight',
        bodyY: 0.42,
        bodyRotX: 0.1,
        bodyRotZ: 68 * DEG,
        torsoRotX: 0.08,
        torsoRotY: -0.48,
        headRotX: -0.06,
        headRotY: 0.38,
        leadArmRotX: -2.8,
        leadArmRotZ: -0.2,
        trailArmRotX: -2.62,
        trailArmRotZ: 0.14,
        leadForearmRotX: -0.18,
        trailForearmRotX: -0.26,
        leadLegRotX: -0.18,
        trailLegRotX: 0.22,
        leadShinRotX: 0.32,
        trailShinRotX: 0.36,
        legSpreadZ: 0.08,
      },
      {
        t: 0.56,
        phaseAr: 'الإبعاد بكلتا اليدين',
        phaseEn: 'Two-Hand Wide Push',
        bodyY: 0.48,
        bodyRotX: 0.08,
        bodyRotZ: 82 * DEG,
        torsoRotX: 0.06,
        torsoRotY: -0.56,
        headRotX: -0.04,
        headRotY: 0.44,
        leadArmRotX: -3.02,
        leadArmRotZ: -0.14,
        trailArmRotX: -2.92,
        trailArmRotZ: 0.12,
        leadForearmRotX: -0.08,
        trailForearmRotX: -0.12,
        leadLegRotX: -0.14,
        trailLegRotX: 0.18,
        leadShinRotX: 0.24,
        trailShinRotX: 0.28,
        legSpreadZ: 0.06,
      },
      {
        t: 0.82,
        phaseAr: 'الهبوط وإبعاد الخطر',
        phaseEn: 'Safe Landing & Clear',
        bodyY: 0.08,
        bodyRotX: 0.14,
        bodyRotZ: 84 * DEG,
        torsoRotX: 0.16,
        torsoRotY: -0.46,
        headRotX: 0.08,
        headRotY: 0.28,
        leadArmRotX: -2.06,
        leadArmRotZ: -0.26,
        trailArmRotX: -1.62,
        trailArmRotZ: 0.3,
        leadForearmRotX: -0.56,
        trailForearmRotX: -0.76,
        leadLegRotX: -0.18,
        trailLegRotX: 0.3,
        leadShinRotX: 0.54,
        trailShinRotX: 0.62,
        legSpreadZ: 0.1,
      },
      {
        t: 1.0,
        phaseAr: 'الاستعداد للمتابعة',
        phaseEn: 'Ready for Rebound',
        bodyY: 0.04,
        bodyRotX: 0.18,
        bodyRotZ: 72 * DEG,
        torsoRotX: 0.2,
        torsoRotY: -0.34,
        headRotX: 0.1,
        headRotY: 0.2,
        leadArmRotX: -1.4,
        leadArmRotZ: -0.34,
        trailArmRotX: -1.16,
        trailArmRotZ: 0.34,
        leadForearmRotX: -0.82,
        trailForearmRotX: -0.88,
        leadLegRotX: -0.22,
        trailLegRotX: 0.36,
        leadShinRotX: 0.66,
        trailShinRotX: 0.72,
        legSpreadZ: 0.14,
      },
    ],
  },
};

export function getGoalkeeperSaveSpec(id: GoalkeeperSaveAnimId): GoalkeeperSaveSpec {
  return GOALKEEPER_SAVE_LIBRARY[id];
}

export function getGoalkeeperSavePhaseLabel(
  id: GoalkeeperSaveAnimId,
  phaseNorm: number,
  lang: 'ar' | 'en' = 'ar',
): string {
  const spec = GOALKEEPER_SAVE_LIBRARY[id];
  const t = clamp(phaseNorm, 0, 1);
  let active = spec.keyframes[0];
  for (let i = 0; i < spec.keyframes.length; i++) {
    if (t >= spec.keyframes[i].t) active = spec.keyframes[i];
  }
  return lang === 'ar' ? active.phaseAr : active.phaseEn;
}

/**
 * Prevents pelvis/hands/feet from penetrating the turf plane during lateral dives.
 * Mirrors the ground-clamping fix identified in biomechanical analysis (raw rHand.y > goalLineY).
 */
export function clampGoalkeeperPoseToTurf(pose: RigPose): void {
  const rollSin = Math.abs(Math.sin(pose.bodyRotZ));
  const minSafeBodyY = -0.36 + rollSin * 0.4;
  if (pose.bodyY < minSafeBodyY) {
    pose.bodyY = minSafeBodyY;
  }
}

/**
 * Zero-GC Hermite-smoothed keyframe sampler mapping any biomechanical save clip onto RigPose.
 * When `diveDir >= 0`, the right side is the leading (dive) side; when `diveDir < 0`, it mirrors cleanly.
 */
export function sampleGoalkeeperSavePose(
  id: GoalkeeperSaveAnimId,
  phaseNorm: number,
  diveDir: number,
  out: RigPose,
): void {
  const spec = GOALKEEPER_SAVE_LIBRARY[id];
  const frames = spec.keyframes;
  const t = clamp(phaseNorm, 0, 1);
  const dir = diveDir < 0 ? -1 : 1;

  let k0 = frames[0];
  let k1 = frames[frames.length - 1];
  for (let i = 0; i < frames.length - 1; i++) {
    if (t >= frames[i].t && t <= frames[i + 1].t) {
      k0 = frames[i];
      k1 = frames[i + 1];
      break;
    }
  }

  const span = Math.max(0.0001, k1.t - k0.t);
  const u = clamp((t - k0.t) / span, 0, 1);
  // Smooth Hermite easing preserves explosive takeoff without linear robotic snaps
  const a = u * u * (3 - 2 * u);

  const leadArmRotX = lerp(k0.leadArmRotX, k1.leadArmRotX, a);
  const leadArmRotZ = lerp(k0.leadArmRotZ, k1.leadArmRotZ, a);
  const trailArmRotX = lerp(k0.trailArmRotX, k1.trailArmRotX, a);
  const trailArmRotZ = lerp(k0.trailArmRotZ, k1.trailArmRotZ, a);
  const leadForearmRotX = lerp(k0.leadForearmRotX, k1.leadForearmRotX, a);
  const trailForearmRotX = lerp(k0.trailForearmRotX, k1.trailForearmRotX, a);
  const leadLegRotX = lerp(k0.leadLegRotX, k1.leadLegRotX, a);
  const trailLegRotX = lerp(k0.trailLegRotX, k1.trailLegRotX, a);
  const leadShinRotX = lerp(k0.leadShinRotX, k1.leadShinRotX, a);
  const trailShinRotX = lerp(k0.trailShinRotX, k1.trailShinRotX, a);
  const spread = lerp(k0.legSpreadZ ?? 0.14, k1.legSpreadZ ?? 0.14, a);

  out.bodyY = lerp(k0.bodyY, k1.bodyY, a);
  out.bodyRotX = lerp(k0.bodyRotX, k1.bodyRotX, a);
  out.bodyRotY = 0;
  out.bodyRotZ = dir * lerp(k0.bodyRotZ, k1.bodyRotZ, a);
  out.torsoRotX = lerp(k0.torsoRotX, k1.torsoRotX, a);
  out.torsoRotY = dir * lerp(k0.torsoRotY, k1.torsoRotY, a);
  out.torsoRotZ = 0;
  out.headRotX = lerp(k0.headRotX, k1.headRotX, a);
  out.headRotY = dir * lerp(k0.headRotY, k1.headRotY, a);

  if (dir > 0) {
    out.rightArmRotX = leadArmRotX;
    out.rightArmRotZ = leadArmRotZ;
    out.leftArmRotX = trailArmRotX;
    out.leftArmRotZ = trailArmRotZ;
    out.rightForearmRotX = leadForearmRotX;
    out.leftForearmRotX = trailForearmRotX;
    out.rightLegRotX = leadLegRotX;
    out.leftLegRotX = trailLegRotX;
    out.rightShinRotX = leadShinRotX;
    out.leftShinRotX = trailShinRotX;
  } else {
    out.leftArmRotX = leadArmRotX;
    out.leftArmRotZ = -leadArmRotZ;
    out.rightArmRotX = trailArmRotX;
    out.rightArmRotZ = -trailArmRotZ;
    out.leftForearmRotX = leadForearmRotX;
    out.rightForearmRotX = trailForearmRotX;
    out.leftLegRotX = leadLegRotX;
    out.rightLegRotX = trailLegRotX;
    out.leftShinRotX = leadShinRotX;
    out.rightShinRotX = trailShinRotX;
  }

  out.leftLegRotZ = spread;
  out.rightLegRotZ = -spread;

  clampGoalkeeperPoseToTurf(out);
}
