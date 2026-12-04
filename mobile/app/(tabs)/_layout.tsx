import Header from "@/components/Header";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { LAYOUT } from "@/constants/theme";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { useTheme } from "react-native-paper";

export default function TabLayout() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const hideBottomTabBar =
    Platform.OS === "web" && width >= LAYOUT.DESKTOP_BREAKPOINT;

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Header />

      <Tabs
        screenOptions={{
          tabBarActiveTintColor: theme.colors.primary,
          tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
          headerShown: false,
          tabBarStyle: hideBottomTabBar
            ? { display: "none" }
            : {
                backgroundColor: theme.colors.surface,
                borderTopColor: theme.colors.outlineVariant,
                borderTopWidth: StyleSheet.hairlineWidth,
              },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Dashboard",
            tabBarIcon: ({ color }) => (
              <IconSymbol size={26} name="house.fill" color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="assetPage"
          options={{
            title: "Assets",
            tabBarIcon: ({ color }) => (
              <IconSymbol size={26} name="list.bullet" color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="employeePage"
          options={{
            title: "Employees",
            tabBarIcon: ({ color }) => (
              <IconSymbol size={26} name="person.2.fill" color={color} />
            ),
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});