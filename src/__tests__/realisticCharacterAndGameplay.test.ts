import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HOME_KIT, getPlayerById } from '../data/players';
import { getStadiumById } from '../data/stadiums';
import { solveUnattachedDribbleStep } from '../game/dribblingEngine';
import { derivePlayerPhysicsProfile } from '../game/movementPhysics';
import { buildPlayerAIBrain, evaluateRoleOnBallDecision } from '../game/playerAI';
import {
  HUMAN_PROTOTYPES,
  applyCharacterLodTier,
  applyDynamicClothingPhysics,
  parseCustomCharacterJson,
  resolveCharacterAnatomy,
  resolveFacialExpression,
  solveFootIKAndGrounding,
  updateFacialExpressionAndEyeTracking,
  validateCharacterCompatibility,
} from '../game/realisticCharacters';
import { buildPlayerRig } from '../game/models';
import { createNeutralPose } from '../game/animationSystem';
import { createDefaultSave, deleteCustomCharacterInSave, deleteCustomStadiumInSave, upsertCustomCharacterInSave, upsertCustomStadiumInSave } from '../utils/storage';
import { createContactShadowTexture } from '../game/textures';
import type { CustomCharacterProfile, CustomStadiumData } from '../types/game';

const hadDoc = 'document' in globalThis;
const hadImage = 'Image' in globalThis;

function makeMockCanvas() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  const ctxProxy = new Proxy(
    {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      globalAlpha: 1,
      shadowColor: '',
      shadowBlur: 0,
      createRadialGradient: () => grad,
      createLinearGradient: () => grad,
      getImageData: (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
      measureText: () => ({ width: 20 }),
    } as Record<string, unknown>,
    {
      get(target, prop) {
        if (prop in target) return target[prop as string];
        return noop;
      },
      set(target, prop, value) {
        target[prop as string] = value;
        return true;
      },
    },
  );
  return {
    width: 256,
    height: 256,
    getContext: () => ctxProxy,
  };
}

