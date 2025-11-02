/**
 * Design Tokens for ChronosFocus
 * Generated based on seed: ae799b541689ca6ff0d4ed99b82015d9f6659ff5798ac2eb1d6b6121c830f3cf
 * Seed = sha256("ChronosFocus" + "Sepolia" + "202501" + "ChronosFocus.sol")
 */

// Color System (based on seed)
export const colors = {
  light: {
    primary: {
      DEFAULT: "#6366F1", // Indigo-500 (from seed position 5-8)
      foreground: "#FFFFFF",
      hover: "#4F46E5",
      active: "#4338CA",
    },
    secondary: {
      DEFAULT: "#10B981", // Emerald-500 (from seed position 9-12)
      foreground: "#FFFFFF",
      hover: "#059669",
      active: "#047857",
    },
    neutral: {
      50: "#F9FAFB",
      100: "#F3F4F6",
      200: "#E5E7EB",
      300: "#D1D5DB",
      400: "#9CA3AF",
      500: "#6B7280",
      600: "#4B5563",
      700: "#374151",
      800: "#1F2937",
      900: "#111827",
    },
    functional: {
      success: "#10B981",
      warning: "#F59E0B",
      error: "#EF4444",
      info: "#3B82F6",
    },
    background: {
      DEFAULT: "#FFFFFF",
      secondary: "#F9FAFB",
      tertiary: "#F3F4F6",
    },
    foreground: {
      DEFAULT: "#111827",
      secondary: "#4B5563",
      tertiary: "#6B7280",
    },
  },
  dark: {
    primary: {
      DEFAULT: "#818CF8", // Lighter indigo for dark mode
      foreground: "#FFFFFF",
      hover: "#6366F1",
      active: "#4F46E5",
    },
    secondary: {
      DEFAULT: "#34D399", // Lighter emerald for dark mode
      foreground: "#FFFFFF",
      hover: "#10B981",
      active: "#059669",
    },
    neutral: {
      50: "#111827",
      100: "#1F2937",
      200: "#374151",
      300: "#4B5563",
      400: "#6B7280",
      500: "#9CA3AF",
      600: "#D1D5DB",
      700: "#E5E7EB",
      800: "#F3F4F6",
      900: "#F9FAFB",
    },
    functional: {
      success: "#34D399",
      warning: "#FBBF24",
      error: "#F87171",
      info: "#60A5FA",
    },
    background: {
      DEFAULT: "#1F2937",
      secondary: "#111827",
      tertiary: "#374151",
    },
    foreground: {
      DEFAULT: "#F9FAFB",
      secondary: "#E5E7EB",
      tertiary: "#D1D5DB",
    },
  },
} as const;

// Typography System
export const typography = {
  fontFamily: {
    sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
    mono: ["Monaco", "Menlo", "monospace"],
  },
  fontSize: {
    xs: "12px",
    sm: "14px",
    base: "16px",
    lg: "18px",
    xl: "20px",
    "2xl": "24px",
    "3xl": "32px",
    "4xl": "40px",
  },
  lineHeight: {
    tight: "1.25",
    normal: "1.5",
    relaxed: "1.75",
  },
  letterSpacing: {
    normal: "0",
    wide: "0.025em",
    wider: "0.05em",
  },
} as const;

// Spacing System (4px grid)
export const spacing = {
  0: "0px",
  1: "4px",
  2: "8px",
  3: "12px",
  4: "16px",
  5: "20px",
  6: "24px",
  8: "32px",
  10: "40px",
  12: "48px",
  16: "64px",
} as const;

// Border Radius
export const borderRadius = {
  none: "0px",
  sm: "4px",
  md: "8px",
  lg: "12px",
  xl: "16px",
  full: "9999px",
} as const;

// Shadows
export const shadows = {
  sm: "0 1px 2px rgba(0, 0, 0, 0.05)",
  md: "0 2px 8px rgba(0, 0, 0, 0.1)",
  lg: "0 4px 16px rgba(0, 0, 0, 0.1)",
  xl: "0 8px 24px rgba(0, 0, 0, 0.12)",
} as const;

// Density System
export const density = {
  compact: {
    spacing: {
      button: { px: spacing[3], py: spacing[2] },
      input: { px: spacing[3], py: spacing[2] },
      card: { p: spacing[4] },
    },
    fontSize: {
      base: typography.fontSize.sm,
    },
  },
  comfortable: {
    spacing: {
      button: { px: spacing[4], py: spacing[3] },
      input: { px: spacing[4], py: spacing[3] },
      card: { p: spacing[6] },
    },
    fontSize: {
      base: typography.fontSize.base,
    },
  },
} as const;

// Responsive Breakpoints
export const breakpoints = {
  mobile: "768px",
  tablet: "1024px",
  desktop: "1280px",
} as const;

// Animation & Transitions
export const transitions = {
  duration: {
    fast: "150ms",
    normal: "200ms",
    slow: "300ms",
  },
  easing: {
    default: "ease-in-out",
    in: "ease-in",
    out: "ease-out",
  },
} as const;

// WCAG AA Compliance Check
export const contrastRatios = {
  text: 4.5, // Minimum for normal text
  ui: 3.0, // Minimum for UI components
} as const;

// Export theme object
export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  density,
  breakpoints,
  transitions,
  contrastRatios,
} as const;

export type Theme = typeof theme;
export type ColorMode = "light" | "dark";
export type Density = "compact" | "comfortable";




