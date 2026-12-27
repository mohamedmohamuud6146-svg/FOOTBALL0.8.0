import * as THREE from 'three';
import { HairStyle, KitConfig } from '../engine/types';
import { FootballerRig, Pose3D } from './types3d';
export type { FootballerRig };

export function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

// Procedural sculpted athletic torso profile (LatheGeometry)
function createSculptedLimbGeo(
  rTop: number,
  rMid: number,
  rBot: number,
  length: number,
  radialSegments = 16
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const y = -u * length;
    // Smooth muscle taper: fuller upper-mid, narrower joint ends
    let r: number;
    if (u < 0.35) {
      const k = u / 0.35;
      r = THREE.MathUtils.lerp(rTop, rMid, Math.sin((k * Math.PI) / 2));
    } else {
      const k = (u - 0.35) / 0.65;
      r = THREE.MathUtils.lerp(rMid, rBot, k * k * (3 - 2 * k));
    }
    pts.push(new THREE.Vector2(Math.max(0.004, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.computeVertexNormals();
  return geo;
}

// Procedural jersey texture with front & back kit number, subtle fabric weave & collar stripe
function drawJerseyCanvas(canvas: HTMLCanvasElement, kit: KitConfig) {
  const w = 512;
  const h = 512;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Base jersey color
  ctx.fillStyle = kit.jersey;
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical athletic fabric weave
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 0; x < w; x += 8) {
    ctx.fillRect(x, 0, 3, h);
  }

  // Secondary shoulder/side trim panels
  ctx.fillStyle = kit.jerseySecondary;
  ctx.fillRect(0, 0, w, 46);
  ctx.fillRect(w * 0.22, 0, 26, h);
  ctx.fillRect(w * 0.72, 0, 26, h);

  // Chest sponsor-like subtle geometric crest bar
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(w * 0.56, 118, 42, 42);

  // Front small number (around UV x=0.75)
  ctx.fillStyle = kit.numberColor;
  ctx.font = '800 54px "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(kit.number), w * 0.5, 225);

  // Back large kit number (around UV x=0.0 / seam or 0.0..0.25)
  ctx.font = '800 132px "Cairo", sans-serif';
  ctx.fillText(String(kit.number), w * 0.02, 235);
  ctx.fillText(String(kit.number), w * 0.98, 235);
}

// Create hair mesh variants
function buildHairGroup(style: HairStyle, hairMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Hair';

  if (style === 'buzz') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.106, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    cap.position.y = 0.008;
    cap.castShadow = true;
    g.add(cap);
    return g;
  }

  if (style === 'short' || style === 'fade') {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.109, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), hairMat);
    crown.scale.set(0.96, 1.05, 1.04);
    crown.position.set(0, 0.012, -0.006);
    crown.castShadow = true;
    g.add(crown);

    const topWave = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.042, 0.14), hairMat);
    topWave.position.set(0, 0.095, 0.01);
    topWave.rotation.x = -0.14;
    topWave.castShadow = true;
    g.add(topWave);

    if (style === 'short') {
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.075, 0.05), hairMat);
      back.position.set(0, 0.015, -0.085);
      g.add(back);
    }
    return g;
  }

  if (style === 'curly') {
    const offsets: [number, number, number, number][] = [
      [0, 0.105, 0.01, 0.052],
      [-0.05, 0.095, 0, 0.046],
      [0.05, 0.095, 0, 0.046],
      [0, 0.085, -0.055, 0.05],
      [-0.065, 0.05, -0.045, 0.044],
      [0.065, 0.05, -0.045, 0.044],
      [0, 0.095, 0.055, 0.044],
      [-0.042, 0.075, 0.048, 0.04],
      [0.042, 0.075, 0.048, 0.04],
    ];
    for (const [x, y, z, r] of offsets) {
      const curl = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), hairMat);
      curl.position.set(x, y, z);
      curl.castShadow = true;
      g.add(curl);
    }
    return g;
  }

  // Long
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  crown.position.set(0, 0.01, -0.008);
  crown.castShadow = true;
  g.add(crown);
  const mane = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.18, 14), hairMat);
  mane.position.set(0, -0.055, -0.065);
  mane.rotation.x = 0.18;
  mane.castShadow = true;
  g.add(mane);
  return g;
}

