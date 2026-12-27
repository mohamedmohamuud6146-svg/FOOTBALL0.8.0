import * as THREE from 'three';
import type { CustomCharacterProfile, PitchSpec, PlayerProfile, TeamKit, WeatherMode } from '../types/game';
import type { StadiumSpec } from '../data/stadiums';
import { resolveCharacterAnatomy, type CharacterMorphResult } from './realisticCharacters';
import {
  createAdBoardTexture,
  createAlphaGoalNetTexture,
  createClothFabricBumpTexture,
  createCornerFlagTexture,
  createJerseyTexture,
  createNetTexture,
  createNameTagTexture,
  createPitchTextures,
  createPowerBarTexture,
  createRealisticFaceDecalTexture,
  createSkyTexture,
  createTunnelBannerTexture,
  loadAssetTexture,
  REAL_ASSET_PATHS,
} from './textures';

export interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  leftEye?: THREE.Mesh;
  rightEye?: THREE.Mesh;
  browRidge?: THREE.Mesh;
  mouthMesh?: THREE.Mesh;
  jerseyHem?: THREE.Mesh;
  facialDetailGroup?: THREE.Group;
  lodDetailGroup?: THREE.Group;
  totalHeightScale: number;
  legLengthMult: number;
  prototypeId: CharacterMorphResult['prototype']['id'];
  activeRing: THREE.Mesh;
  chevron: THREE.Mesh;
  shadow: THREE.Mesh;
  powerSprite: THREE.Sprite;
  powerCanvasCtx: CanvasRenderingContext2D;
  powerTexture: THREE.CanvasTexture;
  nameTag: THREE.Sprite;
}

export const PLAYER_VISUAL_BASE_SCALE = 1.33;
export const OFFICIAL_VISUAL_BASE_SCALE = 1.31;

