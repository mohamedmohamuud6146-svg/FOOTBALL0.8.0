import * as THREE from 'three';

export type CameraPreset3D = 'broadcast' | 'side' | 'front' | 'behind' | 'orbit';

export type StadiumTheme3D = 'night' | 'day' | 'rain' | 'studio';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface Pose3D {
  rootPos: [number, number, number]; // x, y, z in meters (ground is y = 0, normal pelvis y ~ 0.96m)
  rootRot: [number, number, number]; // Euler XYZ in radians
  spine: [number, number, number];
  chest: [number, number, number];
  neck: [number, number, number];
  head: [number, number, number];
  hipL: [number, number, number];
  kneeL: [number, number, number];
  ankleL: [number, number, number];
  hipR: [number, number, number];
  kneeR: [number, number, number];
  ankleR: [number, number, number];
  shoulderL: [number, number, number];
  elbowL: [number, number, number];
  wristL: [number, number, number];
  shoulderR: [number, number, number];
  elbowR: [number, number, number];
  wristR: [number, number, number];
  showGloves?: boolean;
}

export interface Ball3DState {
  visible: boolean;
  pos: [number, number, number]; // world meters, ball radius = 0.11m
  rot: [number, number, number];
  trail?: boolean;
  power?: number;
}

export interface Goal3DState {
  visible: boolean;
  pos: [number, number, number];
  rotY: number;
  impact?: number; // 0..1 ripple
  impactLocal?: [number, number, number];
}

export interface Evaluated3DFrame {
  pose: Pose3D;
  ball: Ball3DState;
  goal: Goal3DState;
  phaseLabel: string;
  events: {
    t: number;
    type: 'kick' | 'pass' | 'save' | 'catch' | 'tackle' | 'footstep' | 'net';
    intensity: number;
    pos: [number, number, number];
  }[];
}

export interface FootballerRig {
  root: THREE.Group; // outer world anchor
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  hairGroup: THREE.Group;
  hipL: THREE.Group;
  kneeL: THREE.Group;
  ankleL: THREE.Group;
  hipR: THREE.Group;
  kneeR: THREE.Group;
  ankleR: THREE.Group;
  shoulderL: THREE.Group;
  elbowL: THREE.Group;
  wristL: THREE.Group;
  gloveL: THREE.Group;
  handL: THREE.Group;
  shoulderR: THREE.Group;
  elbowR: THREE.Group;
  wristR: THREE.Group;
  gloveR: THREE.Group;
  handR: THREE.Group;
  // Mutable materials for live kit customization without recreating WebGL scene
  materials: {
    jersey: THREE.MeshStandardMaterial;
    jerseyAccent: THREE.MeshStandardMaterial;
    shorts: THREE.MeshStandardMaterial;
    socks: THREE.MeshStandardMaterial;
    skin: THREE.MeshStandardMaterial;
    hair: THREE.MeshStandardMaterial;
    boots: THREE.MeshStandardMaterial;
    gloves: THREE.MeshStandardMaterial;
  };
  jerseyTexture: THREE.CanvasTexture;
}