// Build composite multi-part football boot (soleplate, upper vamp, heel cup, collar, 6 studs)
function buildBootGroup(
  bootMat: THREE.Material,
  sockMat: THREE.Material,
  metalMat: THREE.Material,
  soleMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Boot';

  // Ankle collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.04, 14), sockMat);
  collar.position.set(0, -0.01, 0);
  collar.castShadow = true;
  g.add(collar);

  // Boot upper vamp
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.135, 8, 14), bootMat);
  upper.rotation.x = Math.PI / 2;
  upper.scale.set(0.95, 1.0, 0.72);
  upper.position.set(0, -0.042, 0.052);
  upper.castShadow = true;
  g.add(upper);

  // Heel stabilizer cup
  const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.052, 14), bootMat);
  heel.position.set(0, -0.036, -0.01);
  heel.castShadow = true;
  g.add(heel);

  // White/graphite soleplate
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.014, 0.225), soleMat);
  sole.position.set(0, -0.072, 0.05);
  sole.castShadow = true;
  g.add(sole);

  // 6 metallic studs contacting y ~ -0.088
  const studGeo = new THREE.CylinderGeometry(0.007, 0.005, 0.016, 8);
  const studCoords: [number, number][] = [
    [-0.025, -0.03],
    [0.025, -0.03],
    [-0.028, 0.06],
    [0.028, 0.06],
    [-0.022, 0.125],
    [0.022, 0.125],
  ];
  for (const [sx, sz] of studCoords) {
    const stud = new THREE.Mesh(studGeo, metalMat);
    stud.position.set(sx, -0.082, sz);
    g.add(stud);
  }

  return g;
}

// Build hand & padded goalkeeper glove
function buildHandAndGlove(
  skinMat: THREE.Material,
  gloveMat: THREE.Material,
  strapMat: THREE.Material,
  side: 1 | -1
): { hand: THREE.Group; glove: THREE.Group } {
  const hand = new THREE.Group();
  hand.name = side > 0 ? 'HandL' : 'HandR';
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.078, 0.064), skinMat);
  palm.position.y = -0.04;
  palm.castShadow = true;
  hand.add(palm);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.032, 4, 8), skinMat);
  thumb.position.set(side * 0.012, -0.035, 0.036);
  thumb.rotation.x = 0.55;
  hand.add(thumb);

  const glove = new THREE.Group();
  glove.name = side > 0 ? 'GloveL' : 'GloveR';
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.045, 12), strapMat);
  cuff.position.y = -0.012;
  glove.add(cuff);

  const mitt = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.105, 0.088), gloveMat);
  mitt.position.y = -0.065;
  mitt.castShadow = true;
  glove.add(mitt);

  const gloveThumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.04, 6, 10), gloveMat);
  gloveThumb.position.set(side * 0.016, -0.052, 0.048);
  gloveThumb.rotation.x = 0.6;
  glove.add(gloveThumb);

  return { hand, glove };
}

