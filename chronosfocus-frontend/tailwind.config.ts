import type { Config } from "tailwindcss";
import { colors, typography, spacing, borderRadius, shadows } from "./design-tokens";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: {
          DEFAULT: colors.light.background.DEFAULT,
          secondary: colors.light.background.secondary,
          tertiary: colors.light.background.tertiary,
        },
        foreground: {
          DEFAULT: colors.light.foreground.DEFAULT,
          secondary: colors.light.foreground.secondary,
          tertiary: colors.light.foreground.tertiary,
        },
        primary: colors.light.primary,
        secondary: colors.light.secondary,
        neutral: colors.light.neutral,
        success: colors.light.functional.success,
        warning: colors.light.functional.warning,
        error: colors.light.functional.error,
        info: colors.light.functional.info,
      },
      fontFamily: {
        sans: [...typography.fontFamily.sans],
        mono: [...typography.fontFamily.mono],
      },
      fontSize: typography.fontSize,
      lineHeight: typography.lineHeight,
      letterSpacing: typography.letterSpacing,
      spacing: spacing,
      borderRadius: borderRadius,
      boxShadow: shadows,
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;

