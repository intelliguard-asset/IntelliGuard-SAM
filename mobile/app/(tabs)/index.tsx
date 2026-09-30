import StatCard from "@/components/StatCard";
import { fetchAssets } from "@/constants/api";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, Text, useTheme } from "react-native-paper";

export default function DashboardScreen() {
  const theme = useTheme();

  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setErrorMessage(null);
      const data = await fetchAssets();
      setAssets(data);
    } catch (err: any) {
      console.error("Dashboard failed to fetch stats:", err);
      setErrorMessage(err.message || "Failed to load dashboard metrics");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const { totalCount, activeCount, stolenCount } = useMemo(() => {
    return {
      totalCount: assets.length,
      activeCount: assets.filter(
        (a) => (a.currentStatus || a.status || "").toLowerCase() === "active"
      ).length,
      stolenCount: assets.filter(
        (a) => (a.currentStatus || a.status || "").toLowerCase() === "stolen"
      ).length,
    };
  }, [assets]);

  const isDark = theme.dark;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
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

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : errorMessage ? (
        <View style={styles.center}>
          <Text style={{ color: theme.colors.error, marginBottom: 8 }}>
            {errorMessage}
          </Text>
          <Button mode="outlined" onPress={loadData}>
            Retry
          </Button>
        </View>
      ) : (
        <>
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
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  title: { fontWeight: "bold", marginTop: 10 },
  subtitle: { marginBottom: 24 },
  center: { marginTop: 40, alignItems: "center" },
});