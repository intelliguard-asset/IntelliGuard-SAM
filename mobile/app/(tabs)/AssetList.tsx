import AssetSearchBar from "@/components/asset-list/AssetSearchBar";
import AssetTable from "@/components/asset-list/AssetTable";
import ScannerModal from "@/components/asset-list/ScannerModal";
import { MOCK_ASSETS } from "@/constants/MockData";
import { useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Text, useTheme } from "react-native-paper";

export default function AssetListScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [isScannerVisible, setScannerVisible] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const filteredAssets = MOCK_ASSETS.filter((asset) => {
    const query = searchQuery.toLowerCase();

    const matchesSearch =
      asset.serialNumber.toLowerCase().includes(query) ||
      asset.model.toLowerCase().includes(query) ||
      asset.assignedTo.toLowerCase().includes(query) ||
      asset.department.toLowerCase().includes(query) ||
      asset.location.toLowerCase().includes(query);

    const matchesStatus = filter === "All" || asset.status === filter;

    return matchesSearch && matchesStatus;
  });

  const startScan = async () => {
    if (!permission?.granted) {
      const { granted } = await requestPermission();
      if (!granted) return;
    }
    setScannerVisible(true);
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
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
            onPress={() => router.push("/(tabs)/AddAsset")}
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

        <AssetTable
          assets={filteredAssets}
          onAssetPress={(serialNumber) =>
            router.push({
              pathname: "/(tabs)/asset/[id]",
              params: { id: serialNumber },
            })
          }
        />

        <ScannerModal
          visible={isScannerVisible}
          onClose={() => setScannerVisible(false)}
          onScan={({ data }) => {
            setSearchQuery(data);
            setScannerVisible(false);
          }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  paddingContainer: { padding: 20 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  title: { fontWeight: "bold" },
  addButton: { borderRadius: 8 },
});