export function createFootballerRig(kit: KitConfig, isGoalkeeper: boolean, maxAnisotropy = 4): FootballerRig {
  const jerseyCanvas = document.createElement('canvas');
  drawJerseyCanvas(jerseyCanvas, kit);
  const jerseyTexture = new THREE.CanvasTexture(jerseyCanvas);
  jerseyTexture.colorSpace = THREE.SRGBColorSpace;
  jerseyTexture.anisotropy = maxAnisotropy;

  const materials = {
    jersey: new THREE.MeshStandardMaterial({
      map: jerseyTexture,
      roughness: 0.72,
      metalness: 0.04,
    }),
    jerseyAccent: new THREE.MeshStandardMaterial({
      color: kit.jerseySecondary,
      roughness: 0.68,
      metalness: 0.06,
    }),
    shorts: new THREE.MeshStandardMaterial({
      color: kit.shorts,
      roughness: 0.76,
      metalness: 0.02,
    }),
    socks: new THREE.MeshStandardMaterial({
      color: kit.socks,
      roughness: 0.82,
      metalness: 0.02,
    }),
    skin: new THREE.MeshStandardMaterial({
      color: kit.skin,
      roughness: 0.56,
      metalness: 0.02,
    }),
    hair: new THREE.MeshStandardMaterial({
      color: kit.hair,
      roughness: 0.84,
      metalness: 0.05,
    }),
    boots: new THREE.MeshStandardMaterial({
      color: kit.boots,
      roughness: 0.28,
      metalness: 0.18,
    }),
    gloves: new THREE.MeshStandardMaterial({
      color: kit.gloves,
      roughness: 0.52,
      metalness: 0.08,
    }),
  };

  const strapMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.45, metalness: 0.2 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.35, metalness: 0.25 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.2, metalness: 0.88 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.25, metalness: 0.1 });

  const root = new THREE.Group();
  root.name = 'FootballerRoot';

  const pelvis = new THREE.Group();
  pelvis.name = 'Pelvis';
  pelvis.position.set(0, 0.96, 0);
  root.add(pelvis);

  // Pelvis shorts block
  const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.16, 18), materials.shorts);
  pelvisMesh.scale.set(1.12, 1, 0.78);
  pelvisMesh.position.y = 0.02;
  pelvisMesh.castShadow = true;
  pelvis.add(pelvisMesh);

  // Waistband trim
  const waistTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.032, 18), materials.jerseyAccent);
  waistTrim.scale.set(1.13, 1, 0.79);
  waistTrim.position.y = 0.095;
  pelvis.add(waistTrim);

  // Spine & Chest
  const spine = new THREE.Group();
  spine.name = 'Spine';
  spine.position.set(0, 0.1, 0);
  pelvis.add(spine);

  const lowerTorso = new THREE.Mesh(createSculptedLimbGeo(0.155, 0.148, 0.142, 0.22, 18), materials.jersey);
  lowerTorso.scale.set(1.12, -1, 0.78); // flip Lathe upward
  lowerTorso.castShadow = true;
  spine.add(lowerTorso);

  const chest = new THREE.Group();
  chest.name = 'Chest';
  chest.position.set(0, 0.21, 0);
  spine.add(chest);

  const upperTorso = new THREE.Mesh(createSculptedLimbGeo(0.19, 0.175, 0.15, 0.26, 20), materials.jersey);
  upperTorso.scale.set(1.18, -1, 0.76);
  upperTorso.castShadow = true;
  chest.add(upperTorso);

  // Collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 10, 20), materials.jerseyAccent);
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.255, 0.006);
  chest.add(collar);

  // Neck & Head
  const neck = new THREE.Group();
  neck.name = 'Neck';
  neck.position.set(0, 0.26, 0);
  chest.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.09, 14), materials.skin);
  neckMesh.position.y = 0.04;
  neckMesh.castShadow = true;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, 0.09, 0.008);
  neck.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.106, 22, 18), materials.skin);
  cranium.scale.set(0.92, 1.08, 1.0);
  cranium.position.y = 0.068;
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.075, 0.11), materials.skin);
  jaw.position.set(0, 0.025, 0.032);
  head.add(jaw);

  // Nose bridge & Ears
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 8), materials.skin);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.062, 0.105);
  head.add(nose);

  const earGeo = new THREE.SphereGeometry(0.022, 10, 10);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, materials.skin);
    ear.scale.set(0.45, 1, 0.7);
    ear.position.set(s * 0.098, 0.062, -0.005);
    head.add(ear);
  }

  // Eyes & athletic brows
  const eyeGeo = new THREE.SphereGeometry(0.011, 10, 10);
  const browGeo = new THREE.BoxGeometry(0.032, 0.008, 0.012);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(s * 0.036, 0.078, 0.092);
    head.add(eye);
    const brow = new THREE.Mesh(browGeo, materials.hair);
    brow.position.set(s * 0.036, 0.094, 0.095);
    head.add(brow);
  }

  const hairGroup = buildHairGroup(kit.hairStyle, materials.hair);
  hairGroup.position.y = 0.068;
  head.add(hairGroup);

  // Build Legs (Left = +X, Right = -X)
  const buildLeg = (side: 1 | -1) => {
    const hip = new THREE.Group();
    hip.name = side > 0 ? 'HipL' : 'HipR';
    hip.position.set(side * 0.098, -0.02, 0);
    pelvis.add(hip);

    // Shorts leg cuff
    const shortLeg = new THREE.Mesh(createSculptedLimbGeo(0.098, 0.092, 0.084, 0.24, 16), materials.shorts);
    shortLeg.castShadow = true;
    hip.add(shortLeg);

    // Lower bare thigh
    const thighSkin = new THREE.Mesh(createSculptedLimbGeo(0.08, 0.072, 0.062, 0.19, 14), materials.skin);
    thighSkin.position.y = -0.22;
    thighSkin.castShadow = true;
    hip.add(thighSkin);

    const knee = new THREE.Group();
    knee.name = side > 0 ? 'KneeL' : 'KneeR';
    knee.position.set(0, -0.43, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), materials.skin);
    knee.add(kneeCap);

    // Tall soccer sock
    const shin = new THREE.Mesh(createSculptedLimbGeo(0.058, 0.064, 0.044, 0.4, 16), materials.socks);
    shin.position.y = -0.02;
    shin.castShadow = true;
    knee.add(shin);

    // Sock top trim stripe
    const sockStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.061, 0.026, 16), soleMat);
    sockStripe.position.y = -0.055;
    knee.add(sockStripe);

    const ankle = new THREE.Group();
    ankle.name = side > 0 ? 'AnkleL' : 'AnkleR';
    ankle.position.set(0, -0.425, 0);
    knee.add(ankle);

    const boot = buildBootGroup(materials.boots, materials.socks, metalMat, soleMat);
    ankle.add(boot);

    return { hip, knee, ankle };
  };

  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  // Build Arms (Left = +X, Right = -X)
  const buildArm = (side: 1 | -1) => {
    const shoulder = new THREE.Group();
    shoulder.name = side > 0 ? 'ShoulderL' : 'ShoulderR';
    shoulder.position.set(side * 0.225, 0.22, 0);
    chest.add(shoulder);

    // Shoulder ball + jersey sleeve
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.066, 14, 12), materials.jerseyAccent);
    cap.castShadow = true;
    shoulder.add(cap);

    const sleeve = new THREE.Mesh(createSculptedLimbGeo(0.065, 0.058, 0.054, 0.19, 14), materials.jersey);
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const upperSkin = new THREE.Mesh(
      createSculptedLimbGeo(0.05, 0.047, 0.042, 0.13, 12),
      isGoalkeeper ? materials.jerseyAccent : materials.skin
    );
    upperSkin.position.y = -0.17;
    upperSkin.castShadow = true;
    shoulder.add(upperSkin);

    const elbow = new THREE.Group();
    elbow.name = side > 0 ? 'ElbowL' : 'ElbowR';
    elbow.position.set(0, -0.295, 0);
    shoulder.add(elbow);

    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.041, 10, 10),
      isGoalkeeper ? materials.jerseyAccent : materials.skin
    );
    elbow.add(elbowJoint);

    const forearm = new THREE.Mesh(
      createSculptedLimbGeo(0.043, 0.041, 0.032, 0.25, 12),
      isGoalkeeper ? materials.jerseyAccent : materials.skin
    );
    forearm.castShadow = true;
    elbow.add(forearm);

    const wrist = new THREE.Group();
    wrist.name = side > 0 ? 'WristL' : 'WristR';
    wrist.position.set(0, -0.255, 0);
    elbow.add(wrist);

    const { hand, glove } = buildHandAndGlove(materials.skin, materials.gloves, strapMat, side);
    hand.visible = !isGoalkeeper;
    glove.visible = isGoalkeeper;
    wrist.add(hand);
    wrist.add(glove);

    return { shoulder, elbow, wrist, hand, glove };
  };

  const armL = buildArm(1);
  const armR = buildArm(-1);

  return {
    root,
    pelvis,
    spine,
    chest,
    neck,
    head,
    hairGroup,
    hipL: legL.hip,
    kneeL: legL.knee,
    ankleL: legL.ankle,
    hipR: legR.hip,
    kneeR: legR.knee,
    ankleR: legR.ankle,
    shoulderL: armL.shoulder,
    elbowL: armL.elbow,
    wristL: armL.wrist,
    gloveL: armL.glove,
    handL: armL.hand,
    shoulderR: armR.shoulder,
    elbowR: armR.elbow,
    wristR: armR.wrist,
    gloveR: armR.glove,
    handR: armR.hand,
    materials,
    jerseyTexture,
  };
}

