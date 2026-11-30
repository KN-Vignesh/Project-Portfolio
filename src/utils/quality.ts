import { QualityTier } from '../theme/theme';

export interface DevicePerformanceReport {
  recommendedTier: QualityTier;
  isSoftwareGl: boolean;
  prefersReducedMotion: boolean;
  deviceMemoryGb: number;
  hardwareConcurrency: number;
  rendererString: string;
}

/**
 * Detects whether the current WebGL context is running on CPU software emulation
 * (SwiftShader, llvmpipe, Software Rasterizer) or if the user prefers reduced motion.
 */
export function detectDevicePerformance(): DevicePerformanceReport {
  if (typeof window === 'undefined') {
    return {
      recommendedTier: 'high',
      isSoftwareGl: false,
      prefersReducedMotion: false,
      deviceMemoryGb: 8,
      hardwareConcurrency: 8,
      rendererString: 'SSR',
    };
  }

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const nav = window.navigator as Navigator & { deviceMemory?: number };
  const deviceMemoryGb = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 8;
  const hardwareConcurrency = typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 4;

  let isSoftwareGl = false;
  let rendererString = 'Unknown GPU';

  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      return {
        recommendedTier: 'lite',
        isSoftwareGl: true,
        prefersReducedMotion,
        deviceMemoryGb,
        hardwareConcurrency,
        rendererString: 'No WebGL',
      };
    }

    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const rawRenderer = debugExt
      ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    rendererString = rawRenderer;
    isSoftwareGl = /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(rawRenderer);
  } catch {
    isSoftwareGl = false;
  }

  if (prefersReducedMotion) {
    return {
      recommendedTier: 'lite',
      isSoftwareGl,
      prefersReducedMotion,
      deviceMemoryGb,
      hardwareConcurrency,
      rendererString,
    };
  }

  if (isSoftwareGl || deviceMemoryGb <= 2 || hardwareConcurrency <= 2) {
    return {
      recommendedTier: 'balanced',
      isSoftwareGl,
      prefersReducedMotion,
      deviceMemoryGb,
      hardwareConcurrency,
      rendererString,
    };
  }

  if (deviceMemoryGb <= 4) {
    return {
      recommendedTier: 'balanced',
      isSoftwareGl,
      prefersReducedMotion,
      deviceMemoryGb,
      hardwareConcurrency,
      rendererString,
    };
  }

  return {
    recommendedTier: 'high',
    isSoftwareGl,
    prefersReducedMotion,
    deviceMemoryGb,
    hardwareConcurrency,
    rendererString,
  };
}
