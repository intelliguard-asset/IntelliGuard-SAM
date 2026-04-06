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

export const StatusBanner = ({ status, onStatusChange }: StatusBannerProps) => {
  const theme = useTheme();

  const isStatusActive = status === "Active";

  const backgroundColor = isStatusActive
    ? theme.dark
      ? "#1b3320"
      : "#e8f5e9"
    : theme.dark
      ? "#3c1b1b"
      : "#ffebee";

  const iconColor = isStatusActive ? "#4caf50" : "#ef5350";
  const labelColor = isStatusActive ? "#81c784" : "#e57373";

  return (
    <Surface style={[styles.statusBanner, { backgroundColor }]} elevation={0}>
      <View style={styles.statusLeft}>
        <IconButton
          icon={isStatusActive ? "shield-check" : "alert-circle"}
          iconColor={iconColor}
          size={34}
        />
        <View>
          <Text variant="labelLarge" style={{ color: labelColor }}>
            Current Status
          </Text>
          <Text variant="headlineSmall" style={styles.statusText}>
            {status}
          </Text>
        </View>
      </View>

      <Button
        mode="contained"
        buttonColor={isStatusActive ? "#d32f2f" : "#2e7d32"}
        textColor="white"
        labelStyle={styles.buttonLabel}
        onPress={onStatusChange}
      >
        {isStatusActive ? "Report Stolen" : "Mark Active"}
      </Button>
    </Surface>
  );
};

const styles = StyleSheet.create({
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 15,
    borderRadius: 15,
    marginBottom: 20,
  },
  statusLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusText: {
    fontWeight: "bold",
    color: "#fff",
  },
  buttonLabel: {
    fontSize: 12,
    fontWeight: "bold",
  },
});
