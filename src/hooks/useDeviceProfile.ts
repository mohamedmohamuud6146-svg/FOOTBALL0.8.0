import { useEffect, useState } from 'react';

export type DeviceKind = 'MOBILE' | 'TABLET' | 'DESKTOP';
export type DevicePerfTier = 'VERY_LOW' | 'SMOOTH' | 'BALANCED' | 'ULTRA';

export interface DeviceProfile {
  kind: DeviceKind;
  isTouch: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isLandscape: boolean;
  width: number;
  height: number;
  perfTier: DevicePerfTier;
  deviceMemoryGb: number;
  cpuCores: number;
}

export interface DeviceSignals {
  width: number;
  height: number;
  coarsePointer: boolean;
  noHover: boolean;
  touchPoints: number;
  ua: string;
  observedTouch?: boolean;
}

export function classifyDeviceProfile(sig: DeviceSignals): {
  kind: DeviceKind;
  isTouch: boolean;
  isLandscape: boolean;
} {
  const { width, height, coarsePointer, noHover, touchPoints, ua, observedTouch = false } = sig;
  const isLandscape = width >= height;
  const minDim = Math.min(width, height);
  const maxDim = Math.max(width, height);

  const uaMobile = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const uaTablet =
    /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
    (/Macintosh/i.test(ua) && touchPoints > 1);

  const isTouch = coarsePointer || noHover || touchPoints > 0 || uaMobile || uaTablet || observedTouch;

  let kind: DeviceKind = 'DESKTOP';
  if (uaMobile && !uaTablet) {
    kind = 'MOBILE';
  } else if (uaTablet) {
    kind = 'TABLET';
  } else if (isTouch && minDim < 600) {
    kind = 'MOBILE';
  } else if (isTouch && minDim <= 1024 && maxDim <= 1400) {
    kind = 'TABLET';
  } else if (width < 640) {
    kind = 'MOBILE';
  }

  return { kind, isTouch, isLandscape };
}

export function detectPerfTierFromSignals(input: {
  kind: DeviceKind;
  cpuCores: number;
  deviceMemoryGb: number;
  gpuRenderer: string;
  hasWebGl: boolean;
}): DevicePerfTier {
  const { kind, cpuCores, deviceMemoryGb, gpuRenderer, hasWebGl } = input;
  const isUltraWeakGpu =
    !hasWebGl ||
    /SwiftShader|llvmpipe|softpipe|Mali-4|Mali-T|Adreno\s*\(TM\)\s*[234]|PowerVR\s*SGX|GMA|Basic Render/i.test(gpuRenderer);
  const isWeakGpu =
    isUltraWeakGpu ||
    /Mali-G5|Adreno\s*\(TM\)\s*5|PowerVR|Intel\s*(HD|UHD)/i.test(gpuRenderer);
  const isStrongGpu =
    /RTX|RX\s*[6789]|Apple\s*M[1-4]|Apple\s*GPU|Adreno\s*\(TM\)\s*[78]|Xclipse|Mali-G71|Mali-G72|Immortalis/i.test(gpuRenderer);

  if (isUltraWeakGpu || deviceMemoryGb <= 2 || cpuCores <= 2) {
    return 'VERY_LOW';
  }
  if (isWeakGpu || deviceMemoryGb <= 4 || cpuCores <= 4) {
    return 'SMOOTH';
  }
  if ((isStrongGpu || (deviceMemoryGb >= 8 && cpuCores >= 8)) && kind !== 'MOBILE') {
    return 'ULTRA';
  }
  if (isStrongGpu && deviceMemoryGb >= 6) {
    return 'ULTRA';
  }
  return 'BALANCED';
}

function detectPerfTier(kind: DeviceKind): {
  perfTier: DevicePerfTier;
  deviceMemoryGb: number;
  cpuCores: number;
} {
  if (typeof navigator === 'undefined') {
    return { perfTier: 'BALANCED', deviceMemoryGb: 8, cpuCores: 8 };
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cpuCores = Math.max(1, nav.hardwareConcurrency ?? 4);
  const deviceMemoryGb = Math.max(1, nav.deviceMemory ?? (kind === 'DESKTOP' ? 8 : 4));

  let gpuRenderer = '';
  let hasWebGl = false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      hasWebGl = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      gpuRenderer = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    hasWebGl = false;
  }

  const perfTier = detectPerfTierFromSignals({
    kind,
    cpuCores,
    deviceMemoryGb,
    gpuRenderer,
    hasWebGl,
  });

  return { perfTier, deviceMemoryGb, cpuCores };
}

let cachedPerf: { perfTier: DevicePerfTier; deviceMemoryGb: number; cpuCores: number } | null = null;
let runtimeObservedTouch = false;

function detectDevice(): DeviceProfile {
  if (typeof window === 'undefined') {
    return {
      kind: 'DESKTOP',
      isTouch: false,
      isMobile: false,
      isTablet: false,
      isDesktop: true,
      isLandscape: true,
      width: 1280,
      height: 720,
      perfTier: 'BALANCED',
      deviceMemoryGb: 8,
      cpuCores: 8,
    };
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const noHover = window.matchMedia?.('(hover: none)').matches ?? false;
  const touchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints ?? 0 : 0;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';

  const { kind, isTouch, isLandscape } = classifyDeviceProfile({
    width,
    height,
    coarsePointer,
    noHover,
    touchPoints,
    ua,
    observedTouch: runtimeObservedTouch,
  });

  if (!cachedPerf) {
    cachedPerf = detectPerfTier(kind);
  }

  return {
    kind,
    isTouch,
    isMobile: kind === 'MOBILE',
    isTablet: kind === 'TABLET',
    isDesktop: kind === 'DESKTOP',
    isLandscape,
    width,
    height,
    perfTier: cachedPerf.perfTier,
    deviceMemoryGb: cachedPerf.deviceMemoryGb,
    cpuCores: cachedPerf.cpuCores,
  };
}

/**
 * Automatically detects whether the player is using a Mobile phone, Tablet, or Desktop PC,
 * preserving touch mode across high-DPI landscape phones/tablets and runtime touch events.
 */
export function useDeviceProfile(): DeviceProfile {
  const [profile, setProfile] = useState<DeviceProfile>(() => detectDevice());

  useEffect(() => {
    const update = () => setProfile(detectDevice());
    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !runtimeObservedTouch) {
        runtimeObservedTouch = true;
        update();
      }
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    const mq = window.matchMedia?.('(pointer: coarse)');
    mq?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.removeEventListener('pointerdown', onPointerDown);
      mq?.removeEventListener?.('change', update);
    };
  }, []);

  return profile;
}
