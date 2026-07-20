import { Platform } from 'react-native';

// PoolProof design language: editorial and quiet. Warm paper background,
// ink text, ONE accent (the logo teal), hairline separators, serif display
// headings. No emoji, no colored chips, no decoration that isn't information.
// Completed things dim; active things get the accent. That's the whole system.
export const colors = {
  paper: '#FAF9F6',
  card: '#FFFFFF',
  ink: '#1A1D1D',
  secondary: '#757B79',
  faint: '#B4B8B5',
  hairline: '#E9E7E1',
  accent: '#0E5B6A',
  accentSoft: '#EEF3F3',
  onAccent: '#FAFAF8',
} as const;

export const font = {
  // Display serif for headings (Georgia ships on iOS; Android falls back).
  serif: Platform.select({ ios: 'Georgia', default: 'serif' })!,
} as const;

export const type = {
  display: 34,
  title: 24,
  body: 16,
  small: 14,
  label: 12,
} as const;

export const touch = {
  // Crew screens are still built for gloves: generous targets, big text.
  target: 56,
  radius: 12,
} as const;

/** Faded opacity for completed/past rows (like a crossed-off list). */
export const DIM = 0.38;

/**
 * Hides the demo scaffolding (speech bubbles, banner, side switch) for
 * marketing screenshots. Flip back to false after the shoot.
 */
export const SCREENSHOT_MODE = false;