export function updateFootballerRigAppearance(rig: FootballerRig, kit: KitConfig, isGoalkeeper: boolean) {
  const canvas = rig.jerseyTexture.image as HTMLCanvasElement;
  drawJerseyCanvas(canvas, kit);
  rig.jerseyTexture.needsUpdate = true;

  rig.materials.jerseyAccent.color.set(kit.jerseySecondary);
  rig.materials.shorts.color.set(kit.shorts);
  rig.materials.socks.color.set(kit.socks);
  rig.materials.skin.color.set(kit.skin);
  rig.materials.hair.color.set(kit.hair);
  rig.materials.boots.color.set(kit.boots);
  rig.materials.gloves.color.set(kit.gloves);

  // Swap hair style cleanly
  if (rig.head) {
    rig.head.remove(rig.hairGroup);
    rig.hairGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry.dispose();
      }
    });
    rig.hairGroup = buildHairGroup(kit.hairStyle, rig.materials.hair);
    rig.hairGroup.position.y = 0.068;
    rig.head.add(rig.hairGroup);
  }

  rig.handL.visible = !isGoalkeeper;
  rig.handR.visible = !isGoalkeeper;
  rig.gloveL.visible = isGoalkeeper;
  rig.gloveR.visible = isGoalkeeper;
}

