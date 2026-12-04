import { LAYOUT, ThemeMode, useThemePreference } from "@/constants/theme";
import { logout } from "@/services/auth.service";
import { usePathname, useRouter } from "expo-router";
import React from "react";
import {
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Appbar, Text, useTheme } from "react-native-paper";

interface HeaderProps {
  onLogout?: () => void;
}

/**
 * Prompts the user with a confirmation dialog before terminating their session.
 * Uses native web window confirmation on web and mobile Alert dialog on iOS/Android.
 */
function promptLogoutConfirmation(onConfirm: () => void) {
  const confirmationMessage =
    "Are you sure you want to log out of IntelliGuard?";

  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.confirm(confirmationMessage)) {
      onConfirm();
    }
    return;
  }

  Alert.alert("Confirm Logout", confirmationMessage, [
    { text: "Cancel", style: "cancel" },
    {
      text: "Log Out",
      style: "destructive",
      onPress: onConfirm,
    },
  ]);
}

const NAV_ITEMS = [
  { label: "Dashboard", path: "/" },
  { label: "Assets", path: "/assetPage" },
  { label: "Employees", path: "/employeePage" },
] as const;

const THEME_MODE_META: Record<ThemeMode, { icon: string; label: string }> = {
  system: { icon: "theme-light-dark", label: "Theme: System" },
  light: { icon: "weather-sunny", label: "Theme: Light" },
  dark: { icon: "weather-night", label: "Theme: Dark" },
};

/**
 * Global application bar displaying project branding and session logout action.
 */
const Header = ({ onLogout }: HeaderProps) => {
  const theme = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const { mode, cycleMode } = useThemePreference();
  const themeMeta = THEME_MODE_META[mode];
  const isDesktopWeb =
    Platform.OS === "web" && width >= LAYOUT.DESKTOP_BREAKPOINT;

  /**
   * Clears persisted authentication tokens and redirects the user to the login screen.
   */
  const performLogout = async () => {
    try {
      if (onLogout) {
        onLogout();
      } else {
        await logout();
        router.replace("/(auth)/login");
      }
    } catch (err: unknown) {
      console.error("Logout failed:", err);
      router.replace("/(auth)/login");
    }
  };

  /**
   * Initiates the logout verification sequence.
   */
  const handleLogoutPress = () => {
    promptLogoutConfirmation(performLogout);
  };

  return (
    <Appbar.Header
      elevated={false}
      style={[
        styles.header,
        {
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.inner}>
        {/* Brand Icon & Titles */}
        <View style={styles.brand}>
          <Image
            source={require("@/assets/images/intelliGuardLogoWithText.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <View style={styles.textContainer}>
            <Text
              variant="titleMedium"
              style={[styles.mainTitle, { color: theme.colors.onSurface }]}
            >
              IntelliGuard SAM
            </Text>
            <Text
              variant="bodySmall"
              style={[
                styles.subTitle,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              Smart Asset Manager
            </Text>
          </View>
        </View>

        {/* Desktop Web Inline Navigation (preserves tab order) */}
        {isDesktopWeb && (
          <View style={styles.navRow} accessibilityRole="tablist">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.path === "/"
                  ? pathname === "/" || pathname === "/index"
                  : pathname.startsWith(item.path);

              return (
                <Pressable
                  key={item.path}
                  onPress={() => router.navigate(item.path)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  style={(state) => {
                    const hovered =
                      "hovered" in state && Boolean(state.hovered);
                    return [
                      styles.navItem,
                      isActive && {
                        backgroundColor: theme.colors.primaryContainer,
                        borderColor: theme.colors.outline,
                      },
                      !isActive &&
                        hovered && {
                          backgroundColor: theme.colors.surfaceVariant,
                        },
                      state.pressed && { opacity: 0.85 },
                    ];
                  }}
                >
                  <Text
                    variant="labelLarge"
                    style={{
                      color: isActive
                        ? theme.colors.primary
                        : theme.colors.onSurfaceVariant,
                      fontWeight: isActive ? "700" : "500",
                    }}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Theme Mode & Logout Actions */}
        <View style={styles.actions}>
          <Appbar.Action
            icon={themeMeta.icon}
            iconColor={theme.colors.onSurfaceVariant}
            onPress={cycleMode}
            accessibilityLabel={themeMeta.label}
          />
          <Appbar.Action
            icon="logout"
            iconColor={theme.colors.onSurfaceVariant}
            onPress={handleLogoutPress}
            accessibilityLabel="Log out"
          />
        </View>
      </View>
    </Appbar.Header>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
    justifyContent: "center",
  },
  inner: {
    width: "100%",
    maxWidth: LAYOUT.MAX_WIDTH,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    gap: 16,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  logo: {
    width: 36,
    height: 36,
    marginRight: 10,
  },
  textContainer: {
    justifyContent: "center",
  },
  mainTitle: {
    fontWeight: "700",
    lineHeight: 20,
  },
  subTitle: {
    lineHeight: 14,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  navItem: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "transparent",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
  },
});

export default Header;