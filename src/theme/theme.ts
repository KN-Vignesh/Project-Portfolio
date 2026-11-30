/**
 * Typed Design System & Theme Configuration for "The Garage" (Vignesh K N)
 * Mood: Old-money luxury meets hypercar engineering (leather, brass, dark wood, carbon fibre, lamplight, film grain).
 * Strict Palette Rule: No orange, blue, or red anywhere.
 */

export const GARAGE_COLORS = {
  garageBlack: '#070605',
  surface: '#121014',
  raised: '#1A161D',
  ivoryText: '#EDE6D8',
  muted: '#9A9384',
  gold: '#B8962E',
  uvAmethyst: '#5B2A86',
  lilacGlow: '#B79CFF',
  neonMarkerViolet: '#7B2FFF',
} as const;

export const GARAGE_FONTS = {
  display: "'Anton', 'Bebas Neue', sans-serif",
  serifItalic: "'Cormorant Garamond', Georgia, serif",
  mono: "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
  sans: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
} as const;

export const GARAGE_SPACING = {
  safeTop: 'env(safe-area-inset-top, 0px)',
  safeBottom: 'env(safe-area-inset-bottom, 0px)',
  safeLeft: 'env(safe-area-inset-left, 0px)',
  safeRight: 'env(safe-area-inset-right, 0px)',
  minTouchTarget: '44px',
  cornerRadius: '2px',
} as const;

export type QualityTier = 'high' | 'balanced' | 'lite';

export interface QualityConfig {
  tier: QualityTier;
  label: string;
  dpr: number;
  enableShadows: boolean;
  enablePostProcessing: boolean;
  enableWebGL: boolean;
  targetFps: number;
}

export const QUALITY_CONFIGS: Record<QualityTier, QualityConfig> = {
  high: {
    tier: 'high',
    label: 'HIGH',
    dpr: 2,
    enableShadows: true,
    enablePostProcessing: true,
    enableWebGL: true,
    targetFps: 60,
  },
  balanced: {
    tier: 'balanced',
    label: 'BALANCED',
    dpr: 1.5,
    enableShadows: false,
    enablePostProcessing: true,
    enableWebGL: true,
    targetFps: 45,
  },
  lite: {
    tier: 'lite',
    label: 'LITE',
    dpr: 1,
    enableShadows: false,
    enablePostProcessing: false,
    enableWebGL: false,
    targetFps: 30,
  },
};

export const theme = {
  colors: GARAGE_COLORS,
  fonts: GARAGE_FONTS,
  spacing: GARAGE_SPACING,
  quality: QUALITY_CONFIGS,
} as const;

export type GarageTheme = typeof theme;