/** Realistic athletic human football player rig (5 distinct anatomical body & individual face identities) */
export function buildPlayerRig(
  player: PlayerProfile,
  kit: TeamKit,
  isGK: boolean,
  isCaptain: boolean,
  shadowTex: THREE.CanvasTexture,
  maxAnisotropy: number,
  customCharacters?: ReadonlyArray<CustomCharacterProfile>,
): PlayerRig {
  const customOverride = customCharacters?.find((c) => c.id === player.id || c.name === player.name);
  const effectiveHeight = customOverride?.heightCm ?? player.heightCm;
  const effectiveSkinTone = customOverride?.skinTone ?? player.skinTone;
  const effectiveHairColor = customOverride?.hairColor ?? player.hairColor;
  const effectiveBootColor = customOverride?.bootColor ?? player.bootColor;

  const anatomy = resolveCharacterAnatomy(player, isGK, customCharacters);
  const proto = anatomy.prototype;
  const face = anatomy.face;

  const rawHeightScale = Math.max(0.91, Math.min(1.11, effectiveHeight / 181));
  const heightScale = isGK ? Math.max(1.01, Math.min(1.11, rawHeightScale * 1.02)) : rawHeightScale;
  const visualBase = PLAYER_VISUAL_BASE_SCALE;
  const totalHeightScale = visualBase * heightScale;
  const proportionalHorizontal = visualBase * (0.95 + (heightScale - 1) * 0.25);
  const buildW = Math.max(0.90, Math.min(1.15, anatomy.bodyWeightMult * proto.shoulderScale));
  const buildD = Math.max(0.90, Math.min(1.13, anatomy.bodyWeightMult * proto.chestDepthScale));

  const root = new THREE.Group();

  // Soft contact shadow decal grounded on turf
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56 * buildW, 1.56 * buildD),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  // Ground ring for active controlled player (crisp broadcast cyan)
  const activeRing = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.86, 32),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  activeRing.rotation.x = -Math.PI / 2;
  activeRing.position.y = 0.035;
  activeRing.visible = false;
  root.add(activeRing);

  // Sleek broadcast floating chevron above controlled player
  const chevron = new THREE.Mesh(
    new THREE.ConeGeometry(0.21, 0.38, 4),
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      emissive: 0x06b6d4,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      metalness: 0.25,
    }),
  );
  chevron.rotation.x = Math.PI;
  chevron.position.y = 2.28 * totalHeightScale + 0.12;
  chevron.visible = false;
  root.add(chevron);

  // Broadcast overhead player name tag sprite
  const nameTagTex = createNameTagTexture(player.shirtName, kit.accent || '#38bdf8');
  const nameTag = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: nameTagTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }),
  );
  nameTag.scale.set(2.75, 0.58, 1);
  nameTag.position.set(0, 2.66 * totalHeightScale + 0.12, 0);
  nameTag.visible = false;
  root.add(nameTag);

  // Power Bar Sprite mounted over player head when charging
  const pb = createPowerBarTexture();
  const powerSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: pb.texture, transparent: true, depthTest: false }),
  );
  powerSprite.scale.set(1.58, 0.30, 1);
  powerSprite.position.set(0, 2.94 * totalHeightScale + 0.12, 0);
  powerSprite.visible = false;
  root.add(powerSprite);

  // Shared materials calibrated for PBR realism with the user's attached 3D athlete textures
  const skinAtlasTex = loadAssetTexture(REAL_ASSET_PATHS.athleteHands, {
    anisotropy: maxAnisotropy,
  });
  const hairAtlasTex = loadAssetTexture(REAL_ASSET_PATHS.athleteHair, {
    anisotropy: maxAnisotropy,
  });
  const bootAtlasTex = loadAssetTexture(REAL_ASSET_PATHS.athleteBoot, {
    anisotropy: maxAnisotropy,
  });
  const eyeIrisTex = loadAssetTexture(REAL_ASSET_PATHS.athleteEye, {
    anisotropy: maxAnisotropy,
  });
  const clothBumpTex = createClothFabricBumpTexture();
  const faceDecalTex = createRealisticFaceDecalTexture(
    effectiveSkinTone,
    face.seed,
    face.facialHair,
    effectiveHairColor,
  );

  // MeshPhysicalMaterial simulates natural skin roughness + subtle athletic sweat sheen (zero plastic sheen)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: effectiveSkinTone,
    bumpMap: skinAtlasTex,
    bumpScale: 0.009,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.72,
    clearcoat: 0.08,
    clearcoatRoughness: 0.65,
  });
  const faceMat = new THREE.MeshPhysicalMaterial({
    color: effectiveSkinTone,
    roughness: 0.54,
    metalness: 0.0,
    sheen: 0.16,
    sheenRoughness: 0.70,
    clearcoat: 0.07,
    clearcoatRoughness: 0.68,
  });
  const faceDecalMat = new THREE.MeshPhysicalMaterial({
    map: faceDecalTex,
    roughness: 0.54,
    metalness: 0.0,
    sheen: 0.15,
    sheenRoughness: 0.72,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    map: eyeIrisTex,
    roughness: 0.14,
    metalness: 0.08,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: effectiveHairColor,
    map: hairAtlasTex,
    roughness: 0.85,
    metalness: 0.04,
  });
  const jerseyTex = createJerseyTexture(kit, player, isGK, maxAnisotropy);
  const jerseyMat = new THREE.MeshPhysicalMaterial({
    map: jerseyTex,
    bumpMap: clothBumpTex,
    bumpScale: 0.020,
    roughness: 0.76,
    metalness: 0.02,
    sheen: 0.25,
    sheenRoughness: 0.85,
  });
  const sleeveMat = new THREE.MeshPhysicalMaterial({
    color: isGK ? kit.gkPrimary : kit.primary,
    bumpMap: clothBumpTex,
    bumpScale: 0.015,
    roughness: 0.76,
    metalness: 0.02,
    sheen: 0.22,
    sheenRoughness: 0.85,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: isGK ? '#111827' : kit.shorts,
    bumpMap: loadAssetTexture(REAL_ASSET_PATHS.athleteShorts, { srgb: false, anisotropy: maxAnisotropy }),
    bumpScale: 0.014,
    roughness: 0.78,
    metalness: 0.02,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: isGK ? kit.gkPrimary : kit.socks,
    roughness: 0.82,
    metalness: 0.0,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: effectiveBootColor,
    map: bootAtlasTex,
    roughness: 0.28,
    metalness: 0.18,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.62,
    metalness: 0.2,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.72,
    metalness: 0.0,
  });

  const body = new THREE.Group();
  body.scale.set(proportionalHorizontal, totalHeightScale, proportionalHorizontal);
  root.add(body);

  // Seamless rounded Pelvis / Shorts hip contour raised for athletic 52% leg proportions
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.162, 0.08, 6, 14), shortsMat);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.position.y = 0.965;
  pelvis.scale.set(0.72 * buildD, 1.02 * buildW, 0.88 * buildD);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  body.add(pelvis);

  const waistBlend = new THREE.Mesh(new THREE.CylinderGeometry(0.162 * buildW, 0.174 * buildW, 0.115, 16), shortsMat);
  waistBlend.position.y = 1.02;
  waistBlend.scale.set(1.06, 1, 0.78 * buildD);
  waistBlend.castShadow = true;
  waistBlend.receiveShadow = true;
  body.add(waistBlend);

  // Torso group pivoted at waist (y=1.045)
  const torso = new THREE.Group();
  torso.position.y = 1.045;
  body.add(torso);

  // Seamless sculpted athletic PES-style V-taper torso (lean waist -> natural lat flare -> broad sloped shoulders & trapezius)
  const torsoProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.146, 0.02),
    new THREE.Vector2(0.160, 0.14),
    new THREE.Vector2(0.184, 0.25),
    new THREE.Vector2(0.222, 0.36),
    new THREE.Vector2(0.254, 0.455),
    new THREE.Vector2(0.244, 0.502),
    new THREE.Vector2(0.172, 0.542),
    new THREE.Vector2(0.112, 0.562),
    new THREE.Vector2(0.076, 0.578),
    new THREE.Vector2(0.0, 0.578),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 30);
  const torsoMesh = new THREE.Mesh(torsoGeo, jerseyMat);
  torsoMesh.scale.set(1.16 * buildW, 1.0, 0.78 * buildD);
  // Rotate so front of jersey texture faces +Z (local forward)
  torsoMesh.rotation.y = Math.PI / 2;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Tailored athletic shoulder seam yoke (clean crisp line replacing protruding chest spheres)
  const shoulderYoke = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168 * buildW, 0.236 * buildW, 0.072, 24),
    sleeveMat,
  );
  shoulderYoke.scale.set(1.14, 1.0, 0.76 * buildD);
  shoulderYoke.position.set(0, 0.495, -0.002);
  shoulderYoke.castShadow = true;
  torso.add(shoulderYoke);

  // Tailored jersey waist hem rim
  const hem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.162 * buildW, 0.168 * buildW, 0.024, 22),
    new THREE.MeshStandardMaterial({ color: isGK ? kit.gkSecondary : kit.secondary, roughness: 0.78 }),
  );
  hem.scale.set(1.12, 1, 0.78 * buildD);
  hem.position.set(0, 0.016, 0);
  torso.add(hem);

  // Sleek fitted crew/V-neck athletic collar rim (low profile like modern PES/eFootball kits)
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.082, 0.012, 8, 22),
    new THREE.MeshStandardMaterial({ color: isGK ? kit.gkSecondary : kit.secondary, roughness: 0.72 }),
  );
  collar.rotation.x = Math.PI / 2 + 0.12;
  collar.position.set(0, 0.556, 0.012);
  torso.add(collar);

  // Proportional sculpted athletic neck tapering seamlessly into trapezius
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.072, 0.132, 16), skinMat);
  neck.position.set(0, 0.592, 0.008);
  neck.castShadow = true;
  torso.add(neck);

  // Head group pivoted at neck base with proportional realistic cranium scale + per-player face morphology
  const head = new THREE.Group();
  head.position.set(0, 0.642, 0.01);
  const hScale = proto.headScale / (heightScale * 0.35 + 0.65);
  head.scale.set(proto.headScale * face.cheekboneWidthMult, hScale * 0.98, proto.headScale);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.116, 22, 18), faceMat);
  cranium.scale.set(0.89, 1.07, 0.96);
  cranium.position.y = 0.115;
  cranium.castShadow = true;
  head.add(cranium);

  // Upright contoured front face decal with individual shading & subtle stubble/beard
  const facePlate = new THREE.Mesh(
    new THREE.SphereGeometry(0.1175, 18, 14, -Math.PI * 0.34, Math.PI * 0.68, Math.PI * 0.24, Math.PI * 0.56),
    faceDecalMat,
  );
  facePlate.scale.set(0.89, 1.07, 0.965);
  facePlate.position.y = 0.115;
  facePlate.rotation.y = Math.PI / 2;
  head.add(facePlate);

  // LOD-managed close-up facial expression & eye-tracking group
  const facialDetailGroup = new THREE.Group();
  head.add(facialDetailGroup);

  const eyeGeo = new THREE.SphereGeometry(0.013, 10, 8);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(0.035 * face.eyeSpacingMult, 0.119, 0.097);
  leftEye.rotation.y = Math.PI / 2;
  facialDetailGroup.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(-0.035 * face.eyeSpacingMult, 0.119, 0.097);
  rightEye.rotation.y = Math.PI / 2;
  facialDetailGroup.add(rightEye);

  const mouthMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.034, 0.008, 0.012),
    new THREE.MeshStandardMaterial({ color: '#7c3f38', roughness: 0.78 }),
  );
  mouthMesh.position.set(0, 0.064, 0.098);
  facialDetailGroup.add(mouthMesh);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.021 * face.earScaleMult, 8, 8);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(0.101, 0.105, -0.008);
  leftEar.scale.set(0.46, 1.0, 0.76);
  facialDetailGroup.add(leftEar);
  const rightEar = leftEar.clone();
  rightEar.position.x = -0.101;
  facialDetailGroup.add(rightEar);

  // Anatomical sculpted jawline + nose bridge + brow ridge (unique per player seed)
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 10), face.facialHair === 'FULL_BEARD' ? hairMat : skinMat);
  jaw.position.set(0, 0.052 - (face.jawDropMult - 1) * 0.015, 0.022);
  jaw.scale.set(0.87 * face.jawWidthMult, 0.78 * face.jawDropMult, 0.92);
  head.add(jaw);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.015, 10, 8), skinMat);
  nose.scale.set(0.74 * face.noseWidthMult, 1.48 * face.noseLengthMult, 0.92);
  nose.position.set(0, 0.098, 0.106);
  head.add(nose);

  const browRidge = new THREE.Mesh(
    new THREE.BoxGeometry(0.094, 0.013 * face.browThicknessMult, 0.020),
    hairMat,
  );
  browRidge.position.set(0, 0.132, 0.094);
  browRidge.rotation.z = face.browAngleRad;
  facialDetailGroup.add(browRidge);

  // Varied realistic multi-strand/layered hair silhouettes
  const hStyle = face.hairStyleOverride;
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.121, 18, 12, 0, Math.PI * 2, 0, hStyle === 'buzz' ? Math.PI * 0.44 : Math.PI * 0.56),
    hairMat,
  );
  hairCap.scale.set(0.90, 1.04, 0.98);
  hairCap.position.set(0, 0.128, -0.012);
  hairCap.castShadow = true;
  head.add(hairCap);

  if (hStyle === 'curly') {
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.041, 8, 8), hairMat);
      const a = (i / 6) * Math.PI * 2;
      puff.position.set(Math.cos(a) * 0.056, 0.212, Math.sin(a) * 0.056 - 0.015);
      head.add(puff);
    }
  } else if (hStyle === 'swept' || hStyle === 'undercut') {
    const quiff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), hairMat);
    quiff.scale.set(hStyle === 'undercut' ? 0.88 : 1.02, 0.44, 1.20);
    quiff.position.set(0, 0.222, 0.024);
    quiff.rotation.x = -0.22;
    head.add(quiff);
  } else if (hStyle === 'fade') {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.083, 0.095, 0.042, 16), hairMat);
    top.position.set(0, 0.218, -0.005);
    head.add(top);
  } else if (hStyle === 'ponytail') {
    const knot = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.085, 6, 10), hairMat);
    knot.rotation.x = 0.65;
    knot.position.set(0, 0.145, -0.125);
    head.add(knot);
  }

  // Athletic sports headband on star/flair attackers for silhouette variety
  if (!isGK && (player.rarity === 'EPIC' || player.rarity === 'LEGEND') && player.number % 3 === 0) {
    const headband = new THREE.Mesh(
      new THREE.TorusGeometry(0.114, 0.010, 6, 20),
      new THREE.MeshStandardMaterial({ color: kit.accent || '#facc15', roughness: 0.7 }),
    );
    headband.rotation.x = Math.PI / 2 - 0.12;
    headband.position.set(0, 0.158, 0.002);
    head.add(headband);
  }

  // Arms Builder (Left = +X, Right = -X) scaled cleanly by body prototype wingspan
  const buildArm = (side: 1 | -1) => {
    const arm = new THREE.Group();
    arm.position.set(side * (isGK ? 0.274 : 0.264) * buildW, 0.468, 0);
    arm.scale.set(proto.armScale, proto.armLengthMult, proto.armScale);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.090, 14, 12), sleeveMat);
    shoulder.scale.set(1.06, 0.96, 1.0);
    shoulder.castShadow = true;
    arm.add(shoulder);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.059, isGK ? 0.26 : 0.19, 14),
      sleeveMat,
    );
    sleeve.position.y = isGK ? -0.13 : -0.095;
    sleeve.castShadow = true;
    arm.add(sleeve);

    const sleeveCuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.061, 0.059, 0.022, 14),
      new THREE.MeshStandardMaterial({ color: isGK ? kit.gkSecondary : kit.secondary, roughness: 0.72 }),
    );
    sleeveCuff.position.y = isGK ? -0.252 : -0.184;
    arm.add(sleeveCuff);

    if (!isGK) {
      const upperArmSkin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.057, 0.048, 0.135, 12),
        skinMat,
      );
      upperArmSkin.position.y = -0.224;
      upperArmSkin.castShadow = true;
      arm.add(upperArmSkin);
    }

    if (isCaptain && side === 1) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(0.063, 0.061, 0.045, 12),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 }),
      );
      band.position.y = -0.15;
      arm.add(band);
    }

    const forearm = new THREE.Group();
    forearm.position.y = -0.285;
    arm.add(forearm);

    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), isGK ? sleeveMat : skinMat);
    forearm.add(elbow);

    const lower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.043, 0.035, 0.26, 10),
      isGK ? sleeveMat : skinMat,
    );
    lower.position.y = -0.13;
    lower.castShadow = true;
    forearm.add(lower);

    const hand = new THREE.Mesh(
      isGK ? new THREE.BoxGeometry(0.108, 0.152, 0.072) : new THREE.SphereGeometry(0.041, 8, 8),
      isGK ? gloveMat : skinMat,
    );
    hand.position.y = -0.275;
    if (!isGK) hand.scale.set(0.85, 1.2, 0.65);
    forearm.add(hand);

    return { arm, forearm };
  };

  const leftA = buildArm(1);
  const rightA = buildArm(-1);
  torso.add(leftA.arm);
  torso.add(rightA.arm);

  // Legs Builder (anatomical thigh/calf taper + prototype leg scaling + LOD stud group + flush ground clearance)
  const lodDetailGroup = new THREE.Group();
  const buildLeg = (side: 1 | -1) => {
    const leg = new THREE.Group();
    leg.position.set(side * (0.104 * buildW), 0.945, 0);
    leg.scale.set(1, proto.legLengthMult, 1);

    const shortLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.104 * buildW, 0.095 * buildW, 0.245, 16),
      shortsMat,
    );
    shortLeg.scale.set(1.0, 1.0, 1.04 * buildD);
    shortLeg.position.y = -0.098;
    shortLeg.castShadow = true;
    leg.add(shortLeg);

    const thighProfile = [
      new THREE.Vector2(0.0, -0.455),
      new THREE.Vector2(0.068, -0.445),
      new THREE.Vector2(0.084, -0.335),
      new THREE.Vector2(0.100, -0.22),
      new THREE.Vector2(0.103, -0.145),
      new THREE.Vector2(0.0, -0.145),
    ];
    const thigh = new THREE.Mesh(new THREE.LatheGeometry(thighProfile, 16), skinMat);
    thigh.scale.set(0.98 * buildW * proto.thighScale, 1.0, 1.08 * buildD * proto.thighScale);
    thigh.position.set(0, 0, 0.008);
    thigh.castShadow = true;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.y = -0.455;
    leg.add(shin);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.064 * buildW, 12, 10), skinMat);
    knee.scale.set(1.0, 0.94, 1.04);
    shin.add(knee);

    const sockGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, -0.412),
        new THREE.Vector2(0.044, -0.402),
        new THREE.Vector2(0.052, -0.30),
        new THREE.Vector2(0.074, -0.155),
        new THREE.Vector2(0.068, -0.06),
        new THREE.Vector2(0.062, -0.01),
        new THREE.Vector2(0.0, -0.01),
      ],
      16,
    );
    const sock = new THREE.Mesh(sockGeo, sockMat);
    sock.scale.set(0.94 * buildW * proto.calfScale, 1.0, 1.08 * buildD * proto.calfScale);
    sock.position.z = -0.006;
    sock.castShadow = true;
    shin.add(sock);

    const sockTrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.069 * buildW, 0.067 * buildW, 0.044, 16),
      new THREE.MeshStandardMaterial({ color: isGK ? kit.gkSecondary : kit.secondary, roughness: 0.78 }),
    );
    sockTrim.position.y = -0.048;
    shin.add(sockTrim);

    // Subtle sculpted shin contour tucked smoothly inside sock (authentic PES/eFootball look)
    const shinGuard = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.028 * buildW, 0.12, 6, 10),
      sockMat,
    );
    shinGuard.scale.set(1.05, 1.0, 0.42);
    shinGuard.position.set(0, -0.215, 0.044 * buildD);
    shin.add(shinGuard);

    const sockTape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052 * buildW, 0.050 * buildW, 0.020, 14),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 }),
    );
    sockTape.position.y = -0.352;
    shin.add(sockTape);

    const bootUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.156, 8, 14), bootMat);
    bootUpper.rotation.x = Math.PI / 2;
    bootUpper.scale.set(1.0, 1.02, 0.72);
    bootUpper.position.set(0, -0.435, 0.080);
    bootUpper.castShadow = true;
    shin.add(bootUpper);

    const ankleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.046, 0.048, 14), bootMat);
    ankleCollar.position.set(0, -0.408, -0.006);
    shin.add(ankleCollar);

    const heel = new THREE.Mesh(new THREE.SphereGeometry(0.043, 12, 10), soleMat);
    heel.scale.set(0.94, 0.86, 0.94);
    heel.position.set(0, -0.436, -0.032);
    shin.add(heel);

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), bootMat);
    toeCap.scale.set(0.94, 0.56, 1.28);
    toeCap.position.set(0, -0.448, 0.180);
    shin.add(toeCap);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.090, 0.020, 0.276), soleMat);
    sole.position.set(0, -0.471, 0.078);
    shin.add(sole);

    const studGeo = new THREE.CylinderGeometry(0.008, 0.010, 0.013, 6);
    const legStudGroup = new THREE.Group();
    for (const [sx, sz] of [
      [-0.028, 0.16],
      [0.028, 0.16],
      [-0.028, 0.09],
      [0.028, 0.09],
      [-0.026, -0.01],
      [0.026, -0.01],
    ]) {
      const stud = new THREE.Mesh(studGeo, soleMat);
      stud.position.set(sx, -0.482, sz);
      legStudGroup.add(stud);
    }
    shin.add(legStudGroup);
    // Track subtle close-up studs under detail visibility group toggle hook if needed
    void legStudGroup;

    return { leg, shin };
  };

  const leftL = buildLeg(1);
  const rightL = buildLeg(-1);
  body.add(leftL.leg);
  body.add(rightL.leg);
  body.add(lodDetailGroup);

  return {
    root,
    body,
    torso,
    head,
    leftArm: leftA.arm,
    rightArm: rightA.arm,
    leftForearm: leftA.forearm,
    rightForearm: rightA.forearm,
    leftLeg: leftL.leg,
    rightLeg: rightL.leg,
    leftShin: leftL.shin,
    rightShin: rightL.shin,
    leftEye,
    rightEye,
    browRidge,
    mouthMesh,
    jerseyHem: hem,
    facialDetailGroup,
    lodDetailGroup,
    totalHeightScale,
    legLengthMult: proto.legLengthMult,
    prototypeId: proto.id,
    activeRing,
    chevron,
    shadow,
    powerSprite,
    powerCanvasCtx: pb.ctx,
    powerTexture: pb.texture,
    nameTag,
  };
}

