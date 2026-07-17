/**
 * Smart Pen Companion — Design System
 *
 * A dark-themed, premium design system built around a
 * deep navy / indigo primary with vibrant teal accents.
 */

// ── Colour Palette ──────────────────────────────────────────────
export const Colors = {
  // Core
  background:       '#0d0f1e',
  backgroundLight:  '#151833',
  surface:          '#1c2044',
  surfaceLight:     '#252a56',

  // Accent
  accent:           '#00d4aa',
  accentLight:      '#33e0bf',
  accentDark:       '#00a885',

  // Gradients (pairs)
  gradientPrimary:  ['#1a1b4b', '#2d1b69'] as const,
  gradientAccent:   ['#00d4aa', '#00b4d8'] as const,
  gradientWarm:     ['#ff6b6b', '#ffa06b'] as const,
  gradientCool:     ['#667eea', '#764ba2'] as const,

  // Semantic
  success:          '#00e676',
  successDark:      '#00c853',
  warning:          '#ffab40',
  warningDark:      '#ff9100',
  error:            '#ff5252',
  errorDark:        '#ff1744',
  info:             '#40c4ff',

  // Status-specific
  connected:        '#00e676',
  scanning:         '#ffab40',
  connecting:       '#40c4ff',
  disconnected:     '#ff5252',

  // Text
  textPrimary:      '#ffffff',
  textSecondary:    'rgba(255,255,255,0.7)',
  textMuted:        'rgba(255,255,255,0.4)',

  // Glass
  glassBg:          'rgba(255,255,255,0.08)',
  glassBorder:      'rgba(255,255,255,0.12)',

  // Tab bar
  tabBarBg:         '#0d0f1e',
  tabBarBorder:     'rgba(255,255,255,0.06)',
  tabInactive:      'rgba(255,255,255,0.35)',
  tabActive:        '#00d4aa',
} as const;

// ── Typography ──────────────────────────────────────────────────
export const Typography = {
  hero:     { fontSize: 32, fontWeight: '800' as const, letterSpacing: -0.5 },
  heading:  { fontSize: 22, fontWeight: '700' as const, letterSpacing: -0.3 },
  subhead:  { fontSize: 18, fontWeight: '600' as const },
  body:     { fontSize: 16, fontWeight: '400' as const },
  bodyBold: { fontSize: 16, fontWeight: '600' as const },
  caption:  { fontSize: 13, fontWeight: '500' as const, letterSpacing: 0.4 },
  small:    { fontSize: 11, fontWeight: '500' as const, letterSpacing: 0.6 },
} as const;

// ── Spacing (4-px grid) ─────────────────────────────────────────
export const Spacing = {
  xxs: 2,
  xs:  4,
  sm:  8,
  md:  12,
  lg:  16,
  xl:  24,
  xxl: 32,
  xxxl: 48,
} as const;

// ── Border Radius ───────────────────────────────────────────────
export const Radius = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   24,
  pill: 999,
} as const;

// ── Shadows ─────────────────────────────────────────────────────
export const Shadows = {
  subtle: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  elevated: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  }),
} as const;

// ── Animation ───────────────────────────────────────────────────
export const Anim = {
  fast:     200,
  normal:   350,
  slow:     600,
  spring:   { tension: 80, friction: 8 },
  springGentle: { tension: 40, friction: 6 },
} as const;
