import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";

import { fetchAssetBySerial } from "@/constants/api";

import { AssetActionDialogs } from "@/components/asset-detail/AssetActionDialogs";
import { DetailCards } from "@/components/asset-detail/DetailCards";
import { QRCodeCard } from "@/components/asset-detail/QRCodeCard";
import { StatusBanner } from "@/components/asset-detail/StatusBanner";

export default function AssetInfoScreen() {
  const { id } = useLocalSearchParams();
  const theme = useTheme();
  const router = useRouter();

  const assetSerial = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);

  const [asset, setAsset] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [statusVisible, setStatusVisible] = useState(false);

  const hasLoadedRef = useRef(false);

  const loadAsset = useCallback(
    async (showLoading = true) => {
      if (!assetSerial) {
        setLoading(false);
        return;
      }

      try {
        if (showLoading) setLoading(true);
        const data = await fetchAssetBySerial(assetSerial);

        setAsset((prev: any) => {
          const resolvedUserId =
            Number(data.assignedUserId) ||
            Number(prev?.assignedUserId) ||
            0;

          const resolvedAssignedTo =
            data.assignedUser?.fullName ||
            (data.assignedUserId
              ? `User #${data.assignedUserId}`
              : prev?.assignedTo || "Unassigned");

          const resolvedDepartment =
            data.assignedUser?.department ||
            data.department ||
            prev?.department ||
            "N/A";

          return {
            ...data,
            id: data.id || (data as any).assetId || data.serialNumber,
            serialNumber: data.serialNumber,
            model: data.modelName || data.model || "Unknown Model",
            manufacturer: data.manufacturer || "N/A",
            status: data.currentStatus || data.status || "Active",
            assignedUserId: resolvedUserId,
            assignedTo: resolvedAssignedTo,
            department: resolvedDepartment,
            location: data.location || "N/A",
            purchaseDate: data.purchaseDate
              ? data.purchaseDate.split("T")[0]
              : "",
            warrantyDate: data.warrantyExpiry
              ? data.warrantyExpiry.split("T")[0]
              : "",
          };
        });
      } catch (err) {
        console.error("Failed to load asset details:", err);
        setAsset(null);
      } finally {
        setLoading(false);
      }
    },
    [assetSerial]
  );

  useFocusEffect(
    useCallback(() => {
      const isInitial = !hasLoadedRef.current;
      loadAsset(isInitial);
      hasLoadedRef.current = true;
    }, [loadAsset])
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)" as any);
    }
  };

  if (loading && !asset) {
    return (
      <View
        style={[
          styles.errorContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!asset) {
    return (
      <View
        style={[
          styles.errorContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <IconButton
          icon="alert-circle"
          size={48}
          iconColor={theme.colors.error}
        />
        <Text
          variant="headlineSmall"
          style={{ color: theme.colors.onBackground }}
        >
          Asset Not Found
        </Text>
        <Button mode="contained" onPress={handleBack} style={{ marginTop: 20 }}>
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
        <IconButton icon="arrow-left" size={24} onPress={handleBack} />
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
                pathname: "/asset/edit" as any,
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
        onRefresh={() => loadAsset(false)}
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
    padding: 20,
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