export function applyPoseToRig(rig: FootballerRig, pose: Pose3D, isGoalkeeperDefault: boolean) {
  rig.pelvis.position.set(pose.rootPos[0], pose.rootPos[1], pose.rootPos[2]);
  rig.pelvis.rotation.set(pose.rootRot[0], pose.rootRot[1], pose.rootRot[2]);

  rig.spine.rotation.set(pose.spine[0], pose.spine[1], pose.spine[2]);
  rig.chest.rotation.set(pose.chest[0], pose.chest[1], pose.chest[2]);
  rig.neck.rotation.set(pose.neck[0], pose.neck[1], pose.neck[2]);
  rig.head.rotation.set(pose.head[0], pose.head[1], pose.head[2]);

  rig.hipL.rotation.set(pose.hipL[0], pose.hipL[1], pose.hipL[2]);
  rig.kneeL.rotation.set(pose.kneeL[0], pose.kneeL[1], pose.kneeL[2]);
  rig.ankleL.rotation.set(pose.ankleL[0], pose.ankleL[1], pose.ankleL[2]);

  rig.hipR.rotation.set(pose.hipR[0], pose.hipR[1], pose.hipR[2]);
  rig.kneeR.rotation.set(pose.kneeR[0], pose.kneeR[1], pose.kneeR[2]);
  rig.ankleR.rotation.set(pose.ankleR[0], pose.ankleR[1], pose.ankleR[2]);

  rig.shoulderL.rotation.set(pose.shoulderL[0], pose.shoulderL[1], pose.shoulderL[2]);
  rig.elbowL.rotation.set(pose.elbowL[0], pose.elbowL[1], pose.elbowL[2]);
  rig.wristL.rotation.set(pose.wristL[0], pose.wristL[1], pose.wristL[2]);

  rig.shoulderR.rotation.set(pose.shoulderR[0], pose.shoulderR[1], pose.shoulderR[2]);
  rig.elbowR.rotation.set(pose.elbowR[0], pose.elbowR[1], pose.elbowR[2]);
  rig.wristR.rotation.set(pose.wristR[0], pose.wristR[1], pose.wristR[2]);

  const showG = pose.showGloves ?? isGoalkeeperDefault;
  rig.gloveL.visible = showG;
  rig.gloveR.visible = showG;
  rig.handL.visible = !showG;
  rig.handR.visible = !showG;
}

