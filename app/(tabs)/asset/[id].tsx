import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";

// Data Source
import { MOCK_ASSETS } from "@/constants/MockData";

import { AssetActionDialogs } from "@/components/asset-detail/AssetActionDialogs";
import { DetailCards } from "@/components/asset-detail/DetailCards";
import { QRCodeCard } from "@/components/asset-detail/QRCodeCard";
import { StatusBanner } from "@/components/asset-detail/StatusBanner";

export default function AssetInfoScreen() {
  const { id } = useLocalSearchParams();
  const theme = useTheme();
  const router = useRouter();

  // Find asset data (Database TODO: Replace with API call/useEffect)
  const asset = MOCK_ASSETS.find((item) => item.serialNumber === id);

  const [deleteVisible, setDeleteVisible] = useState(false);
  const [statusVisible, setStatusVisible] = useState(false);

  if (!asset) {
    return (
      <View style={styles.errorContainer}>
        <IconButton
          icon="alert-circle"
          size={48}
          iconColor={theme.colors.error}
        />
        <Text variant="headlineSmall">Asset Not Found</Text>
        <Button
          mode="contained"
          onPress={() => router.push("/(tabs)/AssetList")}
          style={{ marginTop: 20 }}
        >
          Go Back to List
        </Button>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.mainContainer,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <View style={styles.header}>
        <IconButton
          icon="arrow-left"
          size={24}
          onPress={() => router.push("/(tabs)/AssetList")}
        />
        <Text
          variant="headlineSmall"
          style={[styles.headerTitle, { color: theme.colors.onSurface }]}
        >
          Asset Details
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.actionRow}>
          <Button
            mode="outlined"
            icon="pencil"
            onPress={() =>
              router.push({
                pathname: "/asset/edit",
                params: { id: asset.serialNumber },
              })
            }
          >
            Edit
          </Button>
          <Button
            mode="outlined"
            icon="delete"
            textColor={theme.colors.error}
            style={{ borderColor: theme.colors.error }}
            onPress={() => setDeleteVisible(true)}
          >
            Delete
          </Button>
        </View>

        <StatusBanner
          status={asset.status}
          onStatusChange={() => setStatusVisible(true)}
        />

        <DetailCards asset={asset} />

        <QRCodeCard serialNumber={asset.serialNumber} />
      </ScrollView>

      <AssetActionDialogs
        deleteVisible={deleteVisible}
        setDeleteVisible={setDeleteVisible}
        statusVisible={statusVisible}
        setStatusVisible={setStatusVisible}
        asset={asset}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 10,
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontWeight: "bold",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 60,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginBottom: 15,
  },
});
