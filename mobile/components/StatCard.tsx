import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { Avatar, Card, Text, useTheme } from "react-native-paper";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  iconColor?: string;
  bgColor?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Key performance indicator (KPI) metric card displaying a numeric stat,
 * contextual label, and icon avatar.
 */
const StatCard = ({
  label,
  value,
  icon,
  iconColor,
  bgColor,
  onPress,
  style,
}: StatCardProps) => {
  const theme = useTheme();

  // Resolve palette defaults based on active system theme
  const resolvedIconColor = iconColor ?? theme.colors.primary;
  const resolvedBgColor =
    bgColor ??
    (theme.dark ? "rgba(255, 255, 255, 0.08)" : theme.colors.surfaceVariant);

  return (
    <Card
      mode="elevated"
      elevation={1}
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
        },
        style,
      ]}
    >
      <Card.Content style={styles.content}>
        {/* Metric Label and Numerical Value */}
        <View style={styles.textSection}>
          <Text
            variant="labelMedium"
            style={[styles.label, { color: theme.colors.onSurfaceVariant }]}
          >
            {label}
          </Text>
          <Text
            variant="displaySmall"
            style={[styles.value, { color: theme.colors.onSurface }]}
          >
            {value}
          </Text>
        </View>

        {/* Accented Category Icon Avatar */}
        <Avatar.Icon
          size={48}
          icon={icon}
          color={resolvedIconColor}
          style={[styles.iconContainer, { backgroundColor: resolvedBgColor }]}
        />
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  content: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 20,
    paddingHorizontal: 18,
  },
  textSection: {
    flex: 1,
    marginRight: 12,
  },
  label: {
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  value: {
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
  },
  iconContainer: {
    borderRadius: 12,
  },
});

export default StatCard;