import React, { createContext, useContext } from "react";
import { Platform } from "react-native";
import { configureFonts, MD3DarkTheme, MD3LightTheme } from "react-native-paper";

export type ThemeMode = "system" | "light" | "dark";

interface ThemePreferenceContextValue {
  mode: ThemeMode;
  isDark: boolean;
  cycleMode: () => void;
}

export const ThemePreferenceContext =
  createContext<ThemePreferenceContextValue>({
    mode: "system",
    isDark: true,
    cycleMode: () => {},
  });

export function useThemePreference() {
  return useContext(ThemePreferenceContext);
}

/**
 * Shared responsive layout widths and breakpoints for web & native.
 */
export const LAYOUT = {
  MAX_WIDTH: 1200,
  DETAIL_MAX_WIDTH: 960,
  FORM_MAX_WIDTH: 800,
  DESKTOP_BREAKPOINT: 768,
  WIDE_BREAKPOINT: 960,
} as const;

const WEB_DISPLAY_FONT = '"Funnel Display", system-ui, sans-serif';
const WEB_TEXT_FONT = '"Funnel Sans", system-ui, sans-serif';

const baseFonts = configureFonts({
  config: Platform.OS === "web" ? { fontFamily: WEB_TEXT_FONT } : {},
});

const fontConfig =
  Platform.OS === "web"
    ? {
        ...baseFonts,
        displayLarge: { ...baseFonts.displayLarge, fontFamily: WEB_DISPLAY_FONT },
        displayMedium: { ...baseFonts.displayMedium, fontFamily: WEB_DISPLAY_FONT },
        displaySmall: { ...baseFonts.displaySmall, fontFamily: WEB_DISPLAY_FONT },
        headlineLarge: { ...baseFonts.headlineLarge, fontFamily: WEB_DISPLAY_FONT },
        headlineMedium: { ...baseFonts.headlineMedium, fontFamily: WEB_DISPLAY_FONT },
        headlineSmall: { ...baseFonts.headlineSmall, fontFamily: WEB_DISPLAY_FONT },
        titleLarge: { ...baseFonts.titleLarge, fontFamily: WEB_DISPLAY_FONT },
      }
    : baseFonts;

/**
 * IntelliGuard Dark theme matching website/page.css inverted tokens (--p-inv-*).
 */
export const IntelliGuardDarkTheme = {
  ...MD3DarkTheme,
  roundness: 6,
  fonts: fontConfig,
  colors: {
    ...MD3DarkTheme.colors,
    primary: "#F7F9F8",
    onPrimary: "#022F35",
    primaryContainer: "#16525A",
    onPrimaryContainer: "#F7F9F8",
    secondary: "#C6D6D8",
    onSecondary: "#022F35",
    secondaryContainer: "#134B53",
    onSecondaryContainer: "#F7F9F8",
    tertiary: "#5EEAD4",
    onTertiary: "#022F35",
    tertiaryContainer: "#12474E",
    onTertiaryContainer: "#CCFBF1",
    background: "#022F35",
    onBackground: "#F7F9F8",
    surface: "#0E4047",
    onSurface: "#F7F9F8",
    surfaceVariant: "#134B53",
    onSurfaceVariant: "#C6D6D8",
    outline: "#3A6E75",
    outlineVariant: "#1E555D",
    error: "#F87171",
    onError: "#450A0A",
    errorContainer: "#5C1919",
    onErrorContainer: "#FECACA",
    elevation: {
      level0: "transparent",
      level1: "#0E4047",
      level2: "#12474F",
      level3: "#164F57",
      level4: "#19565F",
      level5: "#1D5D67",
    },
  },
};

/**
 * IntelliGuard Light theme matching website/page.css tokens (--p-bg / --p-ink).
 */
export const IntelliGuardLightTheme = {
  ...MD3LightTheme,
  roundness: 6,
  fonts: fontConfig,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#022F35",
    onPrimary: "#F7F9F8",
    primaryContainer: "#EBF0EE",
    onPrimaryContainer: "#022F35",
    secondary: "#174C54",
    onSecondary: "#F7F9F8",
    secondaryContainer: "#EBF0EE",
    onSecondaryContainer: "#022F35",
    tertiary: "#0E7490",
    onTertiary: "#FFFFFF",
    tertiaryContainer: "#E0F2FE",
    onTertiaryContainer: "#0C4A6E",
    background: "#F7F9F8",
    onBackground: "#022F35",
    surface: "#FFFFFF",
    onSurface: "#022F35",
    surfaceVariant: "#EBF0EE",
    onSurfaceVariant: "#174C54",
    outline: "#8AA5A8",
    outlineVariant: "#D5E0DE",
    error: "#DC2626",
    onError: "#FFFFFF",
    errorContainer: "#FEE2E2",
    onErrorContainer: "#991B1B",
    elevation: {
      level0: "transparent",
      level1: "#FFFFFF",
      level2: "#F2F6F5",
      level3: "#EBF0EE",
      level4: "#E4ECEA",
      level5: "#DDE7E4",
    },
  },
};

export const IntelliGuardTheme = IntelliGuardDarkTheme;