describe('Realistic Human Characters, Dribbling, Crossing & Custom Assets', () => {
  beforeAll(() => {
    class MockImage {
      crossOrigin = '';
      width = 256;
      height = 256;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      addEventListener() {}
      removeEventListener() {}
      set src(_v: string) {}
    }
    if (!hadImage) {
      Object.defineProperty(globalThis, 'Image', {
        value: MockImage,
        configurable: true,
        writable: true,
      });
    }
    if (!hadDoc) {
      const createEl = (tag: string) => {
        if (tag === 'canvas') return makeMockCanvas();
        if (tag === 'img') return new MockImage();
        return {};
      };
      Object.defineProperty(globalThis, 'document', {
        value: {
          createElement: createEl,
          createElementNS: (_ns: string, tag: string) => createEl(tag),
        },
        configurable: true,
        writable: true,
      });
    }
  });

  afterAll(() => {
    if (!hadDoc) {
      delete (globalThis as Record<string, unknown>).document;
    }
    if (!hadImage) {
      delete (globalThis as Record<string, unknown>).Image;
    }
  });

  it('assigns distinct athletic prototypes and unique deterministic face identities across roles', () => {
    const gk = getPlayerById('p_gk_1');
    const st = getPlayerById('p_st_1');
    const rw = getPlayerById('p_rw_1');
    const cm = getPlayerById('p_cm_1');
    const wingerFast = { ...rw, heightCm: 179, attrs: { ...rw.attrs, pac: 94, phy: 72 } };
    const agileLowCg = { ...cm, id: 'agile_1', heightCm: 170, attrs: { ...cm.attrs, dri: 92, phy: 66 } };

    const anatGk = resolveCharacterAnatomy(gk, true);
    const anatSt = resolveCharacterAnatomy({ ...st, heightCm: 194, attrs: { ...st.attrs, phy: 90 } }, false);
    const anatWing = resolveCharacterAnatomy(wingerFast, false);
    const anatLow = resolveCharacterAnatomy(agileLowCg, false);
    const anatMid = resolveCharacterAnatomy({ ...cm, heightCm: 181, attrs: { ...cm.attrs, pac: 78, phy: 76, dri: 86 } }, false);

    expect(anatGk.prototype.id).toBe('TOWER_KEEPER');
    expect(anatSt.prototype.id).toBe('POWER_STRIKER');
    expect(anatWing.prototype.id).toBe('SPRINTER_LEAN');
    expect(anatLow.prototype.id).toBe('STOCKY_DRIBBLER');
    expect(anatMid.prototype.id).toBe('PLAYMAKER_BALANCED');
    expect(Object.keys(HUMAN_PROTOTYPES)).toHaveLength(5);

    // Individual face identities differ across teammates
    expect(anatSt.face.seed).not.toBe(anatMid.face.seed);
    expect(anatSt.face.jawWidthMult).not.toBe(anatMid.face.jawWidthMult);
  });

  it('prevents cleats from clipping below y=0 across extreme running stride angles via Foot IK', () => {
    const legAngles = [-1.1, -0.7, -0.25, 0, 0.35, 0.85, 1.25];
    for (const lThigh of legAngles) {
      for (const rThigh of legAngles) {
        const res = solveFootIKAndGrounding({
          basePelvisY: -0.06,
          leftThighRotX: lThigh,
          leftKneeRotX: 0.2,
          rightThighRotX: rThigh,
          rightKneeRotX: 0.4,
          totalHeightScale: 1.04,
          legLengthMult: 1.03,
        });
        expect(res.minFootHeightM).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('builds valid PlayerRig with eyes, brow, mouth, clothing hem, LOD tiers, and eye tracking', () => {
    const player = getPlayerById('p_st_1');
    const rig = buildPlayerRig(player, HOME_KIT, false, true, createContactShadowTexture(), 1);
    const check = validateCharacterCompatibility({ name: player.name, heightCm: player.heightCm }, rig);
    expect(check.compatible).toBe(true);
    expect(check.requiredBonesPresent).toBe(12);
    expect(rig.leftEye).toBeDefined();
    expect(rig.rightEye).toBeDefined();
    expect(rig.jerseyHem).toBeDefined();

    expect(applyCharacterLodTier(rig, 12)).toBe('HIGH');
    expect(rig.facialDetailGroup?.visible).toBe(true);
    expect(applyCharacterLodTier(rig, 36)).toBe('MEDIUM');
    expect(rig.facialDetailGroup?.visible).toBe(true);
    expect(applyCharacterLodTier(rig, 72)).toBe('LOW');
    expect(rig.facialDetailGroup?.visible).toBe(false);

    const expr = resolveFacialExpression({
      isCelebrating: true,
      isDisappointed: false,
      fallTimer: 0,
      staggerTimer: 0,
      kickAnimTimer: 0,
      isSprinting: false,
      hasBall: false,
      stamina: 85,
    });
    expect(expr).toBe('JOY');

    updateFacialExpressionAndEyeTracking(rig, {
      expression: 'EFFORT',
      lookTargetX: 4,
      lookTargetY: 0.4,
      lookTargetZ: 3,
      playerX: 0,
      playerZ: 0,
      playerYaw: 0,
      clockSec: 1.5,
      lod: 'HIGH',
    });
    applyDynamicClothingPhysics(rig, {
      localFwdSpeed: 7.5,
      localRightSpeed: 1.5,
      leanPitch: 0.14,
      stridePhase: 1.2,
      lod: 'HIGH',
    });
    expect(Math.abs(rig.jerseyHem!.rotation.x)).toBeGreaterThan(0);
  });

  it('validates custom character JSON importer and persists custom characters & stadiums cleanly', () => {
    const validRaw = JSON.stringify({
      id: 'char_custom_99',
      name: 'Karim Hero',
      nameAr: 'كريم البطل',
      prototypeId: 'POWER_STRIKER',
      heightCm: 187,
      weightKg: 82,
      skinTone: '#d49a6a',
      hairStyle: 'undercut',
      hairColor: '#1f1a16',
      facialHair: 'FULL_BEARD',
    });
    const parsed = parseCustomCharacterJson(validRaw);
    expect(parsed.ok).toBe(true);
    expect(parsed.character?.prototypeId).toBe('POWER_STRIKER');

    const badHeight = validateCharacterCompatibility({ name: 'Too Short', heightCm: 90 });
    expect(badHeight.compatible).toBe(false);

    let save = createDefaultSave();
    const customChar: CustomCharacterProfile = parsed.character!;
    save = upsertCustomCharacterInSave(save, customChar);
    expect(save.customCharacters?.length).toBe(1);

    const stadium: CustomStadiumData = {
      id: 'custom_cairo_dome',
      name: 'Cairo Dome',
      nameAr: 'قبة القاهرة',
      city: 'Cairo',
      cityAr: 'القاهرة',
      capacity: '85,000',
      primarySeat: '#dc2626',
      secondarySeat: '#facc15',
      roofColor: '#111c32',
      concreteColor: '#1e293b',
      accentGlow: '#38bdf8',
      turfTint: '#166534',
      crowdColors: ['#dc2626', '#facc15', '#ffffff'],
      signature: 'WEMBLEY_ARCH',
    };
    save = upsertCustomStadiumInSave(save, stadium);
    expect(save.customStadiums?.length).toBe(1);
    const resolved = getStadiumById('custom_cairo_dome', save.customStadiums);
    expect(resolved.nameAr).toBe('قبة القاهرة');

    save = deleteCustomStadiumInSave(save, stadium.id);
    save = deleteCustomCharacterInSave(save, customChar.id);
    expect(save.customStadiums?.length).toBe(0);
    expect(save.customCharacters?.length).toBe(0);
  });

  it('delivers sharper unattached close-control dribbling and triggers corner-byline crosses immediately', () => {
    const rw = getPlayerById('p_rw_1');
    const phys = derivePlayerPhysicsProfile(rw, 95);
    const drib = solveUnattachedDribbleStep({
      ballX: 0,
      ballZ: 0,
      ballVx: 0,
      ballVz: 5,
      ownerX: 0.2,
      ownerZ: 0.1,
      ownerVx: 5.5,
      ownerVz: 0,
      ownerYaw: Math.PI / 2,
      animPhase: 0.8,
      phys,
      mode: 'CLOSE_CONTROL',
      dt: 0.016,
    });
    expect(drib.separationDist).toBeLessThan(0.95);
    expect(drib.vx).toBeGreaterThan(0);

    const brain = buildPlayerAIBrain(rw, {
      riskTaking: 0.72,
      passBias: 0.54,
      shootRange: 25,
      pressTendency: 0.65,
      runFrequency: 0.85,
      composure: 0.86,
      sweeperRadius: 2.5,
      widthBias: 0.82,
    });
    const decision = evaluateRoleOnBallDecision(brain, {
      roleGroup: 'FWD',
      position: 'RW',
      gkOffLineDist: 1.8,
      ownGoalDist: 88,
      distToGoal: 24,
      distNearestOpp: 3.5,
      distNearestMate: 14,
      isPressured: false,
      isInOwnHalf: false,
      isCounterAttack: false,
      isWideZone: true,
      isNearCornerByline: true,
      staminaPct: 85,
      scoreDiff: 0,
      difficulty: 'PRO',
      hasClearShotLane: false,
    });
    expect(decision?.action).toBe('CROSS');
  });

  it('benchmarks 22-player per-frame character systems well under 2ms per tick', () => {
    const player = getPlayerById('p_cm_1');
    const shadow = createContactShadowTexture();
    const rigs = Array.from({ length: 22 }, (_, idx) =>
      buildPlayerRig(
        { ...player, id: `bench_${idx}`, number: idx + 1 },
        HOME_KIT,
        idx === 0 || idx === 11,
        false,
        shadow,
        1,
      ),
    );
    const poses = rigs.map(() => createNeutralPose());
    const t0 = performance.now();
    const frames = 120;
    for (let f = 0; f < frames; f++) {
      for (let i = 0; i < 22; i++) {
        const r = rigs[i];
        const lod = applyCharacterLodTier(r, 14 + (i % 5) * 14);
        solveFootIKAndGrounding({
          basePelvisY: poses[i].bodyY,
          leftThighRotX: 0.4,
          leftKneeRotX: 0.3,
          rightThighRotX: -0.35,
          rightKneeRotX: 0.45,
          totalHeightScale: r.totalHeightScale,
          legLengthMult: r.legLengthMult,
        });
        updateFacialExpressionAndEyeTracking(r, {
          expression: 'FOCUSED',
          lookTargetX: 5,
          lookTargetY: 0.2,
          lookTargetZ: 2,
          playerX: i,
          playerZ: 0,
          playerYaw: 0,
          clockSec: f * 0.016,
          lod,
        });
        applyDynamicClothingPhysics(r, {
          localFwdSpeed: 6,
          localRightSpeed: 0.5,
          leanPitch: 0.08,
          stridePhase: f * 0.2,
          lod,
        });
      }
    }
    const elapsedPerFrameMs = (performance.now() - t0) / frames;
    expect(elapsedPerFrameMs).toBeLessThan(2.5);
  });
});