// Create realistic 3D football with procedural pentagon texture
export function create3DFootball(maxAnisotropy = 4): THREE.Group {
  const group = new THREE.Group();
  group.name = 'MatchBall';

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle hexagonal seam lines
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, 256);
      ctx.stroke();
    }

    // Classic dark pentagons distributed cleanly across equirectangular UV
    ctx.fillStyle = '#0F172A';
    const spots = [
      [64, 64],
      [192, 64],
      [320, 64],
      [448, 64],
      [128, 128],
      [256, 128],
      [384, 128],
      [64, 192],
      [192, 192],
      [320, 192],
      [448, 192],
    ];
    for (const [cx, cy] of spots) {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        const px = cx + Math.cos(a) * 20;
        const py = cy + Math.sin(a) * 20;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;

  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });

  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.112, 28, 22), mat);
  sphere.castShadow = true;
  sphere.receiveShadow = true;
  group.add(sphere);

  return group;
}

// Procedural woven square football net texture (transparent alpha mesh)
function createGoalNetTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cells = 4;
    const step = size / cells;

    // Subtle cord shadow/thickness
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.92)';
    ctx.lineWidth = 5;
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    // Woven knot dots at cord intersections
    ctx.fillStyle = '#FFFFFF';
    for (let ix = 0; ix <= cells; ix++) {
      for (let iy = 0; iy <= cells; iy++) {
        ctx.beginPath();
        ctx.arc(ix * step, iy * step, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// Create realistic 3D Stadium Goal (regulation 2.44m high x 6.6m wide) with deformable woven net
export function create3DGoal(
  maxAnisotropy = 4
): { group: THREE.Group; updateNet: (impact: number, localHit?: [number, number, number]) => void } {
  const group = new THREE.Group();
  group.name = 'StadiumGoal';

  // Open mouth sits at local z = 0 facing -Z; net extends backward into +Z
  const W = 6.6;
  const H = 2.44;
  const D = 1.8;
  const postR = 0.06;

  const postMat = new THREE.MeshPhysicalMaterial({
    color: '#F8FAFC',
    roughness: 0.24,
    metalness: 0.22,
    clearcoat: 0.4,
    clearcoatRoughness: 0.25,
  });
  const stanchionMat = new THREE.MeshStandardMaterial({
    color: '#94A3B8',
    roughness: 0.36,
    metalness: 0.72,
  });
  const socketMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    roughness: 0.55,
    metalness: 0.4,
  });

  // Ground white goal line strip beneath posts (polygonOffset avoids Z-fighting)
  const goalLineMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.9,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const goalLine = new THREE.Mesh(new THREE.PlaneGeometry(W + 2.4, 0.12), goalLineMat);
  goalLine.rotation.x = -Math.PI / 2;
  goalLine.position.set(0, 0.008, 0);
  goalLine.receiveShadow = true;
  group.add(goalLine);

  // Left & Right front uprights + ground sockets + top rounded corner joints
  const elbowR = 0.14;
  const uprightH = H - elbowR;
  const postGeo = new THREE.CylinderGeometry(postR, postR, uprightH, 16);
  const socketGeo = new THREE.CylinderGeometry(postR * 1.32, postR * 1.4, 0.06, 16);

  for (const sx of [-W / 2, W / 2]) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(sx, uprightH / 2, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    group.add(post);

    const socket = new THREE.Mesh(socketGeo, socketMat);
    socket.position.set(sx, 0.03, 0);
    group.add(socket);

    // 90-degree top corner elbow
    const elbow = new THREE.Mesh(new THREE.TorusGeometry(elbowR, postR, 12, 16, Math.PI / 2), postMat);
    if (sx < 0) {
      elbow.position.set(-W / 2 + elbowR, H - elbowR, 0);
      elbow.rotation.z = Math.PI / 2;
    } else {
      elbow.position.set(W / 2 - elbowR, H - elbowR, 0);
      elbow.rotation.z = 0;
    }
    elbow.castShadow = true;
    group.add(elbow);
  }

  // Crossbar spanning between top corner elbows
  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(postR, postR, W - elbowR * 2, 16), postMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, H, 0);
  crossbar.castShadow = true;
  crossbar.receiveShadow = true;
  group.add(crossbar);

  // Ground base frame (left side bar, right side bar, weighted back bar)
  const backBar = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, W, 12), stanchionMat);
  backBar.rotation.z = Math.PI / 2;
  backBar.position.set(0, 0.038, D);
  backBar.castShadow = true;
  group.add(backBar);

  const sideBaseGeo = new THREE.CylinderGeometry(0.035, 0.035, D, 12);
  const topDepth = D * 0.72;
  const topBarGeo = new THREE.CylinderGeometry(0.032, 0.032, topDepth, 12);
  const diagLen = Math.hypot(H - 0.038, D - topDepth);
  const diagGeo = new THREE.CylinderGeometry(0.03, 0.03, diagLen, 12);

  for (const sx of [-W / 2, W / 2]) {
    // Side ground rail
    const sideBase = new THREE.Mesh(sideBaseGeo, stanchionMat);
    sideBase.rotation.x = Math.PI / 2;
    sideBase.position.set(sx, 0.035, D / 2);
    sideBase.castShadow = true;
    group.add(sideBase);

    // Top support bar extending back from upright
    const topStrut = new THREE.Mesh(topBarGeo, stanchionMat);
    topStrut.rotation.x = Math.PI / 2;
    topStrut.position.set(sx, H, topDepth / 2);
    topStrut.castShadow = true;
    group.add(topStrut);

    // Angled rear stanchion connecting topStrut end (y=H, z=topDepth) to backBar (y=0.038, z=D)
    const dropStrut = new THREE.Mesh(diagGeo, stanchionMat);
    dropStrut.position.set(sx, (H + 0.038) / 2, (topDepth + D) / 2);
    dropStrut.rotation.x = -Math.atan2(D - topDepth, H - 0.038);
    dropStrut.castShadow = true;
    group.add(dropStrut);

    // External European tension pole behind corner
    const poleH = H + 0.35;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, poleH, 10), stanchionMat);
    pole.position.set(sx * 1.07, poleH / 2, D + 0.28);
    pole.castShadow = true;
    group.add(pole);
  }

  // Woven square net material
  const backTex = createGoalNetTexture(maxAnisotropy);
  backTex.repeat.set(16, 6);
  const backNetMat = new THREE.MeshStandardMaterial({
    map: backTex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 0.72,
    metalness: 0.02,
  });

  const sideTex = backTex.clone();
  sideTex.repeat.set(4.5, 6);
  sideTex.needsUpdate = true;
  const sideNetMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 0.72,
    metalness: 0.02,
  });

  const topTex = backTex.clone();
  topTex.repeat.set(16, 3.2);
  topTex.needsUpdate = true;
  const topNetMat = new THREE.MeshStandardMaterial({
    map: topTex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
    roughness: 0.72,
    metalness: 0.02,
  });

  // Back net panel sloped smoothly from (y=H, z=topDepth) down to (y=0, z=D)
  const netGeo = new THREE.PlaneGeometry(W, H, 28, 14);
  const posAttrInit = netGeo.attributes.position;
  for (let i = 0; i < posAttrInit.count; i++) {
    const vy = posAttrInit.getY(i); // -H/2 .. +H/2
    const uY = (vy + H / 2) / H; // 0 (bottom) .. 1 (top)
    const zSloped = THREE.MathUtils.lerp(D - 0.03, topDepth, uY);
    posAttrInit.setZ(i, zSloped);
  }
  netGeo.computeVertexNormals();
  const basePos = Float32Array.from(netGeo.attributes.position.array);

  const backNet = new THREE.Mesh(netGeo, backNetMat);
  backNet.position.set(0, H / 2, 0);
  group.add(backNet);

  // Side nets (custom trapezoidal/sloped quads so they hug topStrut & dropStrut cleanly)
  const buildSideNetGeo = () => {
    const sg = new THREE.PlaneGeometry(D, H, 10, 14);
    const attr = sg.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const lx = attr.getX(i); // -D/2 .. +D/2
      const ly = attr.getY(i); // -H/2 .. +H/2
      const uZ = (lx + D / 2) / D; // 0 (front) .. 1 (back)
      const uY = (ly + H / 2) / H; // 0 (bottom) .. 1 (top)
      const maxZAtY = THREE.MathUtils.lerp(D - 0.03, topDepth, uY);
      attr.setX(i, uZ * maxZAtY);
      attr.setY(i, ly);
      attr.setZ(i, 0);
    }
    sg.computeVertexNormals();
    return sg;
  };
  const sideGeo = buildSideNetGeo();
  for (const sx of [-W / 2, W / 2]) {
    const sideNet = new THREE.Mesh(sideGeo, sideNetMat);
    sideNet.rotation.y = -Math.PI / 2;
    sideNet.position.set(sx, H / 2, 0);
    group.add(sideNet);
  }

  // Top roof net spanning crossbar (z=0) to topDepth (z=topDepth)
  const topNetGeo = new THREE.PlaneGeometry(W, topDepth, 28, 8);
  const topBasePos = Float32Array.from(topNetGeo.attributes.position.array);
  const topNet = new THREE.Mesh(topNetGeo, topNetMat);
  topNet.rotation.x = Math.PI / 2;
  topNet.position.set(0, H, topDepth / 2);
  group.add(topNet);

  const updateNet = (impact: number, localHit: [number, number, number] = [0, H * 0.55, D]) => {
    const posAttr = netGeo.attributes.position;
    const topAttr = topNetGeo.attributes.position;
    if (impact <= 0.001) {
      for (let i = 0; i < posAttr.count; i++) {
        posAttr.setZ(i, basePos[i * 3 + 2]);
      }
      for (let i = 0; i < topAttr.count; i++) {
        topAttr.setZ(i, topBasePos[i * 3 + 2]);
      }
      posAttr.needsUpdate = true;
      topAttr.needsUpdate = true;
      return;
    }

    const ripple = Math.sin(impact * Math.PI * 3.5) * (1 - impact * 0.65) * 0.48;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = basePos[i * 3];
      const vy = basePos[i * 3 + 1] + H / 2;
      // Pin top & bottom edge vertices lightly so net stays anchored to bars
      const edgePin = Math.min(1, vy / 0.35) * Math.min(1, (H - vy) / 0.25);
      const dist2 = Math.pow(vx - localHit[0], 2) + Math.pow(vy - localHit[1], 2);
      const pocket = Math.exp(-dist2 / 1.35) * Math.sin(THREE.MathUtils.clamp(impact, 0, 1) * Math.PI) * 0.52;
      const wave = Math.exp(-dist2 / 5.5) * ripple * 0.45;
      posAttr.setZ(i, basePos[i * 3 + 2] + (pocket + wave) * (0.25 + 0.75 * edgePin));
    }
    posAttr.needsUpdate = true;

    // Subtle sympathetic shudder in top net
    const topShake = Math.sin(impact * Math.PI * 4) * (1 - impact) * 0.06;
    for (let i = 0; i < topAttr.count; i++) {
      const tx = topBasePos[i * 3];
      const ty = topBasePos[i * 3 + 1]; // z along roof
      const pin = 1 - Math.abs(ty / (topDepth / 2));
      const d2 = Math.pow(tx - localHit[0], 2);
      topAttr.setZ(i, topBasePos[i * 3 + 2] - Math.exp(-d2 / 4) * topShake * Math.max(0, pin));
    }
    topAttr.needsUpdate = true;
  };

  return { group, updateNet };
}

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.dispose();
      }
    }
  });
}
