import StatCard from "@/components/StatCard";
import { MOCK_ASSETS } from "@/constants/MockData";
import { useMemo } from "react";
import { ScrollView, StyleSheet } from "react-native";
import { Text, useTheme } from "react-native-paper";

export default function DashboardScreen() {
  const theme = useTheme();

  const { totalCount, activeCount, stolenCount } = useMemo(() => {
    return {
      totalCount: MOCK_ASSETS.length,
      activeCount: MOCK_ASSETS.filter((a) => a.status === "Active").length,
      stolenCount: MOCK_ASSETS.filter((a) => a.status === "Stolen").length,
    };
  }, []);

  // Theme-aware pastel/glow backgrounds for stat cards
  const isDark = theme.dark;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <Text
        variant="headlineMedium"
        style={[styles.title, { color: theme.colors.onBackground }]}
      >
        Dashboard Overview
      </Text>
      <Text
        variant="bodyMedium"
        style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}
      >
        Monitor your asset inventory and security status
      </Text>

      <StatCard
        label="Total Assets"
        value={totalCount}
        icon="laptop"
        iconColor="#2563eb"
        bgColor={isDark ? "rgba(37, 99, 235, 0.18)" : "#eff6ff"}
      />

      <StatCard
        label="Active Devices"
        value={activeCount}
        icon="trending-up"
        iconColor="#16a34a"
        bgColor={isDark ? "rgba(22, 163, 74, 0.18)" : "#f0fdf4"}
      />

      <StatCard
        label="Stolen"
        value={stolenCount}
        icon="alert-outline"
        iconColor="#dc2626"
        bgColor={isDark ? "rgba(220, 38, 38, 0.18)" : "#fef2f2"}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  title: { fontWeight: "bold", marginTop: 10 },
  subtitle: { marginBottom: 24 },
});
