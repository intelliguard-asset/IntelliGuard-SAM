import StatCard from "@/components/StatCard";
import { LAYOUT } from "@/constants/theme";
import { fetchAssets } from "@/services/asset.service";
import { BackendAsset } from "@/types/api";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Button, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Metric summary configuration for dashboard cards.
 */
interface MetricCounts {
  total: number;
  active: number;
  stolen: number;
}

/**
 * Aggregates asset counts in a single pass to avoid multiple array filter iterations.
 */
function calculateDashboardMetrics(assets: BackendAsset[]): MetricCounts {
  const counts: MetricCounts = {
    total: 0,
    active: 0,
    stolen: 0,
  };

  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];

    counts.total = counts.total + 1;

    let statusText = "";
    if (asset.currentStatus) {
      statusText = asset.currentStatus;
    } else if (asset.status) {
      statusText = asset.status;
    }

    const status = statusText.toLowerCase();

    if (status === "active") {
      counts.active = counts.active + 1;
    } else if (status === "stolen") {
      counts.stolen = counts.stolen + 1;
    }
  }

  return counts;
}

/**
 * Visual styling rules for dashboard statistics cards.
 */
const CARD_CONFIGS = [
  {
    key: "total",
    label: "Total Assets",
    icon: "laptop",
    iconColor: "#174C54",
    bgLight: "#EBF0EE",
    bgDark: "rgba(198, 214, 216, 0.16)",
    getValue: (counts: MetricCounts) => counts.total,
  },
  {
    key: "active",
    label: "Active Devices",
    icon: "trending-up",
    iconColor: "#22C55E",
    bgLight: "#f0fdf4",
    bgDark: "rgba(34, 197, 94, 0.16)",
    getValue: (counts: MetricCounts) => counts.active,
  },
  {
    key: "stolen",
    label: "Stolen",
    icon: "alert-outline",
    iconColor: "#F87171",
    bgLight: "#fef2f2",
    bgDark: "rgba(248, 113, 113, 0.16)",
    getValue: (counts: MetricCounts) => counts.stolen,
  },
] as const;

/**
 * Dashboard screen presenting real-time system metrics,
 * device operational states, and asset status summaries.
 */
export default function DashboardScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= LAYOUT.DESKTOP_BREAKPOINT;

  const [assets, setAssets] = useState<BackendAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * Loads raw asset lists from the backend service to calculate metrics.
   */
  const loadDashboardData = useCallback(async () => {
    try {
      setErrorMessage(null);
      const data = await fetchAssets();
      setAssets(data);
    } catch (err: unknown) {
      console.error("Dashboard failed to fetch stats:", err);
      const message =
        err instanceof Error ? err.message : "Failed to load dashboard metrics";
      setErrorMessage(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Fetch or refresh metrics whenever the dashboard tab comes into focus
  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData]),
  );

  /**
   * Pull-to-refresh handler.
   */
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadDashboardData();
  }, [loadDashboardData]);

  // Compute breakdown counts whenever asset list updates
  const metrics = useMemo(() => calculateDashboardMetrics(assets), [assets]);

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        <View style={styles.centerWrapper}>
          <View style={styles.paddingContainer}>
            {/* Header Title & Subtitle */}
            <Text
              variant="headlineMedium"
              style={[styles.title, { color: theme.colors.onBackground }]}
            >
              Dashboard Overview
            </Text>
            <Text
              variant="bodyMedium"
              style={[
                styles.subtitle,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              Monitor your asset inventory and security status
            </Text>

            {/* Loading Spinner, Error Retry, or Stat Cards */}
            {loading && !refreshing ? (
              <View style={styles.center}>
                <ActivityIndicator
                  size="large"
                  color={theme.colors.primary}
                />
              </View>
            ) : errorMessage ? (
              <View style={styles.center}>
                <Text style={[styles.errorText, { color: theme.colors.error }]}>
                  {errorMessage}
                </Text>
                <Button mode="outlined" onPress={loadDashboardData}>
                  Retry
                </Button>
              </View>
            ) : (
              <View
                style={[
                  styles.cardsContainer,
                  isWide && styles.cardsRowDesktop,
                ]}
              >
                {CARD_CONFIGS.map((card) => (
                  <StatCard
                    key={card.key}
                    label={card.label}
                    value={card.getValue(metrics)}
                    icon={card.icon}
                    iconColor={card.iconColor}
                    bgColor={theme.dark ? card.bgDark : card.bgLight}
                    style={isWide ? styles.cardDesktop : undefined}
                  />
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  centerWrapper: {
    width: "100%",
    alignItems: "center",
  },
  paddingContainer: {
    width: "100%",
    maxWidth: LAYOUT.MAX_WIDTH,
    padding: 20,
  },
  title: {
    fontWeight: "bold",
    marginTop: 4,
  },
  subtitle: {
    marginBottom: 24,
  },
  cardsContainer: {
    gap: 16,
  },
  cardsRowDesktop: {
    flexDirection: "row",
  },
  cardDesktop: {
    flex: 1,
  },
  center: {
    marginTop: 60,
    alignItems: "center",
  },
  errorText: {
    marginBottom: 12,
    textAlign: "center",
  },
});
