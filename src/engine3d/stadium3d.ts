import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { StadiumTheme3D } from './types3d';

export interface StadiumEnv {
  group: THREE.Group;
  setTheme: (theme: StadiumTheme3D) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

function createPitchTurfTexture(maxAnisotropy: number, theme: StadiumTheme3D): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  if (ctx) {
    // Mowed pitch alternating turf stripes
    const stripes = 14;
    const stripeW = c.width / stripes;
    for (let i = 0; i < stripes; i++) {
      const even = i % 2 === 0;
      if (theme === 'day') {
        ctx.fillStyle = even ? '#1F7A42' : '#186435';
      } else if (theme === 'rain') {
        ctx.fillStyle = even ? '#12402F' : '#0E3326';
      } else {
        ctx.fillStyle = even ? '#175935' : '#12482B';
      }
      ctx.fillRect(i * stripeW, 0, stripeW + 1, c.height);
    }

    // Fine grass grain micro-variation
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 4500; i++) {
      const gx = (i * 197) % 1024;
      const gy = (i * 331) % 1024;
      ctx.fillRect(gx, gy, 2, 3);
    }

    // Crisp chalk pitch markings (penalty box, 6-yard box, spot, center line)
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.82)';
    ctx.lineWidth = 6;
    // Touchlines outer perimeter
    ctx.strokeRect(48, 48, 928, 928);
    // Halfway line
    ctx.beginPath();
    ctx.moveTo(48, 512);
    ctx.lineTo(976, 512);
    ctx.stroke();
    // Center circle
    ctx.beginPath();
    ctx.arc(512, 512, 110, 0, Math.PI * 2);
    ctx.stroke();

    // Top penalty area (where goal sits around +Z)
    ctx.strokeRect(272, 740, 480, 236);
    ctx.strokeRect(392, 896, 240, 80);
    ctx.beginPath();
    ctx.arc(512, 835, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createStadiumEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  initialTheme: StadiumTheme3D,
  isSoftwareGl: boolean
): StadiumEnv {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  // Studio IBL reflections via RoomEnvironment
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const group = new THREE.Group();
  group.name = 'StadiumEnvironment';
  scene.add(group);

  // 1. Main Turf Field
  let turfTex = createPitchTurfTexture(maxAniso, initialTheme);
  const turfMat = new THREE.MeshStandardMaterial({
    map: turfTex,
    roughness: initialTheme === 'rain' ? 0.36 : 0.86,
    metalness: initialTheme === 'rain' ? 0.14 : 0.02,
  });
  const pitchMesh = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), turfMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0;
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);

  // Outer stadium apron extending into fog (prevents floating island look)
  const apronMat = new THREE.MeshStandardMaterial({ color: '#0B1622', roughness: 0.92, metalness: 0.04 });
  const apron = new THREE.Mesh(new THREE.RingGeometry(27.5, 110, 48), apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.02;
  apron.receiveShadow = true;
  group.add(apron);

  // 2. Perimeter LED Advertising Boards & Distant Tiered Stadium Stands
  const stadiumProps = new THREE.Group();
  group.add(stadiumProps);

  const boardMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.45, metalness: 0.25 });
  const boardTrimMat = new THREE.MeshStandardMaterial({
    color: '#10B981',
    emissive: '#059669',
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });

  const boardPlacements: { x: number; z: number; ry: number; len: number }[] = [
    { x: 0, z: 22, ry: 0, len: 38 },
    { x: 0, z: -22, ry: 0, len: 38 },
    { x: -20, z: 0, ry: Math.PI / 2, len: 42 },
    { x: 20, z: 0, ry: Math.PI / 2, len: 42 },
  ];
  for (const bp of boardPlacements) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(bp.len, 0.95, 0.22), boardMat);
    board.position.set(bp.x, 0.475, bp.z);
    board.rotation.y = bp.ry;
    stadiumProps.add(board);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(bp.len * 0.98, 0.14, 0.24), boardTrimMat);
    stripe.position.set(bp.x, 0.78, bp.z);
    stripe.rotation.y = bp.ry;
    stadiumProps.add(stripe);
  }

  // Distant tiered stadium stands (low-poly ring silhouette fading into horizon fog)
  const standMat = new THREE.MeshStandardMaterial({ color: '#111C28', roughness: 0.85, metalness: 0.1 });
  const standRing = new THREE.Mesh(new THREE.CylinderGeometry(36, 26, 9, 40, 1, true), standMat);
  standRing.material.side = THREE.BackSide;
  standRing.position.y = 4.2;
  stadiumProps.add(standRing);

  // 4 Floodlight Towers
  const towerMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5, metalness: 0.65 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: '#FEF9C3',
    emissive: '#FEF08A',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (const [tx, tz] of [
    [-25, -24],
    [25, -24],
    [-25, 24],
    [25, 24],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 19, 10), towerMat);
    pole.position.set(tx, 9.5, tz);
    stadiumProps.add(pole);

    const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.4, 0.45), lampMat);
    head.position.set(tx, 18.8, tz);
    head.lookAt(0, 0, 0);
    stadiumProps.add(head);
  }

  // 3. Three-Point Stadium Lighting Rig
  const hemiLight = new THREE.HemisphereLight('#B8D8FF', '#1E3A2A', 0.78);
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFF7E6', 2.1);
  keyLight.position.set(9, 14, 7);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 40;
  const d = 10;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#93C5FD', 0.95);
  rimLight.position.set(-8, 7, -9);
  group.add(rimLight);

  // 4. 3D Rain Particles (visible in 'rain' mode)
  const rainCount = 450;
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 26;
    const ry = Math.random() * 14;
    const rz = (Math.random() - 0.5) * 26;
    rainPositions[i * 6 + 0] = rx;
    rainPositions[i * 6 + 1] = ry;
    rainPositions[i * 6 + 2] = rz;
    rainPositions[i * 6 + 3] = rx - 0.08;
    rainPositions[i * 6 + 4] = ry + 0.45;
    rainPositions[i * 6 + 5] = rz;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: '#BAE6FD', transparent: true, opacity: 0.38 });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = initialTheme === 'rain';
  group.add(rainLines);

  let currentTheme = initialTheme;

  const applyTheme = (theme: StadiumTheme3D) => {
    currentTheme = theme;
    const oldTex = turfTex;
    turfTex = createPitchTurfTexture(maxAniso, theme);
    turfMat.map = turfTex;
    turfMat.roughness = theme === 'rain' ? 0.34 : theme === 'studio' ? 0.72 : 0.86;
    turfMat.metalness = theme === 'rain' ? 0.16 : 0.02;
    turfMat.needsUpdate = true;
    oldTex.dispose();

    const isStudio = theme === 'studio';
    stadiumProps.visible = !isStudio;
    rainLines.visible = theme === 'rain';

    if (theme === 'day') {
      scene.background = new THREE.Color('#6BA4C8');
      scene.fog = new THREE.FogExp2('#6BA4C8', 0.016);
      hemiLight.color.set('#E0F2FE');
      hemiLight.groundColor.set('#1E4D2B');
      hemiLight.intensity = 1.05;
      keyLight.color.set('#FFFBEB');
      keyLight.intensity = 2.4;
      rimLight.intensity = 0.65;
    } else if (theme === 'rain') {
      scene.background = new THREE.Color('#0E1A26');
      scene.fog = new THREE.FogExp2('#0E1A26', 0.028);
      hemiLight.color.set('#93C5FD');
      hemiLight.groundColor.set('#0F2A1E');
      hemiLight.intensity = 0.82;
      keyLight.color.set('#E0F2FE');
      keyLight.intensity = 1.85;
      rimLight.intensity = 1.1;
    } else if (theme === 'studio') {
      scene.background = new THREE.Color('#0C131C');
      scene.fog = new THREE.FogExp2('#0C131C', 0.022);
      hemiLight.color.set('#CBD5E1');
      hemiLight.groundColor.set('#1E293B');
      hemiLight.intensity = 0.9;
      keyLight.color.set('#FFFBEB');
      keyLight.intensity = 2.2;
      rimLight.intensity = 1.15;
    } else {
      // night
      scene.background = new THREE.Color('#081018');
      scene.fog = new THREE.FogExp2('#081018', 0.02);
      hemiLight.color.set('#93C5FD');
      hemiLight.groundColor.set('#123020');
      hemiLight.intensity = 0.78;
      keyLight.color.set('#FFF7E6');
      keyLight.intensity = 2.25;
      rimLight.intensity = 1.05;
    }
  };

  applyTheme(initialTheme);

  const update = (dt: number) => {
    if (currentTheme === 'rain' && rainLines.visible) {
      const attr = rainGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < rainCount; i++) {
        let y = attr.getY(i * 2) - dt * 16;
        if (y < 0) y += 14;
        attr.setY(i * 2, y);
        attr.setY(i * 2 + 1, y + 0.45);
      }
      attr.needsUpdate = true;
    }
  };

  const dispose = () => {
    envTex.dispose();
    turfTex.dispose();
    rainGeo.dispose();
    rainMat.dispose();
    scene.remove(group);
  };

  return { group, setTheme: applyTheme, update, dispose };
}
