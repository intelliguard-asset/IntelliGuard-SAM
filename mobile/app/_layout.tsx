import {
  IntelliGuardDarkTheme,
  IntelliGuardLightTheme,
  ThemeMode,
  ThemePreferenceContext,
} from "@/constants/theme";
import { registerUnauthorizedHandler } from "@/services/api.client";
import { clearUserCache } from "@/services/user.service";
import "react-native-gesture-handler";
import "react-native-reanimated";
import { Stack, usePathname, useRouter } from "expo-router";
import Head from "expo-router/head";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Platform, StyleSheet, useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { PaperProvider } from "react-native-paper";

export const unstable_settings = {
  initialRouteName: "index",
};

const ROUTE_TITLES: Record<string, string> = {
  "/": "Dashboard | IntelliGuard",
  "/assetPage": "Assets | IntelliGuard",
  "/employeePage": "Employees | IntelliGuard",
  "/login": "Sign In | IntelliGuard",
  "/asset/add": "Add Asset | IntelliGuard",
  "/asset/edit": "Edit Asset | IntelliGuard",
  "/employee/add": "Add Employee | IntelliGuard",
  "/employee/edit": "Edit Employee | IntelliGuard",
};

function getPageTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname.startsWith("/asset/")) return "Asset Details | IntelliGuard";
  if (pathname.startsWith("/employee/")) return "Employee Details | IntelliGuard";
  return "IntelliGuard";
}

const THEME_STORAGE_KEY = "ig_theme_mode";

export default function RootLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(() => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") {
        return saved;
      }
    }
    return "system";
  });

  const cycleMode = useCallback(() => {
    setMode((prev) => {
      const next: ThemeMode =
        prev === "system" ? "light" : prev === "light" ? "dark" : "system";
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      }
      return next;
    });
  }, []);

  const isDark =
    mode === "dark" || (mode === "system" && systemScheme !== "light");
  const activeTheme = isDark ? IntelliGuardDarkTheme : IntelliGuardLightTheme;
  const themePreference = useMemo(
    () => ({ mode, isDark, cycleMode }),
    [mode, isDark, cycleMode]
  );

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearUserCache();
      router.replace("/(auth)/login");
    });
    return () => registerUnauthorizedHandler(null);
  }, [router]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <Head>
        <title>{getPageTitle(pathname)}</title>
        {Platform.OS === "web" && (
          <link rel="preconnect" href="https://fonts.googleapis.com" />
        )}
        {Platform.OS === "web" && (
          <link
            rel="preconnect"
            href="https://fonts.gstatic.com"
            crossOrigin="anonymous"
          />
        )}
        {Platform.OS === "web" && (
          <link
            href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@400..700&family=Funnel+Sans:wght@400..600&family=DM+Mono:wght@400;500&display=swap"
            rel="stylesheet"
          />
        )}
        {Platform.OS === "web" && (
          <style>{`
            html, body { background-color: ${activeTheme.colors.background}; color: ${activeTheme.colors.onBackground}; font-family: "Funnel Sans", system-ui, sans-serif; }
            *:focus-visible { outline: 2px solid ${activeTheme.colors.primary}; outline-offset: 2px; }
            ::-webkit-scrollbar { width: 8px; height: 8px; }
            ::-webkit-scrollbar-track { background: ${activeTheme.colors.background}; }
            ::-webkit-scrollbar-thumb { background: ${activeTheme.colors.outlineVariant}; border-radius: 4px; }
            ::-webkit-scrollbar-thumb:hover { background: ${activeTheme.colors.outline}; }
          `}</style>
        )}
      </Head>
      <ThemePreferenceContext.Provider value={themePreference}>
        <PaperProvider theme={activeTheme}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(tabs)" />
          </Stack>
          <StatusBar style={isDark ? "light" : "dark"} />
        </PaperProvider>
      </ThemePreferenceContext.Provider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});