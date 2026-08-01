// ── Clarity Brand Colors ──────────────────────────────────────
// Navy  #1B2B4B  — primary brand, headers, CTAs
// Mint  #4ECDC4  — accent, success states, shared indicators

export const colors = {
  // Navy scale (primary brand)
  primary: {
    50:  '#eef1f7',
    100: '#d5dce9',
    200: '#aab8d3',
    300: '#7f95bc',
    400: '#5471a6',
    500: '#2e5090',   // mid-navy
    600: '#1B2B4B',   // brand navy — main CTA color
    700: '#152238',
    800: '#0f1926',
    900: '#090f14',
  },
  // Mint scale (accent)
  accent: {
    50:  '#edfafa',
    100: '#d0f2f0',
    200: '#a1e5e1',
    300: '#71d8d1',
    400: '#4ECDC4',   // brand mint — active states, shared badges
    500: '#3ab8b0',
    600: '#2b9991',
    700: '#1f7a73',
    800: '#145c57',
    900: '#0a3e3b',
  },
  success: {
    500: '#22c55e',
    600: '#16a34a',
  },
  danger: {
    500: '#ef4444',
    600: '#dc2626',
  },
  warning: {
    500: '#f59e0b',
    600: '#d97706',
  },
  gray: {
    50:  '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827',
  },
} as const;

// Semantic aliases used throughout the app
export const brand = {
  navy: colors.primary[600],    // '#1B2B4B'
  mint: colors.accent[400],     // '#4ECDC4'
} as const;

export type ColorToken = keyof typeof colors;