export interface GoalAssembly {
  group: THREE.Group;
  netBack: THREE.Mesh;
  netBackBasePos: Float32Array;
  netTop: THREE.Mesh;
  netTopBasePos: Float32Array;
  netSideL: THREE.Mesh;
  netSideLBasePos: Float32Array;
  netSideR: THREE.Mesh;
  netSideRBasePos: Float32Array;
  rippleTimer: number;
  rippleDuration: number;
  rippleLocalX: number;
  rippleLocalY: number;
  rippleStrength: number;
  rippleDirty: boolean;
}

/** Realistic stadium goal frame with brushed aluminum posts & deformable woven net */
export function buildGoal(spec: PitchSpec, side: -1 | 1): GoalAssembly {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.16,
    metalness: 0.15,
  });
  const backSupportMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.35,
    metalness: 0.8,
  });

  const postR = 0.075;
  const hw = spec.goalWidth / 2;
  const h = spec.goalHeight;
  const d = spec.goalDepth;
  const out = side; // points outward away from pitch

  // Left & Right front posts
  const postGeo = new THREE.CylinderGeometry(postR, postR, h, 14);
  const postL = new THREE.Mesh(postGeo, postMat);
  postL.position.set(0, h / 2, -hw);
  postL.castShadow = true;
  group.add(postL);

  const postRMesh = new THREE.Mesh(postGeo, postMat);
  postRMesh.position.set(0, h / 2, hw);
  postRMesh.castShadow = true;
  group.add(postRMesh);

  // Crossbar
  const barGeo = new THREE.CylinderGeometry(postR, postR, spec.goalWidth + postR * 2, 14);
  const crossbar = new THREE.Mesh(barGeo, postMat);
  crossbar.rotation.x = Math.PI / 2;
  crossbar.position.set(0, h, 0);
  crossbar.castShadow = true;
  group.add(crossbar);

  // Rear frame stanchions & base bar
  const rearPostGeo = new THREE.CylinderGeometry(0.04, 0.04, h, 8);
  const rPostL = new THREE.Mesh(rearPostGeo, backSupportMat);
  rPostL.position.set(out * d, h / 2, -hw);
  group.add(rPostL);
  const rPostR = rPostL.clone();
  rPostR.position.z = hw;
  group.add(rPostR);

  const topDepthGeo = new THREE.CylinderGeometry(0.036, 0.036, d, 8);
  for (const z of [-hw, hw]) {
    const topStrut = new THREE.Mesh(topDepthGeo, backSupportMat);
    topStrut.rotation.z = Math.PI / 2;
    topStrut.position.set(out * (d / 2), h, z);
    group.add(topStrut);

    const botStrut = new THREE.Mesh(topDepthGeo, backSupportMat);
    botStrut.rotation.z = Math.PI / 2;
    botStrut.position.set(out * (d / 2), 0.04, z);
    group.add(botStrut);
  }

  const rearBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, spec.goalWidth, 8), backSupportMat);
  rearBar.rotation.x = Math.PI / 2;
  rearBar.position.set(out * d, 0.04, 0);
  group.add(rearBar);

  // Woven square-mesh net texture keyed from user's attached goalnet_67a865c3.png
  const netTex = createAlphaGoalNetTexture(createNetTexture());
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    opacity: 0.9,
    alphaTest: 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.85,
    metalness: 0.0,
  });

  // Subdivided back, top & side nets so the entire goal cage ripples and billows on impact!
  const backGeo = new THREE.PlaneGeometry(spec.goalWidth, h, 22, 12);
  const netBack = new THREE.Mesh(backGeo, netMat);
  netBack.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;
  netBack.position.set(out * d, h / 2, 0);
  group.add(netBack);

  const posAttr = backGeo.attributes.position as THREE.BufferAttribute;
  const netBackBasePos = new Float32Array(posAttr.array.length);
  netBackBasePos.set(posAttr.array);

  // Subdivided Top net
  const topGeo = new THREE.PlaneGeometry(d, spec.goalWidth, 8, 16);
  const netTop = new THREE.Mesh(topGeo, netMat);
  netTop.rotation.x = Math.PI / 2;
  netTop.position.set(out * (d / 2), h, 0);
  group.add(netTop);
  const topPosAttr = topGeo.attributes.position as THREE.BufferAttribute;
  const netTopBasePos = new Float32Array(topPosAttr.array.length);
  netTopBasePos.set(topPosAttr.array);

  // Subdivided Left & Right side nets
  const sideGeoL = new THREE.PlaneGeometry(d, h, 8, 8);
  const netSideL = new THREE.Mesh(sideGeoL, netMat);
  netSideL.position.set(out * (d / 2), h / 2, -hw);
  group.add(netSideL);
  const sideLAttr = sideGeoL.attributes.position as THREE.BufferAttribute;
  const netSideLBasePos = new Float32Array(sideLAttr.array.length);
  netSideLBasePos.set(sideLAttr.array);

  const sideGeoR = new THREE.PlaneGeometry(d, h, 8, 8);
  const netSideR = new THREE.Mesh(sideGeoR, netMat);
  netSideR.position.set(out * (d / 2), h / 2, hw);
  group.add(netSideR);
  const sideRAttr = sideGeoR.attributes.position as THREE.BufferAttribute;
  const netSideRBasePos = new Float32Array(sideRAttr.array.length);
  netSideRBasePos.set(sideRAttr.array);

  group.position.set(side * spec.halfL, 0, 0);
  return {
    group,
    netBack,
    netBackBasePos,
    netTop,
    netTopBasePos,
    netSideL,
    netSideLBasePos,
    netSideR,
    netSideRBasePos,
    rippleTimer: 0,
    rippleDuration: 1.05,
    rippleLocalX: 0,
    rippleLocalY: 0,
    rippleStrength: 0,
    rippleDirty: false,
  };
}

export interface StadiumBuildResult {
  group: THREE.Group;
  goalHome: GoalAssembly;
  goalAway: GoalAssembly;
  crowdMesh: THREE.InstancedMesh;
  crowdBaseMatrices: THREE.Matrix4[];
  crowdWaveAngles: Float32Array;
  crowdFlagsMesh: THREE.InstancedMesh;
  crowdFlagBaseMatrices: THREE.Matrix4[];
  crowdFlagPhases: Float32Array;
  crowdFlashesPoints: THREE.Points;
  crowdFlashesMat: THREE.PointsMaterial;
  adBoardTex: THREE.Texture;
  cornerFlags: THREE.Mesh[];
  grassTufts: THREE.InstancedMesh;
  skyDomeMat: THREE.MeshBasicMaterial;
  sunDiscMesh: THREE.Mesh;
  sunDiscMat: THREE.MeshBasicMaterial;
  starsPoints: THREE.Points;
  starsMat: THREE.PointsMaterial;
  outerGroundMat: THREE.MeshStandardMaterial;
  pitchMat: THREE.MeshStandardMaterial;
  floodLampMat: THREE.MeshStandardMaterial;
  floodBeamMats: THREE.MeshBasicMaterial[];
  floodBeamMeshes: THREE.Mesh[];
}

