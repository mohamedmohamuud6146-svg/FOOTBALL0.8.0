import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { playCueSound } from '../engine/audio';
import { getAnimationMeta } from '../engine/catalog';
import { AnimationId, KitConfig } from '../engine/types';
import { evaluate3DAnimation } from '../engine3d/animations3d';
import {
  applyPoseToRig,
  create3DFootball,
  create3DGoal,
  createFootballerRig,
  detectSoftwareGl,
  disposeObject3D,
  FootballerRig,
  updateFootballerRigAppearance,
} from '../engine3d/rig3d';
import { createStadiumEnvironment, StadiumEnv } from '../engine3d/stadium3d';
import { CameraPreset3D, StadiumTheme3D } from '../engine3d/types3d';

export interface PlayerViewport3DProps {
  animationId: AnimationId;
  isGoalkeeper: boolean;
  kit: KitConfig;
  stadiumTheme: StadiumTheme3D;
  cameraPreset: CameraPreset3D;
  cameraTrigger: number;
  playing: boolean;
  speed: number;
  loop: boolean;
  flipX: boolean;
  showSkeleton: boolean;
  showGoal: boolean;
  showBall: boolean;
  soundEnabled: boolean;
  progressOverride: number | null;
  onProgress?: (progress: number, phaseLabel: string) => void;
}

const CAMERA_PRESETS: Record<CameraPreset3D, { pos: [number, number, number]; target: [number, number, number] }> = {
  broadcast: { pos: [4.85, 2.55, 4.35], target: [0, 1.0, 0.55] },
  side: { pos: [5.8, 1.45, 0.45], target: [0, 1.0, 0.45] },
  behind: { pos: [0.85, 2.05, -4.45], target: [0, 1.05, 1.2] },
  front: { pos: [-0.95, 1.75, 5.15], target: [0, 1.0, 0.1] },
  orbit: { pos: [4.6, 2.25, 4.6], target: [0, 1.0, 0.45] },
};

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

