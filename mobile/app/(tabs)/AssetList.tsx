import AssetSearchBar from "@/components/asset-list/AssetSearchBar";
import AssetTable from "@/components/asset-list/AssetTable";
import ScannerModal from "@/components/asset-list/ScannerModal";
import { fetchAssets } from "@/constants/api";
import { useCameraPermissions } from "expo-camera";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, Text, useTheme } from "react-native-paper";

export default function AssetListScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [assets, setAssets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [isScannerVisible, setScannerVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const hasLoadedRef = useRef(false);

  const loadAssets = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      setErrorMessage(null);

      const data = await fetchAssets();

      const normalized = data.map((item: any) => ({
        ...item,
        id: item.id || item.assetId || item.serialNumber,
        serialNumber: item.serialNumber,
        model: item.modelName || item.model || "Unknown Model",
        manufacturer: item.manufacturer || "",
        status: item.currentStatus || item.status || "Active",
        assignedTo:
          item.assignedUser?.fullName ||
          (item.assignedUserId ? `User #${item.assignedUserId}` : "Unassigned"),
        department: item.assignedUser?.department || item.department || "N/A",
        location: item.location || "N/A",
      }));

      setAssets(normalized);
    } catch (err: any) {
      console.error("Error loading assets:", err);
      setErrorMessage(err.message || "Failed to load assets");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const isInitial = !hasLoadedRef.current;
      loadAssets(isInitial);
      hasLoadedRef.current = true;
    }, [loadAssets])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadAssets(false);
  }, [loadAssets]);

  const filteredAssets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return assets.filter((asset) => {
      const matchesSearch =
        !query ||
        asset.serialNumber?.toLowerCase().includes(query) ||
        asset.model?.toLowerCase().includes(query) ||
        asset.manufacturer?.toLowerCase().includes(query) ||
        asset.assignedTo?.toLowerCase().includes(query) ||
        asset.department?.toLowerCase().includes(query) ||
        asset.location?.toLowerCase().includes(query);

      const matchesStatus = filter === "All" || asset.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [assets, searchQuery, filter]);

  const startScan = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) return;
    }
    setScannerVisible(true);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <View style={styles.centerWrapper}>
        <View style={styles.paddingContainer}>
          <View style={styles.headerRow}>
            <View>
              <Text
                variant="headlineMedium"
                style={[styles.title, { color: theme.colors.onBackground }]}
              >
                Asset Inventory
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {filteredAssets.length} assets found
              </Text>
            </View>
            <Button
              mode="contained"
              icon="plus"
              onPress={() => router.push("/AddAsset" as any)}
              style={styles.addButton}
            >
              Add Asset
            </Button>
          </View>

          <AssetSearchBar
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filter={filter}
            setFilter={setFilter}
            onScanPress={startScan}
          />

          {loading ? (
            <ActivityIndicator
              size="large"
              color={theme.colors.primary}
              style={styles.loader}
            />
          ) : errorMessage ? (
            <View style={styles.errorContainer}>
              <Text style={{ color: theme.colors.error, marginBottom: 8 }}>
                {errorMessage}
              </Text>
              <Button mode="outlined" onPress={() => loadAssets(true)}>
                Retry
              </Button>
            </View>
          ) : (
            <AssetTable
              assets={filteredAssets}
              onAssetPress={(serialNumber) =>
                router.push({
                  pathname: "/asset/[id]" as any,
                  params: { id: serialNumber },
                })
              }
            />
          )}

          <ScannerModal
            visible={isScannerVisible}
            onClose={() => setScannerVisible(false)}
            onScan={({ data }) => {
              setSearchQuery(data);
              setScannerVisible(false);
            }}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 32 },
  centerWrapper: {
    width: "100%",
    alignItems: "center",
  },
  paddingContainer: {
    width: "100%",
    maxWidth: 1200,
    padding: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: { fontWeight: "bold" },
  addButton: { borderRadius: 8 },
  loader: { marginTop: 40 },
  errorContainer: { marginTop: 40, alignItems: "center" },
});