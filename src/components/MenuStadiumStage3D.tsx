import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildGoal, buildPlayerRig, type PlayerRig } from '../game/models';
import {
  applyDynamicClothingPhysics,
  solveFootIKAndGrounding,
  updateFacialExpressionAndEyeTracking,
} from '../game/realisticCharacters';
import { createBallTextures, createContactShadowTexture } from '../game/textures';
import { PITCH_PRESETS, type CustomCharacterProfile, type PlayerProfile, type TeamKit } from '../types/game';
import heroFallbackBg from '../assets/images/efootball_hero_stadium_1797683395482.jpg';

interface MenuStadiumStage3DProps {
  heroPlayer: PlayerProfile;
  kit: TeamKit;
  stadiumPrimaryHex?: string;
  stadiumAccentHex?: string;
  customCharacters?: ReadonlyArray<CustomCharacterProfile>;
  isRtl: boolean;
  lowPower?: boolean;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createHeroPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const stripes = 16;
  const sh = canvas.height / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#14492b' : '#195734';
    ctx.fillRect(0, i * sh, canvas.width, sh + 1);
  }
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, 928, 928);
  ctx.beginPath();
  ctx.moveTo(48, 512);
  ctx.lineTo(976, 512);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 512, 118, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLedBoardTexture(primaryHex: string, accentHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#071122';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 1024, 12);
  ctx.fillRect(0, 116, 1024, 12);

  ctx.font = '800 54px "Oswald", "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText('CARTOON FOOTBALL   ·   CHAMPIONS STADIUM', 512, 66);

  ctx.fillStyle = accentHex;
  ctx.fillRect(42, 48, 12, 32);
  ctx.fillRect(970, 48, 12, 32);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

/**
 * Full-bleed 3D Main Menu Stadium Stage featuring:
 * - Realistic human footballer built via buildPlayerRig (5-prototype anatomical human + dynamic cloth + Foot IK)
 * - Active team kit + 3D FIFA match ball at foot
 * - Floodlit 3D stadium, distant goal, animated InstancedMesh crowd, and gentle cinematic camera drift
 * - Positioned dynamically opposite the UI navigation rail so buttons/text are never occluded
 */
export function MenuStadiumStage3D({
  heroPlayer,
  kit,
  stadiumPrimaryHex = '#0f2d5e',
  stadiumAccentHex = '#e0b84c',
  customCharacters,
  isRtl,
  lowPower = false,
}: MenuStadiumStage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const propsRef = useRef({
    heroPlayer,
    kit,
    stadiumPrimaryHex,
    stadiumAccentHex,
    customCharacters,
    isRtl,
  });
  propsRef.current = {
    heroPlayer,
    kit,
    stadiumPrimaryHex,
    stadiumAccentHex,
    customCharacters,
    isRtl,
  };

  const rebuildSignalRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareGl();
    const isLite = lowPower || isSoftwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isLite,
        powerPreference: isLite ? 'low-power' : 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(
      isLite ? 0.68 : Math.min(window.devicePixelRatio || 1, 2),
    );
    renderer.shadowMap.enabled = !isLite;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060d18');
    scene.fog = new THREE.FogExp2('#060d18', 0.017);

    let envRT: THREE.WebGLRenderTarget | null = null;
    if (!isLite) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmrem.dispose();
    }

    const maxAniso = isLite ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 1280) / Math.max(1, container.clientHeight || 720),
      0.1,
      220,
    );

    // 3-Point Cinematic Stadium Lighting Rig (<= 2 shadow casters, balanced contrast)
    const hemiLight = new THREE.HemisphereLight(0x88b4e8, 0x0c1b14, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.35);
    keyLight.position.set(7.5, 13.5, 8.5);
    keyLight.castShadow = !isLite;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 35;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.55);
    rimLight.position.set(-6.5, 6.2, -9.0);
    scene.add(rimLight);

    const stadiumWarmSpot = new THREE.SpotLight(0xffe6b0, 32, 32, Math.PI / 5.5, 0.65, 1.4);
    stadiumWarmSpot.position.set(0, 12, -10);
    stadiumWarmSpot.target.position.set(0, 1.1, 0);
    scene.add(stadiumWarmSpot);
    scene.add(stadiumWarmSpot.target);

    // Pitch Floor
    const pitchTex = createHeroPitchTexture(maxAniso);
    const pitchGeo = new THREE.PlaneGeometry(76, 86);
    const pitchMat = new THREE.MeshStandardMaterial({
      map: pitchTex,
      roughness: 0.88,
      metalness: 0.02,
    });
    const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    scene.add(pitchMesh);

    // Background Illuminated Goal
    const goalAssembly = buildGoal(PITCH_PRESETS['11v11'], 1);
    goalAssembly.group.position.set(0, 0, -18.5);
    goalAssembly.group.rotation.y = Math.PI / 2;
    scene.add(goalAssembly.group);

    // Perimeter LED Ad Boards
    let ledTex = createLedBoardTexture(propsRef.current.stadiumPrimaryHex, propsRef.current.stadiumAccentHex, maxAniso);
    const ledMat = new THREE.MeshStandardMaterial({
      map: ledTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveMap: ledTex,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    const ledMesh = new THREE.Mesh(new THREE.BoxGeometry(44, 1.05, 0.25), ledMat);
    ledMesh.position.set(0, 0.55, -22.8);
    scene.add(ledMesh);

    // Tiered Stadium Grandstand Architecture (Back + Side Bowls)
    const standMat = new THREE.MeshStandardMaterial({ color: '#0c1628', roughness: 0.85, metalness: 0.1 });
    const roofMat = new THREE.MeshStandardMaterial({ color: '#13223a', roughness: 0.48, metalness: 0.55 });
    const standsGroup = new THREE.Group();
    for (let t = 0; t < 4; t++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(58, 1.35, 3.0), standMat);
      step.position.set(0, 1.4 + t * 1.45, -26.5 - t * 2.8);
      standsGroup.add(step);
    }
    const roofCanopy = new THREE.Mesh(new THREE.BoxGeometry(62, 0.7, 13.5), roofMat);
    roofCanopy.position.set(0, 12.6, -31.5);
    roofCanopy.rotation.x = 0.14;
    standsGroup.add(roofCanopy);
    scene.add(standsGroup);

    // Stadium Floodlight Towers + Soft Light Cones
    const towerMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.72 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fffbeb',
      emissive: new THREE.Color('#fde68a'),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.045,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    [-19.5, 19.5].forEach((tx) => {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 16, 10), towerMat);
      pylon.position.set(tx, 8, -28);
      scene.add(pylon);
      const bank = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.8, 0.45), bulbMat);
      bank.position.set(tx, 16.2, -27.4);
      bank.lookAt(0, 0, 0);
      scene.add(bank);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(8.5, 24, 18, 1, true), beamMat);
      beam.position.set(tx * 0.65, 8.2, -16.5);
      beam.lookAt(0, 0, 0);
      beam.rotateX(Math.PI / 2);
      beam.visible = !isLite;
      scene.add(beam);
    });

    // Animated Instanced Stadium Crowd (320 spectators with club color palette)
    const crowdCount = isLite ? 0 : 320;
    const crowdGeo = new THREE.CapsuleGeometry(0.21, 0.46, 4, 8);
    const crowdMat = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.05 });
    const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, Math.max(1, crowdCount));
    crowdMesh.frustumCulled = false;
    crowdMesh.visible = crowdCount > 0;
    const crowdCoords: Array<{ x: number; y: number; z: number; phase: number; scale: number }> = [];
    const palette = [
      new THREE.Color(propsRef.current.kit.primary),
      new THREE.Color(propsRef.current.kit.secondary),
      new THREE.Color('#e2e8f0'),
      new THREE.Color(propsRef.current.stadiumAccentHex),
    ];
    for (let i = 0; i < crowdCount; i++) {
      const row = Math.floor(i / 80);
      const col = i % 80;
      const x = -23 + (col / 79) * 46 + (Math.random() - 0.5) * 0.3;
      const y = 2.35 + row * 1.45;
      const z = -26.2 - row * 2.8 + (Math.random() - 0.5) * 0.25;
      const phase = col * 0.22 + row * 0.75 + Math.random() * 0.9;
      const scale = 0.88 + Math.random() * 0.22;
      crowdCoords.push({ x, y, z, phase, scale });
      _color.copy(palette[i % palette.length]);
      crowdMesh.setColorAt(i, _color);
    }
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    scene.add(crowdMesh);

    // Match Ball at Hero Player's Foot
    const ballTex = createBallTextures(maxAniso);
    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, isLite ? 14 : 24, isLite ? 14 : 24),
      new THREE.MeshStandardMaterial({
        map: ballTex.map,
        bumpMap: isLite ? null : ballTex.bumpMap,
        bumpScale: 0.008,
        roughnessMap: isLite ? null : ballTex.roughnessMap,
        roughness: 0.34,
        metalness: 0.06,
      }),
    );
    ballMesh.position.set(0.32, 0.115, 0.34);
    ballMesh.castShadow = !isLite;
    scene.add(ballMesh);

    // Realistic Human Hero Player Rig
    const shadowTex = createContactShadowTexture();
    let heroRig: PlayerRig | null = null;
    const heroAnchor = new THREE.Group();
    scene.add(heroAnchor);

    const rebuildHero = () => {
      while (heroAnchor.children.length > 0) {
        heroAnchor.remove(heroAnchor.children[0]);
      }
      const { heroPlayer: p, kit: activeKit, customCharacters: customChars } = propsRef.current;
      heroRig = buildPlayerRig(
        p,
        activeKit,
        p.position === 'GK',
        true,
        shadowTex,
        maxAniso,
        customChars,
      );
      heroRig.activeRing.visible = false;
      heroRig.chevron.visible = false;
      heroRig.powerSprite.visible = false;
      heroRig.nameTag.visible = false;
      heroRig.root.rotation.y = propsRef.current.isRtl ? 0.26 : -0.26;
      heroAnchor.add(heroRig.root);
    };

    rebuildHero();
    rebuildSignalRef.current = rebuildHero;

    if (!isLite) {
      renderer.compile(scene, camera);
    }

    // Dynamic Framing State (smoothly damped so switching AR/EN glides smoothly)
    let camX = propsRef.current.isRtl ? 1.55 : -1.55;
    let lookX = propsRef.current.isRtl ? 1.32 : -1.32;
    let lastTime = performance.now();
    let elapsed = 0;
    let frameId = 0;
    let disposed = false;

    const handleResize = () => {
      if (disposed || !container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      // Position player opposite the navigation rail so text & buttons are never occluded
      const rtl = propsRef.current.isRtl;
      // Camera looks slightly toward the side where menus sit, placing hero player on the open flank
      const targetCamX = rtl ? 1.48 : -1.48;
      const targetLookX = rtl ? 1.24 : -1.24;
      camX = THREE.MathUtils.damp(camX, targetCamX, 4.5, dt);
      lookX = THREE.MathUtils.damp(lookX, targetLookX, 4.5, dt);

      const driftX = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.34) * 0.22;
      const driftY = prefersReducedMotion ? 0 : Math.cos(elapsed * 0.48) * 0.05;
      camera.position.set(camX + driftX, 1.38 + driftY, 5.15);
      camera.lookAt(lookX, 1.02, -1.2);

      // Update Hero Athlete Pose (confident athletic match-ready stance)
      if (heroRig) {
        const targetYaw = rtl ? 0.26 : -0.26;
        heroRig.root.rotation.y = THREE.MathUtils.damp(heroRig.root.rotation.y, targetYaw, 5, dt);

        const breath = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.9);
        const sway = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.85);
        heroRig.torso.rotation.x = 0.04 + breath * 0.018;
        heroRig.torso.rotation.y = sway * 0.035;
        heroRig.head.rotation.y = -targetYaw * 0.55 + sway * 0.04;
        heroRig.head.rotation.x = -0.02 + breath * 0.015;

        // Confident ready stance with slight knee flex & right foot near ball
        heroRig.leftLeg.rotation.x = -0.08;
        heroRig.leftShin.rotation.x = 0.14;
        heroRig.rightLeg.rotation.x = 0.14;
        heroRig.rightShin.rotation.x = 0.18;
        heroRig.leftArm.rotation.x = 0.16;
        heroRig.leftArm.rotation.z = 0.14;
        heroRig.leftForearm.rotation.x = -0.35;
        heroRig.rightArm.rotation.x = -0.14;
        heroRig.rightArm.rotation.z = -0.15;
        heroRig.rightForearm.rotation.x = -0.48;

        const grounding = solveFootIKAndGrounding({
          basePelvisY: -0.02,
          leftThighRotX: heroRig.leftLeg.rotation.x,
          leftKneeRotX: heroRig.leftShin.rotation.x,
          rightThighRotX: heroRig.rightLeg.rotation.x,
          rightKneeRotX: heroRig.rightShin.rotation.x,
          totalHeightScale: heroRig.totalHeightScale,
          legLengthMult: heroRig.legLengthMult,
        });
        heroRig.body.position.y = grounding.pelvisYOffset;

        updateFacialExpressionAndEyeTracking(heroRig, {
          expression: 'FOCUSED',
          lookTargetX: camX,
          lookTargetY: 1.38,
          lookTargetZ: 5.15,
          playerX: 0,
          playerZ: 0,
          playerYaw: heroRig.root.rotation.y,
          clockSec: elapsed,
          lod: 'HIGH',
        });

        applyDynamicClothingPhysics(heroRig, {
          localFwdSpeed: 0.45 + Math.abs(sway) * 0.4,
          localRightSpeed: sway * 0.35,
          leanPitch: 0.04,
          stridePhase: elapsed * 1.4,
          lod: 'HIGH',
        });
      }

      // Gentle crowd ambiance wave (only updates every frame smoothly on standard tiers)
      if (crowdCount > 0) {
        for (let i = 0; i < crowdCount; i++) {
          const c = crowdCoords[i];
          const hop = prefersReducedMotion ? 0 : Math.max(0, Math.sin(elapsed * 2.1 + c.phase)) * 0.12;
          _dummy.position.set(c.x, c.y + hop, c.z);
          _dummy.scale.setScalar(c.scale);
          _dummy.updateMatrix();
          crowdMesh.setMatrixAt(i, _dummy.matrix);
        }
        crowdMesh.instanceMatrix.needsUpdate = true;
      }

      if (!prefersReducedMotion && !isLite) {
        ledTex.offset.x = (ledTex.offset.x + dt * 0.045) % 1;
        ballMesh.rotation.y += dt * 0.12;
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) return;
      if (isSoftwareGl) afterDraw(tick);
      else if (lowPower) frameId = window.setTimeout(tick, 55);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      pitchTex.dispose();
      ledTex.dispose();
      shadowTex.dispose();
      ballTex.map.dispose();
      ballTex.bumpMap.dispose();
      ballTex.roughnessMap.dispose();
      envRT?.dispose();
      renderer.dispose();
      rebuildSignalRef.current = null;
    };
  }, [lowPower]);

  // Rebuild realistic player & kit smoothly whenever active player or customized kit changes
  useEffect(() => {
    rebuildSignalRef.current?.();
  }, [
    heroPlayer.id,
    kit.primary,
    kit.secondary,
    kit.shorts,
    kit.socks,
    kit.accent,
    customCharacters,
  ]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#060d18] pointer-events-none select-none">
      {/* Fallback stadium visual shown behind or when WebGL context is unavailable */}
      <img
        src={heroFallbackBg}
        alt="Stadium Pitch"
        referrerPolicy="no-referrer"
        className={`w-full h-full object-cover object-center transition-opacity duration-500 ${
          contextLost ? 'opacity-45' : 'opacity-0'
        }`}
      />
      <div
        ref={mountRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-500 ${
          contextLost ? 'opacity-0' : 'opacity-100'
        }`}
      />
      {/* Balanced directional contrast scrim keeping hero athlete vivid while keeping navigation crystal legible */}
      <div
        className="absolute inset-0"
        style={{
          background: isRtl
            ? 'linear-gradient(270deg, rgba(6, 13, 24, 0.90) 0%, rgba(6, 13, 24, 0.62) 48%, rgba(6, 13, 24, 0.14) 100%)'
            : 'linear-gradient(90deg, rgba(6, 13, 24, 0.90) 0%, rgba(6, 13, 24, 0.62) 48%, rgba(6, 13, 24, 0.14) 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(6, 13, 24, 0.76) 0%, rgba(6, 13, 24, 0.08) 28%, rgba(6, 13, 24, 0.15) 78%, rgba(6, 13, 24, 0.88) 100%)',
        }}
      />
    </div>
  );
}
