import AssetSearchBar from "@/components/asset-list/AssetSearchBar";
import AssetTable from "@/components/asset-list/AssetTable";
import ConnectDeviceModal from "@/components/asset-list/ConnectDeviceModal";
import ScannerModal from "@/components/asset-list/ScannerModal";
import { getCurrentUser } from "@/services/api.client";
import { fetchAssets } from "@/services/asset.service";
import { normalizeAsset, NormalizedAsset } from "@/utils/assetAdapter";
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
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Checks whether an asset matches the current text query and status filter criteria.
 */
function matchesSearchAndFilter(
  asset: NormalizedAsset,
  normalizedQuery: string,
  filterStatus: string
): boolean {
  const matchesSearch =
    !normalizedQuery ||
    asset.serialNumber?.toLowerCase().includes(normalizedQuery) ||
    asset.model?.toLowerCase().includes(normalizedQuery) ||
    asset.manufacturer?.toLowerCase().includes(normalizedQuery) ||
    asset.assignedTo?.toLowerCase().includes(normalizedQuery) ||
    asset.department?.toLowerCase().includes(normalizedQuery) ||
    asset.location?.toLowerCase().includes(normalizedQuery);

  const matchesStatus =
    filterStatus === "All" ||
    (asset.status || "").toLowerCase() === filterStatus.toLowerCase();

  return Boolean(matchesSearch && matchesStatus);
}

/**
 * Inventory management screen displaying searchable, filterable assets
 * with barcode scanning and pull-to-refresh capabilities.
 */
export default function AssetListScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [assets, setAssets] = useState<NormalizedAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [isScannerVisible, setScannerVisible] = useState(false);
  const [isConnectVisible, setConnectVisible] = useState(false);
  const isAdmin = getCurrentUser()?.role === "Administrator";

  // Prevents showing the full-screen loading spinner on subsequent tab refocuses
  const hasLoadedRef = useRef(false);

  /**
   * Fetches raw asset records from the API, normalizes the schema,
   * and populates state.
   */
  const loadAssets = useCallback(async (showSpinner = false) => {
    try {
      if (showSpinner) setLoading(true);
      setErrorMessage(null);

      const data = await fetchAssets();
      setAssets(data.map(normalizeAsset));
    } catch (err: unknown) {
      console.error("Error loading assets:", err);
      const message =
        err instanceof Error ? err.message : "Failed to load assets";
      setErrorMessage(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refresh assets whenever the screen gains focus; show spinner only on first mount
  useFocusEffect(
    useCallback(() => {
      const isInitial = !hasLoadedRef.current;
      loadAssets(isInitial);
      hasLoadedRef.current = true;
    }, [loadAssets])
  );

  /**
   * Triggers a non-blocking refresh when the user pulls down the list.
   */
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadAssets(false);
  }, [loadAssets]);

  /**
   * Computes the subset of assets matching the active search query and status filter.
   */
  const filteredAssets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return assets.filter((asset) => matchesSearchAndFilter(asset, query, filter));
  }, [assets, searchQuery, filter]);

  /**
   * Navigates to the details view for a given asset serial number.
   */
  const navigateToAsset = (serialNumber: string) => {
    router.push({
      pathname: "/asset/[id]",
      params: { id: serialNumber },
    });
  };

  /**
   * Handles barcode scan result: directly opens the matching asset if found,
   * otherwise populates the search bar with the scanned code as a filter.
   */
  const handleScanResult = ({ data }: { data: string }) => {
    const scannedCode = data?.trim();
    setScannerVisible(false);

    if (!scannedCode) return;

    const exactMatch = assets.find(
      (asset) => asset.serialNumber.toLowerCase() === scannedCode.toLowerCase()
    );

    if (exactMatch) {
      navigateToAsset(exactMatch.serialNumber);
    } else {
      setSearchQuery(scannedCode);
    }
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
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
            {/* Header Title & Add Action */}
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

              <View style={styles.headerActions}>
                {isAdmin && (
                  <Button
                    mode="outlined"
                    icon="laptop"
                    onPress={() => setConnectVisible(true)}
                    style={styles.addButton}
                  >
                    Connect Device
                  </Button>
                )}
                <Button
                  mode="contained"
                  icon="plus"
                  onPress={() => router.push("/asset/add")}
                  style={styles.addButton}
                >
                  Add Asset
                </Button>
              </View>
            </View>

            {/* Filter and Barcode Search Controls */}
            <AssetSearchBar
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              filter={filter}
              setFilter={setFilter}
              onScanPress={() => setScannerVisible(true)}
            />

            {/* Content States: Loader, Error Boundary, or Asset Table */}
            {loading && !refreshing ? (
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
                onAssetPress={navigateToAsset}
              />
            )}

            {/* Barcode Scanner Modal */}
            <ScannerModal
              visible={isScannerVisible}
              onClose={() => setScannerVisible(false)}
              onScan={handleScanResult}
            />

            <ConnectDeviceModal
              visible={isConnectVisible}
              onClose={() => setConnectVisible(false)}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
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
    flexWrap: "wrap",
    gap: 12,
  },
  headerActions: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  title: { fontWeight: "bold" },
  addButton: { borderRadius: 8 },
  loader: { marginTop: 40 },
  errorContainer: { marginTop: 40, alignItems: "center" },
});