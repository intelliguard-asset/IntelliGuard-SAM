import { AssetActionDialogs } from "@/components/asset-detail/AssetActionDialogs";
import { DetailCards } from "@/components/asset-detail/DetailCards";
import { QRCodeCard } from "@/components/asset-detail/QRCodeCard";
import { StatusBanner } from "@/components/asset-detail/StatusBanner";
import { LAYOUT } from "@/constants/theme";
import { getCurrentUser } from "@/services/api.client";
import { fetchAssetBySerial, revokeAgent } from "@/services/asset.service";
import { readAssignedUserId } from "@/utils/assetAdapter";
import { AgentInfo, BackendAsset } from "@/types/api";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

export interface AssetDetailView {
  id: string | number;
  serialNumber: string;
  model: string;
  manufacturer: string;
  status: string;
  assignedUserId: number;
  assignedTo: string;
  department: string;
  location: string;
  purchaseDate: string;
  warrantyDate: string;
  agent?: AgentInfo | null;
}

function normalizeAssetDetail(data: BackendAsset): AssetDetailView {
  const resolvedUserId = readAssignedUserId(data);
  const resolvedAssignedTo =
    data.assignedUser?.fullName ||
    (resolvedUserId ? `User #${resolvedUserId}` : "Unassigned");
  const resolvedDepartment =
    data.assignedUser?.department || data.department || "N/A";

  return {
    id: data.id || data.assetId || data.serialNumber,
    serialNumber: data.serialNumber,
    model: data.modelName || data.model || "Unknown Model",
    manufacturer: data.manufacturer || "N/A",
    status: data.currentStatus || data.status || "Active",
    assignedUserId: resolvedUserId,
    assignedTo: resolvedAssignedTo,
    department: resolvedDepartment,
    location: data.location || "N/A",
    purchaseDate: data.purchaseDate ? data.purchaseDate.split("T")[0] : "",
    warrantyDate: data.warrantyExpiry ? data.warrantyExpiry.split("T")[0] : "",
    agent: data.agent ?? null,
  };
}

export default function AssetInfoScreen() {
  const { id } = useLocalSearchParams();
  const theme = useTheme();
  const router = useRouter();

  const assetSerial = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);
  const { width } = useWindowDimensions();
  const isWide = width >= LAYOUT.WIDE_BREAKPOINT;

  const [asset, setAsset] = useState<AssetDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [statusVisible, setStatusVisible] = useState(false);
  const [revokingAgent, setRevokingAgent] = useState(false);
  const isAdmin = getCurrentUser()?.role === "Administrator";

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
        setAsset(normalizeAssetDetail(data));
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
      router.replace("/(tabs)");
    }
  };

  const handleRevokeAgent = async (agentId: number) => {
    try {
      setRevokingAgent(true);
      await revokeAgent(agentId);
      await loadAsset(false);
    } catch (err) {
      console.error("Failed to revoke agent:", err);
    } finally {
      setRevokingAgent(false);
    }
  };

  if (loading && !asset) {
    return (
      <View
        style={[
          styles.centerContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!asset) {
    return (
      <SafeAreaView
        edges={["top"]}
        style={[
          styles.centerContainer,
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
        <Button mode="contained" onPress={handleBack} style={styles.backButton}>
          Go Back to List
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={[
        styles.mainContainer,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: theme.colors.outlineVariant },
        ]}
      >
        <View style={styles.headerInner}>
          <IconButton icon="arrow-left" size={24} onPress={handleBack} />
          <Text
            variant="headlineSmall"
            style={[styles.headerTitle, { color: theme.colors.onSurface }]}
          >
            Asset Details
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.contentContainer}>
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
            {getCurrentUser()?.role === "Administrator" && (
              <Button
                mode="outlined"
                icon="delete"
                textColor={theme.colors.error}
                style={{ borderColor: theme.colors.error }}
                onPress={() => setDeleteVisible(true)}
              >
                Delete
              </Button>
            )}
          </View>

          <StatusBanner
            status={asset.status}
            onStatusChange={() => setStatusVisible(true)}
          />

          <View style={isWide ? styles.detailGridWide : undefined}>
            <View style={isWide ? styles.detailMainCol : undefined}>
              <DetailCards
                asset={asset}
                isAdmin={isAdmin}
                revokingAgent={revokingAgent}
                onRevokeAgent={handleRevokeAgent}
              />
            </View>
            <View style={isWide ? styles.detailSideCol : undefined}>
              <QRCodeCard serialNumber={asset.serialNumber} />
            </View>
          </View>
        </View>
      </ScrollView>

      <AssetActionDialogs
        deleteVisible={deleteVisible}
        setDeleteVisible={setDeleteVisible}
        statusVisible={statusVisible}
        setStatusVisible={setStatusVisible}
        onRefresh={() => loadAsset(false)}
        asset={asset}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 4,
  },
  headerInner: {
    width: "100%",
    maxWidth: LAYOUT.DETAIL_MAX_WIDTH,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontWeight: "bold",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 60,
  },
  contentContainer: {
    width: "100%",
    maxWidth: LAYOUT.DETAIL_MAX_WIDTH,
    alignSelf: "center",
  },
  detailGridWide: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 16,
  },
  detailMainCol: {
    flex: 1,
    minWidth: 0,
  },
  detailSideCol: {
    width: 300,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginBottom: 15,
  },
  backButton: {
    marginTop: 20,
  },
});