/** Realistic multi-tier football stadium with enlarged pitch, LED boards, roof trusses, floodlights, dugouts & instanced crowd */
export function buildStadium(
  spec: PitchSpec,
  weather: WeatherMode,
  maxAnisotropy: number,
  homeColor = '#1e3a8a',
  awayColor = '#b91c1c',
  stadiumSpec?: StadiumSpec,
): StadiumBuildResult {
  const group = new THREE.Group();

  // Dynamic Sky Dome tinted smoothly at runtime without texture rebuild pop
  const skyTex = createSkyTexture('DAY');
  const skyDomeMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    color: 0xffffff,
    side: THREE.BackSide,
    fog: false,
  });
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(340, 32, 20),
    skyDomeMat,
  );
  group.add(skyDome);

  // Subtle Night / Dusk Starfield Dome
  const starCount = 340;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.18 + Math.random() * 0.82); // upper hemisphere above stands
    const r = 310;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starsMat = new THREE.PointsMaterial({
    color: 0xf8fafc,
    size: 1.6,
    transparent: true,
    opacity: weather === 'NIGHT' ? 0.85 : 0,
    fog: false,
    depthWrite: false,
  });
  const starsPoints = new THREE.Points(starGeo, starsMat);
  starsPoints.visible = starsMat.opacity > 0.01;
  group.add(starsPoints);

  // Glowing Solar Orb / Golden Sunset Halo positioned dynamically along sun vector
  const sunDiscMat = new THREE.MeshBasicMaterial({
    color: weather === 'SUNSET' ? 0xffb36b : 0xfff8dc,
    transparent: true,
    opacity: weather === 'RAIN' ? 0 : 0.88,
    blending: THREE.AdditiveBlending,
    fog: false,
    depthWrite: false,
  });
  const sunDiscMesh = new THREE.Mesh(new THREE.SphereGeometry(11.5, 20, 16), sunDiscMat);
  sunDiscMesh.position.set(weather === 'SUNSET' ? -210 : 140, weather === 'SUNSET' ? 85 : 220, 155);
  sunDiscMesh.visible = sunDiscMat.opacity > 0.01;
  group.add(sunDiscMesh);

  // Extended surrounding stadium earth apron so nothing floats in void
  const outerGroundMat = new THREE.MeshStandardMaterial({
    color: weather === 'NIGHT' ? '#0d1518' : weather === 'SUNSET' ? '#1f2620' : '#243528',
    roughness: 0.96,
    metalness: 0.0,
  });
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), outerGroundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Main mowed striped championship pitch with crisp FIFA markings, cross-mow sheen, roughness & normal map
  const pitchTex = createPitchTextures(spec, maxAnisotropy, weather);
  const pitchW = spec.length + spec.runoffX * 2;
  const pitchD = spec.width + spec.runoffZ * 2;
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex.map,
    roughnessMap: pitchTex.roughnessMap,
    bumpMap: pitchTex.bumpMap,
    normalMap: pitchTex.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    bumpScale: 0.024,
    envMapIntensity: 0.28,
    color: weather === 'SNOW' ? 0xdbeafe : weather === 'NIGHT' ? 0x99cca0 : weather === 'RAIN' ? 0x82b090 : 0xf4fff6,
    roughness: weather === 'RAIN' ? 0.34 : weather === 'SNOW' ? 0.90 : weather === 'NIGHT' ? 0.76 : 0.86,
    metalness: weather === 'RAIN' ? 0.14 : 0.01,
  });
  const pitchMesh = new THREE.Mesh(new THREE.PlaneGeometry(pitchW, pitchD), pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);

  // Realistic low-mowed crossed grass blade tufts (dense turf nap blended with stadium turfTint, zero jagged spikes)
  const tuftCount = 7600;
  const bladeGeo = new THREE.BufferGeometry();
  const bw = 0.022;
  const bh = 0.028;
  // Two crossed, slightly bowed tapered triangles forming a natural 3D micro-tuft seated flush at y=0
  const bladePos = new Float32Array([
    -bw, 0, 0,   bw, 0, 0,   0.004, bh, 0.005,
    0, 0, -bw,   0, 0, bw,  -0.004, bh, 0.004,
  ]);
  const bladeNormals = new Float32Array([
    0, 0.85, 0.52,  0, 0.85, 0.52,  0, 0.95, 0.31,
    0.52, 0.85, 0,  0.52, 0.85, 0,  0.31, 0.95, 0,
  ]);
  bladeGeo.setAttribute('position', new THREE.BufferAttribute(bladePos, 3));
  bladeGeo.setAttribute('normal', new THREE.BufferAttribute(bladeNormals, 3));
  const tuftMat = new THREE.MeshStandardMaterial({
    color: weather === 'SNOW' ? 0xdbeafe : 0xffffff,
    roughness: weather === 'RAIN' ? 0.50 : 0.90,
    metalness: 0.0,
    envMapIntensity: 0.26,
    side: THREE.DoubleSide,
  });
  const grassTufts = new THREE.InstancedMesh(bladeGeo, tuftMat, tuftCount);
  grassTufts.frustumCulled = false;
  grassTufts.castShadow = false;
  grassTufts.receiveShadow = true;
  const tDummy = new THREE.Object3D();
  const tColor = new THREE.Color();
  const stadiumTint = new THREE.Color(stadiumSpec?.turfTint || '#1a6b38');
  const stripeCount = 18;
  for (let i = 0; i < tuftCount; i++) {
    let gx: number;
    let gz: number;
    const zone = i % 12;
    if (zone < 2) {
      // High-density goal mouths & 6-yard boxes for close-up broadcast realism
      const side = i % 2 === 0 ? -1 : 1;
      gx = side * (spec.halfL - Math.random() * spec.goalAreaLength * 1.45);
      gz = (Math.random() - 0.5) * spec.goalAreaWidth * 1.15;
    } else if (zone < 5) {
      // Dense around left & right penalty boxes
      const side = i % 2 === 0 ? -1 : 1;
      gx = side * (spec.halfL - Math.random() * spec.penAreaLength * 1.18);
      gz = (Math.random() - 0.5) * spec.penAreaWidth * 1.08;
    } else if (zone < 7) {
      // Center circle & midfield detail
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * spec.centerRadius * 1.9;
      gx = Math.cos(ang) * rad;
      gz = Math.sin(ang) * rad;
    } else {
      // Across full playing turf
      gx = (Math.random() - 0.5) * spec.length * 0.985;
      gz = (Math.random() - 0.5) * spec.width * 0.985;
    }
    const stripeIdx = Math.floor(((gx + spec.halfL) / spec.length) * stripeCount);
    const isLight = stripeIdx % 2 === 1;
    if (weather === 'SNOW') {
      tColor.setHex(isLight ? 0x608c7c : 0x497364);
    } else if (weather === 'RAIN') {
      tColor.setHex(isLight ? 0x1d6638 : 0x144c29);
      tColor.lerp(stadiumTint, 0.25);
    } else if (weather === 'NIGHT') {
      tColor.setHex(isLight ? 0x227c42 : 0x16592e);
      tColor.lerp(stadiumTint, 0.28);
    } else {
      tColor.setHex(isLight ? 0x238a46 : 0x176932);
      tColor.lerp(stadiumTint, 0.30);
    }
    tColor.offsetHSL((Math.random() - 0.5) * 0.018, 0, (Math.random() - 0.5) * 0.045);
    tDummy.position.set(gx, 0.0, gz);
    tDummy.rotation.set((Math.random() - 0.5) * 0.28, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.28);
    const hScale = 0.78 + Math.random() * 0.44;
    tDummy.scale.set(0.85 + Math.random() * 0.52, hScale, 0.85 + Math.random() * 0.52);
    tDummy.updateMatrix();
    grassTufts.setMatrixAt(i, tDummy.matrix);
    grassTufts.setColorAt(i, tColor);
  }
  grassTufts.instanceMatrix.needsUpdate = true;
  if (grassTufts.instanceColor) grassTufts.instanceColor.needsUpdate = true;
  grassTufts.computeBoundingSphere();
  group.add(grassTufts);

  // Realistic goals on left (-X) and right (+X)
  const goalHome = buildGoal(spec, -1);
  const goalAway = buildGoal(spec, 1);
  group.add(goalHome.group, goalAway.group);

  // Sleek checkered matchday corner flags
  const cornerFlags: THREE.Mesh[] = [];
  const flagPoleMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 });
  const cornerFlagTex = createCornerFlagTexture();
  const flagClothMat = new THREE.MeshStandardMaterial({ map: cornerFlagTex, roughness: 0.72, side: THREE.DoubleSide });
  for (const [cx, cz] of [
    [-spec.halfL, -spec.halfW],
    [spec.halfL, -spec.halfW],
    [-spec.halfL, spec.halfW],
    [spec.halfL, spec.halfW],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), flagPoleMat);
    pole.position.set(cx, 0.75, cz);
    group.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.3), flagClothMat);
    cloth.position.set(cx + (cx > 0 ? -0.23 : 0.23), 1.35, cz);
    group.add(cloth);
    cornerFlags.push(cloth);
  }

  // LED Perimeter advertising boards mapped with attached realistic sponsor strip (Ads_48ae875d.png)
  const fallbackAdTex = createAdBoardTexture();
  const adBoardTex = loadAssetTexture(REAL_ASSET_PATHS.ads, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    repeatX: 2.5,
    repeatY: 1,
    anisotropy: maxAnisotropy,
  });
  const adMat = new THREE.MeshStandardMaterial({
    map: adBoardTex ?? fallbackAdTex,
    emissive: new THREE.Color('#334455'),
    emissiveMap: adBoardTex ?? fallbackAdTex,
    emissiveIntensity: weather === 'NIGHT' ? 0.68 : 0.24,
    roughness: 0.34,
    metalness: 0.18,
  });
  const adDistX = spec.halfL + spec.runoffX - 0.5;
  const adDistZ = spec.halfW + spec.runoffZ - 0.5;
  const adH = 1.08;

  const sideAdGeo = new THREE.BoxGeometry(adDistX * 2, adH, 0.25);
  const northAd = new THREE.Mesh(sideAdGeo, adMat);
  northAd.position.set(0, adH / 2, -adDistZ);
  group.add(northAd);

  const southAd = new THREE.Mesh(sideAdGeo, adMat);
  southAd.position.set(0, adH / 2, adDistZ);
  group.add(southAd);

  const endAdGeo = new THREE.BoxGeometry(0.25, adH, adDistZ * 2);
  const westAd = new THREE.Mesh(endAdGeo, adMat);
  westAd.position.set(-adDistX, adH / 2, 0);
  group.add(westAd);

  const eastAd = new THREE.Mesh(endAdGeo, adMat);
  eastAd.position.set(adDistX, adH / 2, 0);
  group.add(eastAd);

  // Rich Team Technical Dugouts (دكة البدلاء) on far touchline (-Z) with seated subs & standing coach!
  const dugoutGlass = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.36,
  });
  const dugoutFrame = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.72 });
  const coachSuitMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });
  const skinBenchMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.7 });
  const benchConfigs = [
    { x: -10.5, color: homeColor, coachX: 4.5 },
    { x: 10.5, color: awayColor, coachX: -4.5 },
  ];

  for (const cfg of benchConfigs) {
    const dugout = new THREE.Group();
    const teamMat = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.55 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: new THREE.Color(cfg.color),
      emissiveIntensity: weather === 'NIGHT' ? 0.55 : 0.18,
      roughness: 0.35,
    });

    // Concrete platform apron
    const pad = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.12, 2.8), dugoutFrame);
    pad.position.set(0, 0.06, -0.1);
    dugout.add(pad);

    // Back & side panels decorated with attached dugout banners (kulube1 / kulube2)
    const dugoutBannerUrl = cfg.coachX > 0 ? REAL_ASSET_PATHS.dugoutHome : REAL_ASSET_PATHS.dugoutAway;
    const dugoutBannerMat = new THREE.MeshStandardMaterial({
      map: loadAssetTexture(dugoutBannerUrl, { anisotropy: maxAnisotropy }),
      roughness: 0.48,
      metalness: 0.12,
    });
    const back = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.15, 0.14), dugoutBannerMat);
    back.position.set(0, 1.15, -1.05);
    dugout.add(back);
    for (const sx of [-4.05, 4.05]) {
      const side = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.15, 1.9), dugoutGlass);
      side.position.set(sx, 1.15, -0.12);
      dugout.add(side);
    }

    // Curved canopy roof with glowing team-color LED fascia strip
    const roof = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.14, 2.25), dugoutFrame);
    roof.position.set(0, 2.24, -0.05);
    roof.rotation.x = 0.08;
    dugout.add(roof);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(8.42, 0.22, 0.12), trimMat);
    fascia.position.set(0, 2.16, 1.05);
    dugout.add(fascia);

    // Cushioned stadium bucket seats & 4 seated substitute players wearing team kit!
    for (let s = 0; s < 5; s++) {
      const sx = -3.0 + s * 1.5;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.62), teamMat);
      seat.position.set(sx, 0.48, -0.45);
      dugout.add(seat);
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.68, 0.14), teamMat);
      seatBack.position.set(sx, 0.84, -0.78);
      dugout.add(seatBack);

      if (s < 4) {
        const subTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.56, 10), teamMat);
        subTorso.position.set(sx, 0.82, -0.46);
        dugout.add(subTorso);
        const subHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), skinBenchMat);
        subHead.position.set(sx, 1.24, -0.46);
        dugout.add(subHead);
        const subLegs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.36), dugoutFrame);
        subLegs.position.set(sx, 0.34, -0.2);
        dugout.add(subLegs);
      }
    }

    // Standing Coach beside technical area in dark suit!
    const coach = new THREE.Group();
    const cLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.84, 10), coachSuitMat);
    cLegs.position.y = 0.42;
    coach.add(cLegs);
    const cTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.62, 10), coachSuitMat);
    cTorso.position.y = 1.12;
    coach.add(cTorso);
    const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), skinBenchMat);
    cHead.position.y = 1.58;
    coach.add(cHead);
    coach.position.set(cfg.coachX, 0, 1.15);
    dugout.add(coach);

    // Subtle white technical area box outline in front of dugout
    const techMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 });
    const techLine = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 0.08), techMat);
    techLine.rotation.x = -Math.PI / 2;
    techLine.position.set(0, 0.025, 1.55);
    dugout.add(techLine);

    dugout.position.set(cfg.x, 0, -(spec.halfW + 3.2));
    group.add(dugout);
  }

  // Players Tunnel Entrance Arch between the dugouts (upright sleek architectural fascia)
  const tunnelArch = new THREE.Group();
  const tunnelBannerTex = createTunnelBannerTexture(stadiumSpec?.accentGlow ?? '#38bdf8');
  const tunnelWallMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    roughness: 0.72,
    metalness: 0.25,
  });
  const entranceBannerMat = new THREE.MeshStandardMaterial({
    map: tunnelBannerTex,
    emissive: new THREE.Color('#0f172a'),
    emissiveMap: tunnelBannerTex,
    emissiveIntensity: weather === 'NIGHT' ? 0.65 : 0.28,
    roughness: 0.35,
  });
  const tBack = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.9), tunnelWallMat);
  tBack.position.set(0, 1.45, -1.35);
  tunnelArch.add(tBack);
  const tTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.95, 1.6), dugoutFrame);
  tTop.position.set(0, 3.05, -0.5);
  tunnelArch.add(tTop);
  const tBannerFace = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.82), entranceBannerMat);
  tBannerFace.position.set(0, 3.05, 0.32);
  tunnelArch.add(tBannerFace);
  for (const sx of [-2.55, 2.55]) {
    const tSide = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.8, 1.6), dugoutFrame);
    tSide.position.set(sx, 1.4, -0.5);
    tunnelArch.add(tSide);
  }
  tunnelArch.position.set(0, 0, -(spec.halfW + 4.3));
  group.add(tunnelArch);

  // Fourth Official desk right in front of the tunnel arch
  const fourthDesk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.65), dugoutFrame);
  fourthDesk.position.set(0, 0.45, -(spec.halfW + 2.8));
  group.add(fourthDesk);

  // Stadium Multi-Tier Stands mapped with attached maroon stadium seats texture (Koltuklarwc11_8ca7780a.png)
  const seatsTex = loadAssetTexture(REAL_ASSET_PATHS.seats, {
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    repeatX: 6,
    repeatY: 1,
    anisotropy: maxAnisotropy,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: stadiumSpec?.concreteColor ?? (weather === 'NIGHT' ? '#162033' : '#1e2c44'),
    roughness: 0.84,
    metalness: 0.14,
  });
  const seatTierMat = new THREE.MeshStandardMaterial({
    map: seatsTex,
    color: new THREE.Color('#274066'),
    roughness: 0.72,
    metalness: 0.10,
  });
  const seatAccentMat = new THREE.MeshStandardMaterial({
    map: seatsTex,
    color: new THREE.Color('#34527d'),
    roughness: 0.72,
    metalness: 0.12,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: stadiumSpec?.roofColor ?? (weather === 'NIGHT' ? '#111b2e' : '#cbd5e1'),
    roughness: 0.38,
    metalness: 0.56,
  });
  const accentGlowMat = new THREE.MeshStandardMaterial({
    color: stadiumSpec?.accentGlow ?? '#fde68a',
    emissive: new THREE.Color(stadiumSpec?.accentGlow ?? '#f59e0b'),
    emissiveIntensity: weather === 'NIGHT' ? 0.95 : 0.32,
    roughness: 0.25,
    metalness: 0.3,
  });
  const skyboxGlow = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    emissive: 0xf59e0b,
    emissiveIntensity: weather === 'NIGHT' ? 0.55 : 0.15,
    roughness: 0.25,
  });

  const standOffsetX = adDistX + 2.6;
  const standOffsetZ = adDistZ + 2.6;
  const tiers = 10;
  const stepH = 1.46;
  const stepD = 2.02;

  const crowdTransforms: THREE.Matrix4[] = [];
  const crowdColors: THREE.Color[] = [];
  const crowdWaveAnglesList: number[] = [];
  const crowdFlagTransforms: THREE.Matrix4[] = [];
  const crowdFlagColors: THREE.Color[] = [];
  const crowdFlagPhasesList: number[] = [];
  const crowdFlashPositions: number[] = [];

  const homeColObj = new THREE.Color(homeColor);
  const awayColObj = new THREE.Color(awayColor);
  const neutralPalette = stadiumSpec?.crowdColors ?? [
    '#0f2d5e',
    '#e8c56b',
    '#a81c2b',
    '#f8fafc',
    '#334155',
    '#0ea5e9',
    '#10b981',
    '#94a3b8',
  ];
  const _dummy = new THREE.Object3D();
  const _tmpPos = new THREE.Vector3();

  const buildStandSide = (
    length: number,
    posX: number,
    posZ: number,
    rotY: number,
    includeRoofAndBoxes: boolean,
    standRole: 'NORTH' | 'HOME_END' | 'AWAY_END',
  ) => {
    const stand = new THREE.Group();
    stand.position.set(posX, 0, posZ);
    stand.rotation.y = rotY;

    // Lower retaining wall
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(length, 1.4, 0.7), concreteMat);
    frontWall.position.set(0, 0.7, 0);
    stand.add(frontWall);

    // Stepped seating tiers with dense supporter sections (Home Ultras / Away End / Mixed Main Stand)
    for (let t = 0; t < tiers; t++) {
      const y = 1.5 + t * stepH;
      const z = -1.2 - t * stepD;
      const riser = new THREE.Mesh(
        new THREE.BoxGeometry(length, stepH, stepD),
        t % 3 === 0 ? seatAccentMat : t % 2 === 0 ? seatTierMat : concreteMat,
      );
      riser.position.set(0, y, z);
      riser.receiveShadow = true;
      stand.add(riser);

      // Denser stadium seating with crisp spacing and supporter color blocks
      const seatStride = t < 5 ? 1.32 : 1.48;
      const seatsPerRow = Math.floor(length / seatStride);
      for (let s = 0; s < seatsPerRow; s++) {
        // Leave realistic narrow concrete stair aisles every ~18 seats
        if (s % 18 === 0 && s > 0) continue;
        if (Math.random() > 0.96) continue;
        const sx = -length / 2 + 1.0 + s * seatStride + (Math.random() - 0.5) * 0.36;
        const sy = y + stepH / 2 + 0.56 + Math.random() * 0.14;
        const sz = z + (Math.random() - 0.5) * 0.32;
        const yawJitter = (Math.random() - 0.5) * 0.34;
        const worldMat = new THREE.Matrix4().makeRotationY(rotY);
        worldMat.setPosition(posX, 0, posZ);
        const localMat = new THREE.Matrix4().compose(
          _tmpPos.set(sx, sy - 0.12, sz),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yawJitter, 0)),
          new THREE.Vector3(0.86 + Math.random() * 0.22, 0.84 + Math.random() * 0.30, 0.82 + Math.random() * 0.20),
        );
        const finalMat = worldMat.clone().multiply(localMat);
        crowdTransforms.push(finalMat);

        // Compute world azimuth angle around stadium center for smooth Mexican waves!
        _tmpPos.setFromMatrixPosition(finalMat);
        crowdWaveAnglesList.push(Math.atan2(_tmpPos.z, _tmpPos.x) + t * 0.08);

        // Assign vibrant team-coordinated supporter colors (Ultras blocks!)
        const r = Math.random();
        const specColor = new THREE.Color();
        if (standRole === 'HOME_END') {
          if (r < 0.68) specColor.copy(homeColObj);
          else if (r < 0.85) specColor.set('#f8fafc');
          else specColor.set(neutralPalette[Math.floor(Math.random() * neutralPalette.length)]);
        } else if (standRole === 'AWAY_END') {
          if (r < 0.58) specColor.copy(awayColObj);
          else if (r < 0.76) specColor.set('#f1f5f9');
          else specColor.set(neutralPalette[Math.floor(Math.random() * neutralPalette.length)]);
        } else {
          // North stand: left side leans Home Ultras, right side leans Away, center rich matchday mix
          const normX = sx / Math.max(1, length * 0.5);
          if (normX < -0.25 && r < 0.58) specColor.copy(homeColObj);
          else if (normX > 0.45 && r < 0.45) specColor.copy(awayColObj);
          else if (r < 0.24) specColor.copy(homeColObj);
          else if (r < 0.36) specColor.copy(awayColObj);
          else specColor.set(neutralPalette[Math.floor(Math.random() * neutralPalette.length)]);
        }
        specColor.offsetHSL((Math.random() - 0.5) * 0.025, 0.04, (Math.random() - 0.5) * 0.14);
        specColor.multiplyScalar(0.92);
        crowdColors.push(specColor);

        // Spawn waving supporter flags & giant raised scarves in key ultras zones (1 instanced draw call!)
        const isUltrasRow = t >= 1 && t <= 7;
        const flagChance =
          standRole === 'HOME_END' ? 0.045 : standRole === 'AWAY_END' ? 0.036 : 0.018;
        if (isUltrasRow && crowdFlagTransforms.length < 180 && Math.random() < flagChance) {
          const fLocal = new THREE.Matrix4().compose(
            new THREE.Vector3(sx, sy + 1.05, sz + 0.15),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.18, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.28)),
            new THREE.Vector3(0.85 + Math.random() * 0.75, 0.85 + Math.random() * 0.70, 1),
          );
          const fWorld = new THREE.Matrix4().makeRotationY(rotY);
          fWorld.setPosition(posX, 0, posZ);
          crowdFlagTransforms.push(fWorld.multiply(fLocal));
          const fColor = new THREE.Color(
            standRole === 'AWAY_END'
              ? Math.random() < 0.78 ? awayColor : '#f8fafc'
              : standRole === 'HOME_END'
              ? Math.random() < 0.78 ? homeColor : '#facc15'
              : Math.random() < 0.55 ? homeColor : Math.random() < 0.5 ? awayColor : '#f8fafc',
          );
          crowdFlagColors.push(fColor);
          crowdFlagPhasesList.push(Math.random() * Math.PI * 2);
        }

        // Sample twinkling camera flash positions across upper/mid tiers
        if (t >= 2 && crowdFlashPositions.length < 3 * 160 && Math.random() < 0.025) {
          crowdFlashPositions.push(_tmpPos.x, _tmpPos.y + 0.65, _tmpPos.z);
        }
      }
    }

    if (includeRoofAndBoxes) {
      const topY = 1.5 + tiers * stepH;
      const topZ = -1.2 - tiers * stepD;

      // Glowing mid-tier LED sponsor ribbon fascia across stands
      const ledRibbon = new THREE.Mesh(
        new THREE.BoxGeometry(length, 0.72, 0.24),
        new THREE.MeshStandardMaterial({
          map: adBoardTex,
          emissive: new THREE.Color('#224466'),
          emissiveMap: adBoardTex,
          emissiveIntensity: weather === 'NIGHT' ? 0.72 : 0.28,
          roughness: 0.35,
        }),
      );
      ledRibbon.position.set(0, 1.5 + 3.5 * stepH, -1.2 - 3.0 * stepD + 0.8);
      stand.add(ledRibbon);

      // VIP Skybox fascia ribbon
      const fascia = new THREE.Mesh(new THREE.BoxGeometry(length, 2.2, 2.2), concreteMat);
      fascia.position.set(0, topY + 1.3, topZ - 1.1);
      stand.add(fascia);

      const glassStrip = new THREE.Mesh(new THREE.BoxGeometry(length - 2, 1.35, 0.2), skyboxGlow);
      glassStrip.position.set(0, topY + 1.3, topZ + 0.05);
      stand.add(glassStrip);

      // Cantilever roof overhang
      const roof = new THREE.Mesh(new THREE.BoxGeometry(length + 4, 0.75, stepD * tiers + 6), roofMat);
      roof.position.set(0, topY + 5.8, topZ + (stepD * tiers) * 0.34);
      roof.rotation.x = 0.08;
      stand.add(roof);

      // Roof support ribs
      const ribCount = Math.max(4, Math.floor(length / 18));
      for (let i = 0; i <= ribCount; i++) {
        const rx = -length / 2 + (i / ribCount) * length;
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, topY + 6.2, 8), concreteMat);
        pillar.position.set(rx, (topY + 6.2) / 2, topZ - 1.5);
        stand.add(pillar);
      }
    }

    group.add(stand);
  };

  // Far main stand (north, -Z) — full roof & skyboxes visible in broadcast camera!
  buildStandSide(standOffsetX * 2 + 14, 0, -standOffsetZ, 0, true, 'NORTH');
  // Goal-end stands (west -X = Home Ultras, east +X = Away End)
  buildStandSide(standOffsetZ * 2 + 6, -standOffsetX, 0, Math.PI / 2, true, 'HOME_END');
  buildStandSide(standOffsetZ * 2 + 6, standOffsetX, 0, -Math.PI / 2, true, 'AWAY_END');
  // Low south apron (keeps elevated broadcast camera completely unobstructed!)
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(standOffsetX * 2 + 12, 1.6, 1.2), concreteMat);
  southWall.position.set(0, 0.8, standOffsetZ + 0.6);
  group.add(southWall);
  void _dummy;

  // Giant Broadcast Jumbotron Scoreboards mapped with attached Score_bf86acf8.png!
  const jumboTex = loadAssetTexture(REAL_ASSET_PATHS.scoreboard, { anisotropy: maxAnisotropy });
  const jumboFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.8 });
  const jumboScreenMat = new THREE.MeshStandardMaterial({
    map: jumboTex,
    emissive: new THREE.Color('#1f2937'),
    emissiveMap: jumboTex,
    emissiveIntensity: weather === 'NIGHT' ? 0.82 : 0.36,
    roughness: 0.22,
  });
  for (const sx of [-1, 1]) {
    const jBoard = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.2, 16.5), jumboFrameMat);
    jBoard.add(frame);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 5.1), jumboScreenMat);
    screen.position.x = sx > 0 ? -0.6 : 0.6;
    screen.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    jBoard.add(screen);
    jBoard.position.set(sx * (standOffsetX + stepD * tiers * 0.72), 18.8, 0);
    group.add(jBoard);
  }

  // Iconic Signature Real-World Stadium Architecture Landmarks!
  const sig = stadiumSpec?.signature ?? 'LOUVERED_ROOF';
  const topRoofY = 1.5 + tiers * stepH + 6.2;
  if (sig === 'WEMBLEY_ARCH') {
    // Monumental sweeping parabolic glowing Wembley Arch soaring over the main stand!
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-(standOffsetX + 12), 2, -(standOffsetZ + 12)),
      new THREE.Vector3(-standOffsetX * 0.55, topRoofY + 21, -(standOffsetZ + 16)),
      new THREE.Vector3(0, topRoofY + 27, -(standOffsetZ + 17.5)),
      new THREE.Vector3(standOffsetX * 0.55, topRoofY + 21, -(standOffsetZ + 16)),
      new THREE.Vector3(standOffsetX + 12, 2, -(standOffsetZ + 12)),
    ]);
    const archMesh = new THREE.Mesh(
      new THREE.TubeGeometry(archCurve, 44, 1.35, 10, false),
      accentGlowMat,
    );
    group.add(archMesh);
  } else if (sig === 'SPIRAL_TOWERS') {
    // Iconic San Siro 4 cylindrical spiral corner towers!
    const towerMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.75, metalness: 0.18 });
    const coilMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.55, metalness: 0.35 });
    for (const [cx, cz] of [
      [-standOffsetX - 11, -standOffsetZ - 11],
      [standOffsetX + 11, -standOffsetZ - 11],
      [-standOffsetX - 11, standOffsetZ + 2],
      [standOffsetX + 11, standOffsetZ + 2],
    ]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, topRoofY + 8, 16), towerMat);
      tower.position.set(cx, (topRoofY + 8) / 2, cz);
      group.add(tower);
      for (let r = 0; r < 3; r++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.28, 8, 20), coilMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(cx, 8 + r * 6.5, cz);
        group.add(ring);
      }
    }
  } else if (sig === 'GLOW_SHELL') {
    // Iconic Allianz Arena glowing diamond-illuminated fascia halo wrapping the upper bowl!
    const haloNorth = new THREE.Mesh(
      new THREE.BoxGeometry(standOffsetX * 2 + 18, 2.4, 1.2),
      accentGlowMat,
    );
    haloNorth.position.set(0, topRoofY - 0.6, -(standOffsetZ + 2.5));
    group.add(haloNorth);
    for (const sx of [-1, 1]) {
      const haloEnd = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 2.4, standOffsetZ * 2 + 12),
        accentGlowMat,
      );
      haloEnd.position.set(sx * (standOffsetX + 2.5), topRoofY - 0.6, 0);
      group.add(haloEnd);
    }
  } else if (sig === 'RED_TRUSSES') {
    // Old Trafford iconic bold crimson roof trusses along the far main stand
    const trussMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4, metalness: 0.5 });
    for (let i = -3; i <= 3; i++) {
      const truss = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.8, stepD * tiers + 10), trussMat);
      truss.position.set(i * (standOffsetX * 0.28), topRoofY + 1.0, -(standOffsetZ + stepD * tiers * 0.4));
      group.add(truss);
    }
  } else if (sig === 'LOUVERED_ROOF') {
    // Bernabéu iconic metallic silver panoramic fascia ring!
    const silverTrim = new THREE.Mesh(
      new THREE.BoxGeometry(standOffsetX * 2 + 16, 1.35, 0.9),
      accentGlowMat,
    );
    silverTrim.position.set(0, topRoofY - 0.4, -(standOffsetZ + 1.0));
    group.add(silverTrim);
  } else if (sig === 'BOWL_RIM') {
    // Camp Nou sweeping Catalan gold crown rim strip
    const goldRim = new THREE.Mesh(
      new THREE.BoxGeometry(standOffsetX * 2 + 16, 1.2, 0.8),
      accentGlowMat,
    );
    goldRim.position.set(0, topRoofY - 1.2, -(standOffsetZ + stepD * tiers * 0.55));
    group.add(goldRim);
  } else if (sig === 'CLASSIC_TRUSS') {
    // Classic European Heritage stadium: exposed deep-green steel cross-girders and gabled roof ends
    const trussMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.5, metalness: 0.6 });
    for (let i = -4; i <= 4; i++) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.2, stepD * tiers + 8), trussMat);
      beam.position.set(i * (standOffsetX * 0.24), topRoofY + 1.2, -(standOffsetZ + stepD * tiers * 0.38));
      group.add(beam);
    }
    const brickTrim = new THREE.Mesh(
      new THREE.BoxGeometry(standOffsetX * 2 + 18, 1.8, 1.2),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.85 }),
    );
    brickTrim.position.set(0, topRoofY + 0.4, -(standOffsetZ + 1.5));
    group.add(brickTrim);
  } else if (sig === 'MODERN_AERO') {
    // Sleek aerodynamic curving silver roof canopy ribbon with cyan neon strip
    const aeroMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.22, metalness: 0.75 });
    const aeroCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-(standOffsetX + 12), topRoofY + 0.2, -(standOffsetZ + 4)),
      new THREE.Vector3(-standOffsetX * 0.5, topRoofY + 5.8, -(standOffsetZ + 8)),
      new THREE.Vector3(0, topRoofY + 7.2, -(standOffsetZ + 9)),
      new THREE.Vector3(standOffsetX * 0.5, topRoofY + 5.8, -(standOffsetZ + 8)),
      new THREE.Vector3(standOffsetX + 12, topRoofY + 0.2, -(standOffsetZ + 4)),
    ]);
    const aeroCanopy = new THREE.Mesh(new THREE.TubeGeometry(aeroCurve, 36, 0.95, 8, false), aeroMat);
    group.add(aeroCanopy);
    const neonRibbon = new THREE.Mesh(new THREE.BoxGeometry(standOffsetX * 2 + 16, 0.4, 0.4), accentGlowMat);
    neonRibbon.position.set(0, topRoofY + 1.5, -(standOffsetZ + 1.2));
    group.add(neonRibbon);
  } else if (sig === 'COLOSSEUM_BOWL') {
    // Monumental 105k Colosseum: soaring upper colonnade pillars and golden crown rim
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88, metalness: 0.1 });
    const colCount = 14;
    for (let i = 0; i < colCount; i++) {
      const cx = -standOffsetX + (i / (colCount - 1)) * (standOffsetX * 2);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, topRoofY + 9, 12), stoneMat);
      pillar.position.set(cx, (topRoofY + 9) / 2, -(standOffsetZ + stepD * tiers + 4));
      group.add(pillar);
    }
    const goldRim = new THREE.Mesh(new THREE.BoxGeometry(standOffsetX * 2 + 20, 1.8, 1.4), accentGlowMat);
    goldRim.position.set(0, topRoofY + 3.2, -(standOffsetZ + stepD * tiers * 0.5));
    group.add(goldRim);
  } else if (sig === 'CYBER_NIGHT') {
    // Futuristic cyber stadium with intense violet/cyan neon rings and vertical laser beacons
    const cyberNorth = new THREE.Mesh(new THREE.BoxGeometry(standOffsetX * 2 + 20, 1.5, 0.8), accentGlowMat);
    cyberNorth.position.set(0, topRoofY + 0.8, -(standOffsetZ + 2));
    group.add(cyberNorth);
    for (const sx of [-1, 1]) {
      const laserBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.6, 60, 8),
        new THREE.MeshBasicMaterial({
          color: 0xa855f7,
          transparent: true,
          opacity: 0.48,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      laserBeam.position.set(sx * (standOffsetX + 6), 30, -(standOffsetZ + 6));
      group.add(laserBeam);
    }
  } else if (sig === 'RETRACTABLE_DOME') {
    // Covered Retractable Geodesic Dome: translucent vaulted lattice anchored cleanly at roofline
    const domeRadius = standOffsetX * 1.25;
    const domePhiLength = Math.PI * 0.36;
    const domeMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      roughness: 0.2,
      metalness: 0.65,
      transparent: true,
      opacity: 0.58,
      wireframe: true,
    });
    const domeMesh = new THREE.Mesh(
      new THREE.SphereGeometry(domeRadius, 24, 12, 0, Math.PI * 2, 0, domePhiLength),
      domeMat,
    );
    domeMesh.position.set(0, topRoofY - domeRadius * Math.cos(domePhiLength) + 1.2, 0);
    group.add(domeMesh);
  } else if (sig === 'TRAINING_GROUND') {
    // Open-air Academy Training Pitch: perimeter ball-stop netting and training cones
    const netWireMat = new THREE.MeshBasicMaterial({ color: '#94a3b8', wireframe: true, transparent: true, opacity: 0.45 });
    const ballStopNet = new THREE.Mesh(new THREE.PlaneGeometry(standOffsetX * 2 + 10, 8), netWireMat);
    ballStopNet.position.set(0, 4, -(standOffsetZ + 1));
    group.add(ballStopNet);
    // Training cones along touchline
    const coneGeo = new THREE.ConeGeometry(0.2, 0.45, 8);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    for (let i = -5; i <= 5; i++) {
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(i * 9, 0.22, spec.halfW + 1.2);
      group.add(cone);
    }
  }

  // Upgraded instanced anatomical human spectator mesh (legs, hips, broad shoulders, jacket torso, neck & sculpted head in 1 draw call!)
  const crowdGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, -0.40),
      new THREE.Vector2(0.18, -0.38),
      new THREE.Vector2(0.22, -0.18),
      new THREE.Vector2(0.25, -0.02),
      new THREE.Vector2(0.30, 0.14),
      new THREE.Vector2(0.27, 0.21),
      new THREE.Vector2(0.11, 0.24),
      new THREE.Vector2(0.085, 0.29),
      new THREE.Vector2(0.142, 0.39),
      new THREE.Vector2(0.132, 0.50),
      new THREE.Vector2(0.075, 0.56),
      new THREE.Vector2(0.0, 0.57),
    ],
    10,
  );
  const crowdMat = new THREE.MeshStandardMaterial({ roughness: 0.84, metalness: 0.04 });
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, Math.max(1, crowdTransforms.length));
  crowdMesh.frustumCulled = false;
  crowdTransforms.forEach((mat, i) => {
    crowdMesh.setMatrixAt(i, mat);
    crowdMesh.setColorAt(i, crowdColors[i]);
  });
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  group.add(crowdMesh);

  // Supporter waving flags & raised scarves (1 crisp instanced draw call!)
  const flagGeo = new THREE.PlaneGeometry(1.35, 0.92, 3, 1);
  flagGeo.translate(0.65, 0.25, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const crowdFlagsMesh = new THREE.InstancedMesh(flagGeo, flagMat, Math.max(1, crowdFlagTransforms.length));
  crowdFlagsMesh.frustumCulled = false;
  crowdFlagTransforms.forEach((mat, i) => {
    crowdFlagsMesh.setMatrixAt(i, mat);
    crowdFlagsMesh.setColorAt(i, crowdFlagColors[i]);
  });
  crowdFlagsMesh.instanceMatrix.needsUpdate = true;
  if (crowdFlagsMesh.instanceColor) crowdFlagsMesh.instanceColor.needsUpdate = true;
  crowdFlagsMesh.computeBoundingSphere();
  group.add(crowdFlagsMesh);

  // Stadium crowd camera flashes (twinkle brightly during night matches, shots & goal celebrations!)
  const flashGeo = new THREE.BufferGeometry();
  flashGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(crowdFlashPositions.length > 0 ? crowdFlashPositions : [0, 8, -standOffsetZ - 8], 3),
  );
  const crowdFlashesMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 1.4,
    transparent: true,
    opacity: weather === 'NIGHT' ? 0.35 : 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const crowdFlashesPoints = new THREE.Points(flashGeo, crowdFlashesMat);
  crowdFlashesPoints.frustumCulled = false;
  crowdFlashesPoints.visible = crowdFlashesMat.opacity > 0.02;
  group.add(crowdFlashesPoints);

  // Four stadium floodlight masts with dynamic emissive LEDs and volumetric haze beams
  const mastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.78 });
  const lampColor = weather === 'NIGHT' ? 0xfff8e7 : 0xdce7f5;
  const lampMat = new THREE.MeshStandardMaterial({
    color: lampColor,
    emissive: weather === 'NIGHT' ? 0xfff2d6 : 0xffe7bd,
    emissiveIntensity: weather === 'NIGHT' ? 2.6 : 0.08,
    roughness: 0.2,
  });
  const floodBeamMats: THREE.MeshBasicMaterial[] = [];
  const floodBeamMeshes: THREE.Mesh[] = [];

  const towerPositions: Array<[number, number]> = [
    [-standOffsetX - 10, -standOffsetZ - 10],
    [standOffsetX + 10, -standOffsetZ - 10],
    [-standOffsetX - 10, standOffsetZ + 4],
    [standOffsetX + 10, standOffsetZ + 4],
  ];
  for (const [tx, tz] of towerPositions) {
    const tower = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 36, 10), mastMat);
    pole.position.y = 18;
    tower.add(pole);

    const head = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 1.1), mastMat);
    head.position.set(0, 36, 0);
    head.lookAt(-tx, 10, -tz);
    tower.add(head);

    const bulbs = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 3.0), lampMat);
    bulbs.position.z = 0.6;
    head.add(bulbs);

    // Persistent volumetric haze beam toggled & faded dynamically across weather transitions
    const beamMat = new THREE.MeshBasicMaterial({
      color: weather === 'RAIN' ? 0xcbe4ff : 0xfff5d6,
      transparent: true,
      opacity: weather === 'RAIN' ? 0.055 : weather === 'NIGHT' ? 0.042 : 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(16, 48, 16, 1, true), beamMat);
    beam.position.set(0, 0, 24);
    beam.rotation.x = Math.PI / 2;
    beam.visible = beamMat.opacity > 0.002;
    head.add(beam);
    floodBeamMats.push(beamMat);
    floodBeamMeshes.push(beam);

    tower.position.set(tx, 0, tz);
    group.add(tower);
  }

  // Pitchside TV broadcast camera tripods behind both goal lines
  const camTripodMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.7 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.9 });
  for (const [cx, cz] of [
    [-spec.halfL - 3.6, -spec.goalWidth * 0.82],
    [-spec.halfL - 3.6, spec.goalWidth * 0.82],
    [spec.halfL + 3.6, -spec.goalWidth * 0.82],
    [spec.halfL + 3.6, spec.goalWidth * 0.82],
  ]) {
    const camRig = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.24, 1.35, 6), camTripodMat);
    stand.position.y = 0.67;
    camRig.add(stand);
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.56), camTripodMat);
    camBody.position.set(0, 1.44, 0);
    camBody.lookAt(-cx, 1.0, 0);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.22, 10), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.34;
    camBody.add(lens);
    camRig.add(camBody);
    camRig.position.set(cx, 0, cz);
    group.add(camRig);
  }

  return {
    group,
    goalHome,
    goalAway,
    crowdMesh,
    crowdBaseMatrices: crowdTransforms,
    crowdWaveAngles: new Float32Array(crowdWaveAnglesList),
    crowdFlagsMesh,
    crowdFlagBaseMatrices: crowdFlagTransforms,
    crowdFlagPhases: new Float32Array(crowdFlagPhasesList),
    crowdFlashesPoints,
    crowdFlashesMat,
    adBoardTex,
    cornerFlags,
    grassTufts,
    skyDomeMat,
    sunDiscMesh,
    sunDiscMat,
    starsPoints,
    starsMat,
    outerGroundMat,
    pitchMat,
    floodLampMat: lampMat,
    floodBeamMats,
    floodBeamMeshes,
  };
}

