import { logout } from "@/services/auth.service";
import { useRouter } from "expo-router";
import React from "react";
import { Alert, Image, Platform, StyleSheet, View } from "react-native";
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

/**
 * Global application bar displaying project branding and session logout action.
 */
const Header = ({ onLogout }: HeaderProps) => {
  const theme = useTheme();
  const router = useRouter();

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
      {/* Brand Icon */}
      <Image
        source={require("@/assets/images/intelliGuardLogoWithText.png")}
        style={styles.logo}
        resizeMode="contain"
      />

      {/* Brand Titles */}
      <View style={styles.textContainer}>
        <Text
          variant="titleMedium"
          style={[styles.mainTitle, { color: theme.colors.onSurface }]}
        >
          IntelliGuard SAM
        </Text>
        <Text
          variant="bodySmall"
          style={[styles.subTitle, { color: theme.colors.onSurfaceVariant }]}
        >
          Smart Asset Manager
        </Text>
      </View>

      {/* Logout Action */}
      <Appbar.Action
        icon="logout"
        iconColor={theme.colors.onSurface}
        onPress={handleLogoutPress}
        accessibilityLabel="Log out"
      />
    </Appbar.Header>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  logo: {
    width: 38,
    height: 38,
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
    justifyContent: "center",
  },
  mainTitle: {
    fontWeight: "bold",
    lineHeight: 20,
  },
  subTitle: {
    lineHeight: 14,
  },
});

export default Header;