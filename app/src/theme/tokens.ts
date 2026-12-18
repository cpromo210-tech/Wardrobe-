// Design tokens: the only place colours, type, spacing, radius and motion live.
// Components read from here. No hex codes or magic numbers in screens.
// Based on the approved Graphite system (Nov 2026): true black, graphite cards, one sand accent.

export const color = {
  bg: '#000000',
  card: '#131313',
  card2: '#1C1C1C',
  line: '#1F1F1F',
  line2: '#2E2E2E',
  text: '#F4F2EE',
  mid: '#8F8B84',
  // The web app's #55524D was 2.7:1 on black. This passes 4.5:1 on bg and card. Not for text on card2.
  dim: '#85817A',
  sand: '#DCC7A3',
  ink: '#16130E', // text on sand
  warn: '#E0A458',
  bad: '#E5675B',
  glass: 'rgba(28,28,28,0.72)', // tab bar fill under the blur
  scrim: 'rgba(0,0,0,0.6)', // behind sheets
  pill: '#F4F2EE', // active tab pill
  white: '#FFFFFF',
} as const;

export const font = {
  family: 'HankenGrotesk', // loaded in a later phase; system font until then
  weight: { regular: '400', medium: '500', semibold: '600', bold: '700' },
} as const;

// size / lineHeight pairs. Smallest is 12, inputs never below 16 (iPhone zoom).
export const type = {
  caption: { fontSize: 12, lineHeight: 16 },
  label: { fontSize: 13, lineHeight: 18 },
  body: { fontSize: 15, lineHeight: 22 },
  input: { fontSize: 16, lineHeight: 22 },
  title: { fontSize: 19, lineHeight: 24 },
  headline: { fontSize: 28, lineHeight: 34 },
  display: { fontSize: 36, lineHeight: 40 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;

export const radius = { sm: 10, md: 14, lg: 22, pill: 999 } as const;

export const size = { tap: 44, tabBar: 64, icon: 22, hairline: 1, tile: 160, swatch: 28, grabber: 36, blur: 40, readable: 300, swatchSm: 16, swatchMd: 20, swatchLg: 38, thumb: 64, strip: 96 } as const;

// Springs, not tweens. Values are Reanimated withSpring configs.
export const motion = {
  press: { damping: 20, stiffness: 400, mass: 0.6 }, // quick and firm for buttons
  sheet: { damping: 28, stiffness: 260, mass: 1 }, // settles without bounce
  pop: { damping: 14, stiffness: 220, mass: 0.8 }, // small playful overshoot
  pressScale: 0.97,
  fade: 180, // ms, opacity only. Used when reduced motion is on.
  toastMs: 4000, // how long a toast stays
  dismissVelocity: 800, // px/s flick that closes a sheet or toast
  dragClose: 120, // px drag that closes a sheet
  toastDrag: 40, // px drag that closes a toast
  toastRise: 24, // px a toast rises in from
  pulse: 700, // ms loading placeholder pulse
} as const;

export const tokens = { color, font, type, space, radius, size, motion };
export default tokens;
