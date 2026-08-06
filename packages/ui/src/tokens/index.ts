/**
 * Design token documentation / JS access.
 * CSS variables in styles/tokens.css remain the runtime source of truth.
 */

export const colorPrimitives = {
  ink: "var(--cc-ink)",
  inkSecondary: "var(--cc-ink-secondary)",
  inkMuted: "var(--cc-ink-muted)",
  canvas: "var(--cc-canvas)",
  surface: "var(--cc-surface)",
  surfaceMuted: "var(--cc-surface-muted)",
  line: "var(--cc-line)",
  brand: "var(--cc-brand)",
  brandHover: "var(--cc-brand-hover)",
  brandSubtle: "var(--cc-brand-subtle)",
  terracotta: "var(--cc-terracotta)",
  terracottaSubtle: "var(--cc-terracotta-subtle)",
  success: "var(--cc-success)",
  warning: "var(--cc-warning)",
  danger: "var(--cc-danger)",
  info: "var(--cc-info)",
  overlay: "var(--cc-overlay)",
  onBrand: "var(--cc-on-brand)",
} as const;

export const semanticColor = {
  bg: "var(--color-bg)",
  bgElevated: "var(--color-bg-elevated)",
  bgMuted: "var(--color-bg-muted)",
  fg: "var(--color-fg)",
  fgSecondary: "var(--color-fg-secondary)",
  fgMuted: "var(--color-fg-muted)",
  border: "var(--color-border)",
  borderStrong: "var(--color-border-strong)",
  brand: "var(--color-brand)",
  accent: "var(--color-accent)",
  success: "var(--color-success)",
  warning: "var(--color-warning)",
  danger: "var(--color-danger)",
  info: "var(--color-info)",
  focus: "var(--color-focus)",
  overlay: "var(--color-overlay)",
} as const;

export const space = {
  0: "var(--space-0)",
  1: "var(--space-1)",
  2: "var(--space-2)",
  3: "var(--space-3)",
  4: "var(--space-4)",
  5: "var(--space-5)",
  6: "var(--space-6)",
  8: "var(--space-8)",
  10: "var(--space-10)",
  12: "var(--space-12)",
  16: "var(--space-16)",
  20: "var(--space-20)",
  section: "var(--space-section)",
  pageX: "var(--space-page-x)",
  pageXMd: "var(--space-page-x-md)",
} as const;

export const typography = {
  fontSans: "var(--font-sans)",
  fontDisplay: "var(--font-display)",
  fontMono: "var(--font-mono)",
  size: {
    xs: "var(--text-xs)",
    sm: "var(--text-sm)",
    md: "var(--text-md)",
    lg: "var(--text-lg)",
    xl: "var(--text-xl)",
    "2xl": "var(--text-2xl)",
    "3xl": "var(--text-3xl)",
  },
  leading: {
    xs: "var(--leading-xs)",
    sm: "var(--leading-sm)",
    md: "var(--leading-md)",
    lg: "var(--leading-lg)",
    xl: "var(--leading-xl)",
    "2xl": "var(--leading-2xl)",
    "3xl": "var(--leading-3xl)",
  },
  weight: {
    regular: "var(--font-weight-regular)",
    medium: "var(--font-weight-medium)",
    semibold: "var(--font-weight-semibold)",
  },
} as const;

export const radius = {
  none: "var(--radius-none)",
  sm: "var(--radius-sm)",
  md: "var(--radius-md)",
  lg: "var(--radius-lg)",
  xl: "var(--radius-xl)",
  full: "var(--radius-full)",
  control: "var(--radius-control)",
} as const;

export const elevation = {
  0: "var(--elev-0)",
  1: "var(--elev-1)",
  2: "var(--elev-2)",
  3: "var(--elev-3)",
} as const;

export const shadows = {
  xs: "var(--shadow-xs)",
  sm: "var(--shadow-sm)",
  md: "var(--shadow-md)",
  lg: "var(--shadow-lg)",
} as const;

export const motion = {
  duration: {
    instant: "var(--duration-instant)",
    fast: "var(--duration-fast)",
    normal: "var(--duration-normal)",
    slow: "var(--duration-slow)",
  },
  easing: {
    standard: "var(--ease-standard)",
    emphasized: "var(--ease-emphasized)",
    enter: "var(--ease-enter)",
    exit: "var(--ease-exit)",
  },
} as const;

export const transitions = {
  colors: "var(--transition-colors)",
  transform: "var(--transition-transform)",
  opacity: "var(--transition-opacity)",
  shadow: "var(--transition-shadow)",
} as const;

export const zIndex = {
  base: "var(--z-base)",
  raised: "var(--z-raised)",
  sticky: "var(--z-sticky)",
  nav: "var(--z-nav)",
  fab: "var(--z-fab)",
  dropdown: "var(--z-dropdown)",
  overlay: "var(--z-overlay)",
  modal: "var(--z-modal)",
  toast: "var(--z-toast)",
  max: "var(--z-max)",
} as const;

export const breakpoints = {
  md: "768px",
  lg: "1024px",
  xl: "1440px",
} as const;

export const containers = {
  xs: "var(--container-xs)",
  sm: "var(--container-sm)",
  md: "var(--container-md)",
  lg: "var(--container-lg)",
  max: "var(--container-max)",
} as const;

export const grid = {
  columns: "var(--grid-columns)",
  columnsMd: "var(--grid-columns-md)",
  columnsLg: "var(--grid-columns-lg)",
  gutter: "var(--grid-gutter)",
  gutterMd: "var(--grid-gutter-md)",
} as const;

/** Icon stroke guidance (Constitution). */
export const iconGuidelines = {
  defaultSize: 24,
  inlineSize: 20,
  strokeWidth: 1.85,
  style: "rounded-line",
  library: "lucide-react",
} as const;
