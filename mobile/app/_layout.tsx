import { registerUnauthorizedHandler } from "@/services/api.client";
import { clearUserCache } from "@/services/user.service";
import "react-native-gesture-handler";
import "react-native-reanimated";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { StyleSheet } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { MD3DarkTheme, PaperProvider } from "react-native-paper";

export const unstable_settings = {
  initialRouteName: "index",
};

export default function RootLayout() {
  const router = useRouter();

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      clearUserCache();
      router.replace("/(auth)/login");
    });
    return () => registerUnauthorizedHandler(null);
  }, [router]);

  return (
    <GestureHandlerRootView style={styles.root}>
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