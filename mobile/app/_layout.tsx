import { DarkTheme, ThemeProvider } from "@react-navigation/native";
import merge from "deepmerge";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  MD3DarkTheme,
  PaperProvider,
  adaptNavigationTheme,
} from "react-native-paper";
import "react-native-reanimated";

const { DarkTheme: PaperDarkTheme } = adaptNavigationTheme({
  reactNavigationDark: DarkTheme,
});

const CombinedTheme = merge(MD3DarkTheme, PaperDarkTheme);

export const unstable_settings = {
  anchor: "(tabs)",
};

export default function RootLayout() {
  return (
    <PaperProvider theme={CombinedTheme}>
      <ThemeProvider value={CombinedTheme as any}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" /> 
          <Stack.Screen name="(auth)/login" />
          <Stack.Screen name="(tabs)" />
        </Stack>
        <StatusBar style="light" />
      </ThemeProvider>
    </PaperProvider>
  );
}