export interface LinesmanRig {
  root: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  flagMesh: THREE.Mesh;
}

/** Articulated Assistant Referee (Linesman / حكم الراية) patrolling touchlines with checkered flag */
export function buildLinesmanRig(shadowTex: THREE.CanvasTexture): LinesmanRig {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.45, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const shirtMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.72 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.68 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#181412', roughness: 0.85 });

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.18, 12), shortsMat);
  pelvis.position.y = 0.90;
  root.add(pelvis);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.54, 14), shirtMat);
  torso.position.y = 1.26;
  torso.scale.set(1.08, 1, 0.74);
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 12), skinMat);
  head.position.y = 1.66;
  head.castShadow = true;
  root.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hairMat,
  );
  hair.position.set(0, 1.675, -0.01);
  root.add(hair);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(0.25, 1.48, 0);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.44, 8), shirtMat);
  lSleeve.position.y = -0.22;
  leftArm.add(lSleeve);
  root.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(-0.25, 1.48, 0);
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.44, 8), shirtMat);
  rSleeve.position.y = -0.22;
  rightArm.add(rSleeve);

  // Linesman flag pole + bright yellow/orange flag cloth
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.62, 6),
    new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.4 }),
  );
  pole.position.set(0, -0.58, 0.16);
  pole.rotation.x = Math.PI / 2;
  rightArm.add(pole);

  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 64;
  flagCanvas.height = 64;
  const fctx = flagCanvas.getContext('2d')!;
  fctx.fillStyle = '#facc15';
  fctx.fillRect(0, 0, 64, 64);
  fctx.fillStyle = '#ef4444';
  fctx.fillRect(0, 0, 32, 32);
  fctx.fillRect(32, 32, 32, 32);
  const flagTex = new THREE.CanvasTexture(flagCanvas);
  flagTex.colorSpace = THREE.SRGBColorSpace;

  const flagMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.30),
    new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.7 }),
  );
  flagMesh.position.set(0, -0.60, 0.46);
  rightArm.add(flagMesh);
  root.add(rightArm);

  // Legs
  const makeLeg = (sx: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.1, 0.85, 0);
    const lMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.82, 10), shortsMat);
    lMesh.position.y = -0.41;
    lMesh.castShadow = true;
    leg.add(lMesh);
    root.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  root.scale.setScalar(OFFICIAL_VISUAL_BASE_SCALE);
  return { root, rightArm, leftArm, leftLeg, rightLeg, flagMesh };
}

