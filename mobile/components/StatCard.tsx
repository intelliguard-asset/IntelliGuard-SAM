import React from "react";
import { StyleSheet, View } from "react-native";
import { Avatar, Card, Text, useTheme } from "react-native-paper";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  iconColor?: string;
  bgColor?: string;
  onPress?: () => void;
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
          backgroundColor: theme.colors.elevation.level1,
          borderColor: theme.colors.outlineVariant,
        },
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
    marginBottom: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  content: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 18,
  },
  textSection: {
    flex: 1,
    marginRight: 12,
  },
  label: {
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  value: {
    fontWeight: "bold",
  },
  iconContainer: {
    borderRadius: 24,
  },
});

export default StatCard;