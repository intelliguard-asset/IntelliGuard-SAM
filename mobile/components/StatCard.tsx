import React from "react";
import { StyleSheet, View } from "react-native";
import { Avatar, Card, Text, useTheme } from "react-native-paper"; // Added useTheme

interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  iconColor: string;
  bgColor: string;
}

const StatCard = ({
  label,
  value,
  icon,
  iconColor,
  bgColor,
}: StatCardProps) => {
  const theme = useTheme(); // Pull the theme into the component

  return (
    <Card style={[styles.card, { backgroundColor: theme.colors.elevation.level1 }]}>
      <Card.Content style={styles.content}>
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
        <Avatar.Icon
          size={48}
          icon={icon}
          color={iconColor}
          /* We keep the bgColor passed from props, but you can also use theme colors here */
          style={[styles.iconContainer, { backgroundColor: bgColor }]}
        />
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 16,
  },
  content: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 20,
  },
  textSection: {
    flex: 1,
  },
  label: {
    marginBottom: 4,
  },
  value: {
    fontWeight: "bold",
  },
  iconContainer: {
    borderRadius: 24,
  },
});

export default StatCard;