export function PlayerViewport3D({
  animationId,
  isGoalkeeper,
  kit,
  stadiumTheme,
  cameraPreset,
  cameraTrigger,
  playing,
  speed,
  loop,
  flipX,
  showSkeleton,
  showGoal,
  showBall,
  soundEnabled,
  progressOverride,
  onProgress,
}: PlayerViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    animationId,
    isGoalkeeper,
    kit,
    stadiumTheme,
    cameraPreset,
    playing,
    speed,
    loop,
    flipX,
    showSkeleton,
    showGoal,
    showBall,
    soundEnabled,
    progressOverride,
    onProgress,
  });
  stateRef.current = {
    animationId,
    isGoalkeeper,
    kit,
    stadiumTheme,
    cameraPreset,
    playing,
    speed,
    loop,
    flipX,
    showSkeleton,
    showGoal,
    showBall,
    soundEnabled,
    progressOverride,
    onProgress,
  };

  const progressRef = useRef(0);
  const firedEventsRef = useRef<Set<string>>(new Set());
  const rigRef = useRef<FootballerRig | null>(null);
  const stadiumRef = useRef<StadiumEnv | null>(null);
  const skeletonHelperRef = useRef<THREE.Group | null>(null);

  // Camera transition target state
  const camTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.broadcast.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.broadcast.target),
  });

  // Trigger smooth camera preset change
  useEffect(() => {
    const cfg = CAMERA_PRESETS[cameraPreset];
    camTransitionRef.current.pos.set(...cfg.pos);
    camTransitionRef.current.target.set(...cfg.target);
    camTransitionRef.current.active = true;
  }, [cameraPreset, cameraTrigger]);

  // Reset cycle on animation switch
  useEffect(() => {
    progressRef.current = 0;
    firedEventsRef.current.clear();
  }, [animationId]);

  // Update kit appearance cleanly without tearing down WebGL
  useEffect(() => {
    if (rigRef.current) {
      updateFootballerRigAppearance(rigRef.current, kit, isGoalkeeper);
    }
  }, [kit, isGoalkeeper]);

  // Update stadium lighting/turf theme cleanly
  useEffect(() => {
    if (stadiumRef.current) {
      stadiumRef.current.setTheme(stadiumTheme);
    }
  }, [stadiumTheme]);

  // Main WebGL initialization & render loop (mounts once)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.1, 160);
    camera.position.set(...CAMERA_PRESETS.broadcast.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.9;
    controls.maxDistance = 14;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(...CAMERA_PRESETS.broadcast.target);
    controls.update();

    controls.addEventListener('start', () => {
      camTransitionRef.current.active = false;
    });

    // Stadium environment
    const stadium = createStadiumEnvironment(scene, renderer, stateRef.current.stadiumTheme, isSoftwareGl);
    stadiumRef.current = stadium;

    // Footballer 3D Rig
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rig = createFootballerRig(stateRef.current.kit, stateRef.current.isGoalkeeper, maxAniso);
    rigRef.current = rig;
    scene.add(rig.root);

    // Subtle soft ground contact shadow disc beneath player
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(0,0,0,0.48)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 128, 128);
    }
    const contactShadowTex = new THREE.CanvasTexture(shadowCanvas);
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.4),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.72 })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.015;
    scene.add(contactShadow);

    // 3D Ball & Trail Spheres
    const ballGroup = create3DFootball(maxAniso);
    scene.add(ballGroup);

    const trailMeshes: THREE.Mesh[] = [];
    const trailGeo = new THREE.SphereGeometry(0.085, 10, 8);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        trailGeo,
        new THREE.MeshBasicMaterial({
          color: '#FACC15',
          transparent: true,
          opacity: 0.28 * (1 - i / 6),
          depthWrite: false,
        })
      );
      m.visible = false;
      scene.add(m);
      trailMeshes.push(m);
    }

    // 3D Goal
    const goal = create3DGoal(maxAniso);
    scene.add(goal.group);

    // Optional 3D Skeleton Inspector Markers
    const skelGroup = new THREE.Group();
    skeletonHelperRef.current = skelGroup;
    const jointNodes = [
      rig.pelvis,
      rig.spine,
      rig.chest,
      rig.neck,
      rig.head,
      rig.hipL,
      rig.kneeL,
      rig.ankleL,
      rig.hipR,
      rig.kneeR,
      rig.ankleR,
      rig.shoulderL,
      rig.elbowL,
      rig.wristL,
      rig.shoulderR,
      rig.elbowR,
      rig.wristR,
    ];
    const jointDotGeo = new THREE.SphereGeometry(0.036, 10, 8);
    const jointDotMat = new THREE.MeshBasicMaterial({ color: '#38BDF8', depthTest: false });
    const jointDots: THREE.Mesh[] = jointNodes.map(() => {
      const d = new THREE.Mesh(jointDotGeo, jointDotMat);
      d.renderOrder = 999;
      skelGroup.add(d);
      return d;
    });
    const boneLinePositions = new Float32Array(16 * 6);
    const boneLineGeo = new THREE.BufferGeometry();
    boneLineGeo.setAttribute('position', new THREE.BufferAttribute(boneLinePositions, 3));
    const boneLines = new THREE.LineSegments(
      boneLineGeo,
      new THREE.LineBasicMaterial({ color: '#22C55E', depthTest: false })
    );
    boneLines.renderOrder = 998;
    skelGroup.add(boneLines);
    scene.add(skelGroup);

    // 3D Turf & Impact Particle Pool (zero GC in loop)
    const particles: Particle3D[] = [];
    const maxP = 64;
    const pGeo = new THREE.BoxGeometry(0.045, 0.025, 0.045);
    const pMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    const pInst = new THREE.InstancedMesh(pGeo, pMat, maxP);
    pInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    pInst.frustumCulled = false;
    scene.add(pInst);

    const _dummy = new THREE.Object3D();
    const _vA = new THREE.Vector3();
    const _vB = new THREE.Vector3();

    const bonePairs: [number, number][] = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [0, 5],
      [5, 6],
      [6, 7],
      [0, 8],
      [8, 9],
      [9, 10],
      [2, 11],
      [11, 12],
      [12, 13],
      [2, 14],
      [14, 15],
      [15, 16],
    ];

    const resize = () => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    resize();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let lastTs = performance.now();
    let lastNotify = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const spawnBurst = (type: string, pos: [number, number, number], intensity: number, flipped: boolean) => {
      const px = flipped ? -pos[0] : pos[0];
      const py = Math.max(0.03, pos[1]);
      const pz = pos[2];
      const count = type === 'tackle' ? 18 : type === 'kick' || type === 'save' ? 12 : 6;
      for (let i = 0; i < count && particles.length < maxP; i++) {
        const col =
          type === 'tackle' || type === 'footstep'
            ? i % 2 === 0
              ? new THREE.Color('#22C55E')
              : new THREE.Color('#854D0E')
            : type === 'save'
            ? new THREE.Color('#38BDF8')
            : new THREE.Color('#FACC15');
        particles.push({
          x: px + (Math.random() - 0.5) * 0.16,
          y: py,
          z: pz + (Math.random() - 0.5) * 0.16,
          vx: (Math.random() - 0.5) * 3.2 * intensity,
          vy: (1.2 + Math.random() * 2.8) * intensity,
          vz: (Math.random() - 0.5) * 3.2 * intensity,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color: col,
        });
      }
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const st = stateRef.current;
      const meta = getAnimationMeta(st.animationId);
      const prevT = progressRef.current;

      if (st.progressOverride !== null) {
        progressRef.current = st.progressOverride;
      } else if (st.playing) {
        const nextT = prevT + (dt * st.speed) / meta.durationSec;
        if (nextT >= 1) {
          if (st.loop) {
            progressRef.current = nextT % 1;
            firedEventsRef.current.clear();
          } else {
            progressRef.current = 1;
          }
        } else {
          progressRef.current = nextT;
        }
      }

      const t = progressRef.current;
      const frame = evaluate3DAnimation(st.animationId, t);

      // Apply pose & optional flipX
      rig.root.scale.x = st.flipX ? -1 : 1;
      applyPoseToRig(rig, frame.pose, st.isGoalkeeper);

      // Contact shadow tracks pelvis horizontally
      const worldRootX = (st.flipX ? -1 : 1) * frame.pose.rootPos[0];
      contactShadow.position.set(worldRootX, 0.015, frame.pose.rootPos[2]);
      const heightScale = Math.max(0.45, 1 - Math.max(0, frame.pose.rootPos[1] - 0.96) * 0.5);
      contactShadow.scale.setScalar(heightScale);

      // 3D Ball & trail
      ballGroup.visible = st.showBall && frame.ball.visible;
      if (ballGroup.visible) {
        ballGroup.position.set(
          (st.flipX ? -1 : 1) * frame.ball.pos[0],
          frame.ball.pos[1],
          frame.ball.pos[2]
        );
        ballGroup.rotation.set(frame.ball.rot[0], frame.ball.rot[1], frame.ball.rot[2]);
      }

      for (let i = 0; i < trailMeshes.length; i++) {
        const tm = trailMeshes[i];
        if (ballGroup.visible && frame.ball.trail) {
          const prevFrame = evaluate3DAnimation(st.animationId, (t - (i + 1) * 0.016 + 1) % 1);
          tm.visible = prevFrame.ball.visible;
          tm.position.set(
            (st.flipX ? -1 : 1) * prevFrame.ball.pos[0],
            prevFrame.ball.pos[1],
            prevFrame.ball.pos[2]
          );
          tm.scale.setScalar(1 - i * 0.13);
        } else {
          tm.visible = false;
        }
      }

      // 3D Goal & deformable net
      goal.group.visible = st.showGoal && frame.goal.visible;
      if (goal.group.visible) {
        goal.group.position.set(frame.goal.pos[0], frame.goal.pos[1], frame.goal.pos[2]);
        goal.group.rotation.y = frame.goal.rotY;
        const hitLocal = frame.goal.impactLocal
          ? ([st.flipX ? -frame.goal.impactLocal[0] : frame.goal.impactLocal[0], frame.goal.impactLocal[1], frame.goal.impactLocal[2]] as [number, number, number])
          : undefined;
        goal.updateNet(frame.goal.impact ?? 0, hitLocal);
      }

      // Events (particles & procedural audio cues)
      if (st.playing && st.progressOverride === null) {
        for (const ev of frame.events) {
          const key = `${ev.type}_${ev.t.toFixed(2)}`;
          const crossed =
            (prevT <= ev.t && t >= ev.t) || (t < prevT && (ev.t >= prevT || ev.t <= t));
          if (crossed && !firedEventsRef.current.has(key)) {
            firedEventsRef.current.add(key);
            spawnBurst(ev.type, ev.pos, ev.intensity, st.flipX);
            if (st.soundEnabled) {
              playCueSound(ev.type, ev.intensity);
            }
          }
        }
      }

      // Update 3D particle pool
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 8.8 * dt;
        if (p.y < 0.02) {
          p.y = 0.02;
          p.vy *= -0.3;
        }
      }
      for (let i = 0; i < maxP; i++) {
        if (i < particles.length) {
          const p = particles[i];
          const s = 1 - p.life / p.maxLife;
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.scale.setScalar(s);
          _dummy.rotation.set(p.life * 6, p.life * 4, 0);
          _dummy.updateMatrix();
          pInst.setMatrixAt(i, _dummy.matrix);
          pInst.setColorAt(i, p.color);
        } else {
          _dummy.position.set(0, -100, 0);
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          pInst.setMatrixAt(i, _dummy.matrix);
        }
      }
      pInst.instanceMatrix.needsUpdate = true;
      if (pInst.instanceColor) pInst.instanceColor.needsUpdate = true;

      // Update 3D Skeleton overlay if active
      skelGroup.visible = st.showSkeleton;
      if (st.showSkeleton) {
        rig.root.updateMatrixWorld(true);
        for (let i = 0; i < jointNodes.length; i++) {
          jointNodes[i].getWorldPosition(_vA);
          jointDots[i].position.copy(_vA);
        }
        const posArr = boneLineGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < bonePairs.length; i++) {
          const [a, b] = bonePairs[i];
          jointNodes[a].getWorldPosition(_vA);
          jointNodes[b].getWorldPosition(_vB);
          posArr.setXYZ(i * 2, _vA.x, _vA.y, _vA.z);
          posArr.setXYZ(i * 2 + 1, _vB.x, _vB.y, _vB.z);
        }
        posArr.needsUpdate = true;
      }

      // Smooth damped camera preset transitions & optional 360 orbit
      if (st.cameraPreset === 'orbit') {
        controls.autoRotate = !isSoftwareGl;
        controls.autoRotateSpeed = 1.6;
      } else {
        controls.autoRotate = false;
      }
      if (camTransitionRef.current.active) {
        const lambda = 6.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, camTransitionRef.current.pos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camTransitionRef.current.pos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, camTransitionRef.current.pos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, camTransitionRef.current.target.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, camTransitionRef.current.target.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, camTransitionRef.current.target.z, lambda, dt);
        if (camera.position.distanceTo(camTransitionRef.current.pos) < 0.03) {
          camTransitionRef.current.active = false;
        }
      }

      stadium.update(dt);
      controls.update();
      renderer.render(scene, camera);

      if (st.onProgress && now - lastNotify > 50) {
        lastNotify = now;
        st.onProgress(t, frame.phaseLabel);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      stadium.dispose();
      disposeObject3D(rig.root);
      disposeObject3D(ballGroup);
      disposeObject3D(goal.group);
      contactShadowTex.dispose();
      contactShadow.geometry.dispose();
      (contactShadow.material as THREE.Material).dispose();
      trailGeo.dispose();
      jointDotGeo.dispose();
      jointDotMat.dispose();
      boneLineGeo.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090F16] text-slate-300 text-sm">
          تم إيقاف سياق WebGL مؤقتاً — أعد تحميل الصفحة إذا لم يتم الاستئناف تلقائياً.
        </div>
      )}
    </div>
  );
}