export interface LockerRoomBuildResult {
  group: THREE.Group;
  origin: THREE.Vector3;
}

/** True 3D Pre-Match Locker Room set placed off-pitch for Act 1 cinematic camera sweep */
export function buildLockerRoom(homeColor = '#1e3a8a', maxAnisotropy = 4): LockerRoomBuildResult {
  const origin = new THREE.Vector3(0, 0, -165);
  const group = new THREE.Group();
  group.position.copy(origin);

  const floorMat = new THREE.MeshStandardMaterial({
    color: '#121a28',
    roughness: 0.24,
    metalness: 0.38,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: '#1a2234',
    roughness: 0.72,
    metalness: 0.14,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#5a3a22',
    roughness: 0.62,
    metalness: 0.08,
  });
  const lockerMat = new THREE.MeshStandardMaterial({
    color: '#0e1624',
    roughness: 0.45,
    metalness: 0.55,
  });
  const jerseyHangMat = new THREE.MeshStandardMaterial({
    color: homeColor,
    roughness: 0.78,
    metalness: 0.02,
  });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: new THREE.Color('#38bdf8'),
    emissiveIntensity: 1.65,
    roughness: 0.2,
  });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: '#fef3c7',
    emissive: new THREE.Color('#f59e0b'),
    emissiveIntensity: 1.25,
    roughness: 0.25,
  });

  // Floor & sleek center runner carpet leading straight to tunnel door!
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 16), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(3.6, 13.5),
    new THREE.MeshStandardMaterial({ color: homeColor, roughness: 0.92 }),
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.015, 0.5);
  group.add(carpet);

  // Walls & ceiling
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.8, 16), wallMat);
  leftWall.position.set(-9, 2.4, 0);
  group.add(leftWall);

  const rightWall = leftWall.clone();
  rightWall.position.x = 9;
  group.add(rightWall);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(18.4, 4.8, 0.4), wallMat);
  backWall.position.set(0, 2.4, 8);
  group.add(backWall);

  const tunnelWall = new THREE.Mesh(
    new THREE.BoxGeometry(18.4, 4.8, 0.4),
    new THREE.MeshStandardMaterial({
      map: loadAssetTexture(REAL_ASSET_PATHS.tunnel, { anisotropy: maxAnisotropy }),
      roughness: 0.55,
    }),
  );
  tunnelWall.position.set(0, 2.4, -8);
  group.add(tunnelWall);

  // Glowing exit doorway to stadium pitch framed with upright tunnel header
  const exitBannerTex = createTunnelBannerTexture('#38bdf8');
  const exitBanner = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.85, 0.3),
    new THREE.MeshStandardMaterial({
      map: exitBannerTex,
      emissive: new THREE.Color('#0f172a'),
      emissiveMap: exitBannerTex,
      emissiveIntensity: 0.5,
      roughness: 0.35,
    }),
  );
  exitBanner.position.set(0, 3.35, -7.68);
  group.add(exitBanner);

  const exitLight = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.95),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
  );
  exitLight.position.set(0, 1.48, -7.72);
  group.add(exitLight);

  // Ceiling & glowing overhead LED strips
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 16.4), new THREE.MeshStandardMaterial({ color: '#0c1320', roughness: 0.9 }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = 4.8;
  group.add(ceiling);
  for (const lz of [-4.2, 0, 4.2]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.1, 0.24), ledStripMat);
    strip.position.set(0, 4.72, lz);
    group.add(strip);
  }

  // Left & Right rows of Lockers, wooden player benches & hanging jerseys!
  for (const side of [-1, 1]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.48, 11.2), woodMat);
    bench.position.set(side * 6.9, 0.24, 0.4);
    bench.castShadow = true;
    bench.receiveShadow = true;
    group.add(bench);

    for (let i = 0; i < 6; i++) {
      const lz = -4.2 + i * 1.85;
      const stall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.75, 1.55), lockerMat);
      stall.position.set(side * 8.2, 1.38, lz);
      group.add(stall);

      const accent = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 1.45), warmGlowMat);
      accent.position.set(side * 7.68, 2.66, lz);
      group.add(accent);

      // Hanging jersey inside locker stall
      const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.56), jerseyHangMat);
      shirt.position.set(side * 7.68, 1.82, lz);
      group.add(shirt);
    }
  }

  // Tactical whiteboard on the back side near doorway
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.55, 0.14), lockerMat);
  boardFrame.position.set(-4.6, 2.0, -7.65);
  group.add(boardFrame);
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.5, 1.3),
    new THREE.MeshStandardMaterial({
      map: loadAssetTexture(REAL_ASSET_PATHS.pitchFull, { anisotropy: maxAnisotropy }),
      roughness: 0.4,
    }),
  );
  boardFace.position.set(-4.6, 2.0, -7.56);
  group.add(boardFace);

  // Subtle dedicated warm & cool interior lights so players look crisp and cinematic!
  const l1 = new THREE.PointLight(0xe0f2fe, 14, 24, 1.3);
  l1.position.set(0, 4.1, -2.5);
  group.add(l1);
  const l2 = new THREE.PointLight(0xfde68a, 10, 22, 1.3);
  l2.position.set(0, 3.8, 3.5);
  group.add(l2);
  const l3 = new THREE.PointLight(0x38bdf8, 8, 16, 1.5);
  l3.position.set(0, 2.2, -6.5);
  group.add(l3);

  group.visible = false;
  return { group, origin };
}


