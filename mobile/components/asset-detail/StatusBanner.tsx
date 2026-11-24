import { AssetStatusKind, resolveAssetStatusKind } from "@/utils/assetAdapter";
import React from "react";
import { StyleSheet, View } from "react-native";
import {
  Button,
  IconButton,
  Surface,
  Text,
  useTheme,
} from "react-native-paper";

interface StatusBannerProps {
  status: string;
  onStatusChange: () => void;
}

interface BannerThemeConfig {
  backgroundColor: string;
  borderColor: string;
  iconName: string;
  iconColor: string;
  labelColor: string;
  buttonColor: string;
  buttonText: string;
  buttonIcon: string;
  statusLabel: string;
}

/**
 * Returns color palettes, icons, and button actions corresponding to the asset status.
 */
function getStatusThemeConfig(
  kind: AssetStatusKind,
  isDark: boolean
): BannerThemeConfig {
  if (kind === "active") {
    return {
      backgroundColor: isDark ? "rgba(34, 197, 94, 0.16)" : "#dcfce7",
      borderColor: isDark ? "rgba(34, 197, 94, 0.3)" : "#86efac",
      iconName: "shield-check",
      iconColor: "#22c55e",
      labelColor: isDark ? "#86efac" : "#15803d",
      buttonColor: "#dc2626",
      buttonText: "Report Stolen",
      buttonIcon: "shield-alert",
      statusLabel: "Active",
    };
  }

  if (kind === "maintenance") {
    return {
      backgroundColor: isDark ? "rgba(245, 158, 11, 0.16)" : "#fef3c7",
      borderColor: isDark ? "rgba(245, 158, 11, 0.35)" : "#fcd34d",
      iconName: "wrench",
      iconColor: "#f59e0b",
      labelColor: isDark ? "#fcd34d" : "#b45309",
      buttonColor: "#dc2626",
      buttonText: "Report Stolen",
      buttonIcon: "shield-alert",
      statusLabel: "Maintenance",
    };
  }

  return {
    backgroundColor: isDark ? "rgba(239, 68, 68, 0.16)" : "#fee2e2",
    borderColor: isDark ? "rgba(239, 68, 68, 0.3)" : "#fca5a5",
    iconName: "alert-octagon",
    iconColor: "#ef4444",
    labelColor: isDark ? "#fca5a5" : "#b91c1c",
    buttonColor: "#16a34a",
    buttonText: "Mark Active",
    buttonIcon: "shield-check",
    statusLabel: "Stolen",
  };
}

/**
 * Prominent status alert banner indicating whether a device is currently
 * active, in maintenance, or reported stolen, with a direct action toggle button.
 */
export const StatusBanner = ({ status, onStatusChange }: StatusBannerProps) => {
  const theme = useTheme();

  const kind = resolveAssetStatusKind(status);
  const config = getStatusThemeConfig(kind, theme.dark);

  return (
    <Surface
      style={[
        styles.statusBanner,
        {
          backgroundColor: config.backgroundColor,
          borderColor: config.borderColor,
        },
      ]}
      elevation={0}
    >
      {/* Status Icon & Label Description */}
      <View style={styles.statusLeft}>
        <IconButton
          icon={config.iconName}
          iconColor={config.iconColor}
          size={32}
          style={styles.icon}
        />
        <View style={styles.textContainer}>
          <Text variant="labelMedium" style={{ color: config.labelColor }}>
            Current Status
          </Text>
          <Text
            variant="titleLarge"
            style={[styles.statusText, { color: theme.colors.onSurface }]}
            numberOfLines={1}
          >
            {config.statusLabel}
          </Text>
        </View>
      </View>

      {/* Immediate Status Transition Button */}
      <Button
        mode="contained"
        buttonColor={config.buttonColor}
        textColor="#ffffff"
        icon={config.buttonIcon}
        compact
        labelStyle={styles.buttonLabel}
        onPress={onStatusChange}
      >
        {config.buttonText}
      </Button>
    </Surface>
  );
};

const styles = StyleSheet.create({
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 20,
    gap: 8,
  },
  statusLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  icon: {
    margin: 0,
    marginRight: 8,
  },
  textContainer: {
    flexShrink: 1,
  },
  statusText: {
    fontWeight: "bold",
  },
  buttonLabel: {
    fontSize: 12,
    fontWeight: "bold",
    marginHorizontal: 4,
  },
});