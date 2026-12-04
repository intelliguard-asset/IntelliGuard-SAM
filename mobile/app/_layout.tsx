import { registerUnauthorizedHandler } from "@/services/api.client";
import { clearUserCache } from "@/services/user.service";
import "react-native-gesture-handler";
import "react-native-reanimated";
import { Stack, usePathname, useRouter } from "expo-router";
import Head from "expo-router/head";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { MD3DarkTheme, PaperProvider } from "react-native-paper";

export const unstable_settings = {
  initialRouteName: "index",
};

const ROUTE_TITLES: Record<string, string> = {
  "/": "Dashboard — IntelliGuard",
  "/assetPage": "Assets — IntelliGuard",
  "/employeePage": "Employees — IntelliGuard",
  "/login": "Sign In — IntelliGuard",
  "/asset/add": "Add Asset — IntelliGuard",
  "/asset/edit": "Edit Asset — IntelliGuard",
  "/employee/add": "Add Employee — IntelliGuard",
  "/employee/edit": "Edit Employee — IntelliGuard",
};

function getPageTitle(pathname: string): string {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname.startsWith("/asset/")) return "Asset Details — IntelliGuard";
  if (pathname.startsWith("/employee/")) return "Employee Details — IntelliGuard";
  return "IntelliGuard";
}

export default function RootLayout() {
  const router = useRouter();
  const pathname = usePathname();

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
      </Head>
      <PaperProvider theme={MD3DarkTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
        </Stack>
        <StatusBar style="light" />
      </PaperProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});