export interface RefereeRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  yellowCardMesh: THREE.Mesh;
  redCardMesh: THREE.Mesh;
}

/** Articulated Main Referee (الحكم الرئيسي) matching PlayerRig joint layout with yellow/red cards */
export function buildRefereeRig(shadowTex: THREE.CanvasTexture): RefereeRig {
  const root = new THREE.Group();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 1.38),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.48, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  root.add(shadow);

  const body = new THREE.Group();
  body.scale.setScalar(OFFICIAL_VISUAL_BASE_SCALE);
  root.add(body);

  const shirtMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.72, metalness: 0.05 });
  const accentMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.55 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.80 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.66 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1f1a16', roughness: 0.86 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.42, metalness: 0.15 });

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.22, 12), shortsMat);
  pelvis.position.y = 0.92;
  pelvis.castShadow = true;
  body.add(pelvis);

  const torso = new THREE.Group();
  torso.position.y = 1.04;
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.185, 0.56, 14), shirtMat);
  chest.position.y = 0.28;
  chest.scale.set(1.06, 1, 0.74);
  chest.castShadow = true;
  torso.add(chest);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 16), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.56;
  torso.add(collar);

  const head = new THREE.Group();
  head.position.set(0, 0.68, 0);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), skinMat);
  skull.castShadow = true;
  head.add(skull);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.134, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hairMat,
  );
  hair.position.set(0, 0.015, -0.01);
  head.add(hair);

  const makeArm = (side: 1 | -1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.28, 0.50, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.30, 8), shirtMat);
    upper.position.y = -0.15;
    upper.castShadow = true;
    arm.add(upper);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.30, 0);
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.26, 8), skinMat);
    lower.position.y = -0.13;
    forearm.add(lower);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    hand.position.y = -0.26;
    forearm.add(hand);
    arm.add(forearm);
    torso.add(arm);
    return { arm, forearm };
  };

  const leftA = makeArm(1);
  const rightA = makeArm(-1);

  const yellowCardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.17, 0.015),
    new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.35, roughness: 0.35 }),
  );
  yellowCardMesh.position.set(0, -0.32, 0.04);
  yellowCardMesh.visible = false;
  rightA.forearm.add(yellowCardMesh);

  const redCardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.17, 0.015),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#b91c1c', emissiveIntensity: 0.35, roughness: 0.35 }),
  );
  redCardMesh.position.set(0, -0.32, 0.04);
  redCardMesh.visible = false;
  rightA.forearm.add(redCardMesh);

  const makeLeg = (side: 1 | -1) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.11, 0.89, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.43, 10), shortsMat);
    thigh.position.y = -0.215;
    thigh.castShadow = true;
    leg.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.43, 0);
    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.40, 10), shirtMat);
    calf.position.y = -0.20;
    shin.add(calf);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.25), bootMat);
    boot.position.set(0, -0.42, 0.05);
    shin.add(boot);
    leg.add(shin);
    body.add(leg);
    return { leg, shin };
  };

  const leftL = makeLeg(1);
  const rightL = makeLeg(-1);

  return {
    root,
    body,
    torso,
    head,
    leftArm: leftA.arm,
    rightArm: rightA.arm,
    leftForearm: leftA.forearm,
    rightForearm: rightA.forearm,
    leftLeg: leftL.leg,
    rightLeg: rightL.leg,
    leftShin: leftL.shin,
    rightShin: rightL.shin,
    yellowCardMesh,
    redCardMesh,
  };
}

