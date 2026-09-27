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
      ? "rgba(34, 197, 94, 0.16)"
      : "#e8f5e9"
    : theme.dark
      ? "rgba(239, 68, 68, 0.16)"
      : "#ffebee";

  const iconColor = isStatusActive ? "#22c55e" : "#ef4444";
  const labelColor = isStatusActive
    ? theme.dark
      ? "#86efac"
      : "#15803d"
    : theme.dark
      ? "#fca5a5"
      : "#b91c1c";

  return (
    <Surface style={[styles.statusBanner, { backgroundColor }]} elevation={0}>
      <View style={styles.statusLeft}>
        <IconButton
          icon={isStatusActive ? "shield-check" : "alert-circle"}
          iconColor={iconColor}
          size={32}
          style={styles.icon}
        />
        <View style={styles.textContainer}>
          <Text variant="labelMedium" style={{ color: labelColor }}>
            Current Status
          </Text>
          <Text
            variant="titleLarge"
            style={[styles.statusText, { color: theme.colors.onSurface }]}
            numberOfLines={1}
          >
            {status}
          </Text>
        </View>
      </View>

      <Button
        mode="contained"
        buttonColor={isStatusActive ? "#dc2626" : "#16a34a"}
        textColor="#ffffff"
        compact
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
    padding: 14,
    borderRadius: 14,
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
    marginHorizontal: 8,
  },
});
