import Header from "@/components/Header";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { Colors } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Tabs } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const activeScheme = colorScheme === "dark" ? "dark" : "light";

  return (
    <View style={styles.container}>
      <Header />

      <Tabs
        screenOptions={{
          tabBarActiveTintColor: Colors[activeScheme].tint,
          headerShown: false,
          tabBarStyle: {
            backgroundColor: activeScheme === "dark" ? "#121212" : "#ffffff",
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Dashboard",
            tabBarIcon: ({ color }) => (
              <IconSymbol size={28} name="house.fill" color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="AssetList"
          options={{
            title: "Assets",
            tabBarIcon: ({ color }) => (
              <IconSymbol size={28} name="list.bullet" color={color} />
            ),
          }}
        />

        <Tabs.Screen
          name="AddAsset"
          options={{
            href: null,
            title: "Add New Asset",
            tabBarStyle: { display: "none" },
          }}
        />

        <Tabs.Screen
          name="asset/[id]"
          options={{
            href: null,
            title: "Asset Details",
            tabBarStyle: { display: "none" },
          }}
        />

        <Tabs.Screen
          name="asset/edit"
          options={{
            href: null,
            title: "Edit Asset",
            tabBarStyle: { display: "none" },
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