/**
 * Procedural PBR Championship Trophy & Ceremonial Golden Podium
 * Hidden by default and revealed at midfield on Full-Time victory.
 */
export function buildVictoryTrophyProp(): THREE.Group {
  const root = new THREE.Group();
  root.visible = false;

  const plinthMat = new THREE.MeshStandardMaterial({
    color: '#0b132b',
    roughness: 0.34,
    metalness: 0.28,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    roughness: 0.22,
    metalness: 0.88,
    emissive: '#854d0e',
    emissiveIntensity: 0.14,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    roughness: 0.16,
    metalness: 0.94,
    emissive: '#a16207',
    emissiveIntensity: 0.18,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: '#22d3ee',
    roughness: 0.38,
    metalness: 0.25,
  });

  // Two-tier hexagonal championship podium
  const lowerStep = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.72, 0.22, 16), plinthMat);
  lowerStep.position.y = 0.11;
  lowerStep.receiveShadow = true;
  root.add(lowerStep);

  const lowerTrim = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.032, 8, 28), trimMat);
  lowerTrim.rotation.x = Math.PI / 2;
  lowerTrim.position.y = 0.22;
  root.add(lowerTrim);

  const upperPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.86, 0.64, 16), plinthMat);
  upperPedestal.position.y = 0.54;
  upperPedestal.castShadow = true;
  upperPedestal.receiveShadow = true;
  root.add(upperPedestal);

  const topPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.07, 16), trimMat);
  topPlate.position.y = 0.89;
  root.add(topPlate);

  // Trophy group resting neatly atop podium at y = 0.925
  const trophy = new THREE.Group();
  trophy.position.y = 0.925;
  root.add(trophy);

  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.30, 0.12, 16), plinthMat);
  base1.position.y = 0.06;
  base1.castShadow = true;
  trophy.add(base1);

  const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.09, 16), goldMat);
  baseCollar.position.y = 0.165;
  trophy.add(baseCollar);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.14, 0.34, 14), goldMat);
  stem.position.y = 0.38;
  stem.castShadow = true;
  trophy.add(stem);

  const nodeRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 10, 20), trimMat);
  nodeRing.rotation.x = Math.PI / 2;
  nodeRing.position.y = 0.55;
  trophy.add(nodeRing);

  const cupLower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.10, 0.36, 18), goldMat);
  cupLower.position.y = 0.73;
  cupLower.castShadow = true;
  trophy.add(cupLower);

  const cupLip = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 10, 24), trimMat);
  cupLip.rotation.x = Math.PI / 2;
  cupLip.position.y = 0.91;
  trophy.add(cupLip);

  const crownSphere = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 12), trimMat);
  crownSphere.position.y = 0.98;
  trophy.add(crownSphere);

  for (const side of [-1, 1] as const) {
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.026, 8, 16, Math.PI * 1.15),
      goldMat,
    );
    handle.position.set(side * 0.27, 0.74, 0);
    handle.rotation.z = side > 0 ? -Math.PI * 0.52 : Math.PI * 0.52;
    handle.castShadow = true;
    trophy.add(handle);

    const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 0.014), ribbonMat);
    ribbon.position.set(side * 0.24, 0.44, 0.02);
    ribbon.rotation.z = side * 0.18;
    trophy.add(ribbon);
  }

  return root;
}

