import {
  deleteAsset,
  fetchAssetBySerial,
  markAssetStolen,
  updateAsset,
} from "@/constants/api";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { Button, Dialog, Portal, Text, useTheme } from "react-native-paper";

interface AssetActionDialogsProps {
  deleteVisible: boolean;
  setDeleteVisible: (visible: boolean) => void;
  statusVisible: boolean;
  setStatusVisible: (visible: boolean) => void;
  onRefresh?: () => void;
  asset: {
    id?: number | string;
    assetId?: number | string;
    serialNumber: string;
    model: string;
    status: string;
    manufacturer?: string;
    location?: string;
    assignedUserId?: number;
    purchaseDate?: string;
    warrantyDate?: string;
    [key: string]: any;
  };
}

export const AssetActionDialogs = ({
  deleteVisible,
  setDeleteVisible,
  statusVisible,
  setStatusVisible,
  onRefresh,
  asset,
}: AssetActionDialogsProps) => {
  const theme = useTheme();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const lastAssignedUserIdRef = useRef<number>(0);

  useEffect(() => {
    const numericUserId = Number(asset?.assignedUserId);
    if (numericUserId && numericUserId > 0) {
      lastAssignedUserIdRef.current = numericUserId;
    }
  }, [asset?.assignedUserId]);

  const getNumericId = async (): Promise<number | string> => {
    if (asset.id && typeof asset.id === "number") return asset.id;
    if (asset.assetId && typeof asset.assetId === "number") return asset.assetId;

    try {
      const fresh = await fetchAssetBySerial(asset.serialNumber);
      return fresh.id || (fresh as any).assetId || asset.serialNumber;
    } catch {
      return asset.id || asset.serialNumber;
    }
  };

  const navigateBackToList = () => {
    router.navigate("/(tabs)" as any);
  };

  const handleConfirmDelete = async () => {
    try {
      setSubmitting(true);
      const targetId = await getNumericId();
      await deleteAsset(targetId);

      setDeleteVisible(false);
      navigateBackToList();
    } catch (err: any) {
      console.error("Delete failed:", err);
      Alert.alert("Delete Failed", err.message || "Could not delete asset.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmStatus = async () => {
    try {
      setSubmitting(true);

      const freshAsset = await fetchAssetBySerial(asset.serialNumber);
      const targetId =
        freshAsset.id || (freshAsset as any).assetId || asset.serialNumber;

      const currentStatus = (
        freshAsset.currentStatus ||
        freshAsset.status ||
        asset.status ||
        ""
      ).toLowerCase();
      const isCurrentlyActive = currentStatus === "active";

      if (isCurrentlyActive) {
        const existingId =
          Number(freshAsset.assignedUserId) ||
          Number(asset.assignedUserId) ||
          lastAssignedUserIdRef.current;
        if (existingId > 0) {
          lastAssignedUserIdRef.current = existingId;
        }

        await markAssetStolen(targetId);
      } else {
        const resolvedUserId =
          Number(freshAsset.assignedUserId) ||
          Number(asset.assignedUserId) ||
          lastAssignedUserIdRef.current ||
          0;

        await updateAsset(targetId, {
          serialNumber: freshAsset.serialNumber || asset.serialNumber,
          modelName:
            freshAsset.modelName || (freshAsset as any).model || asset.model,
          manufacturer:
            freshAsset.manufacturer || asset.manufacturer || "Unknown",
          location: freshAsset.location || asset.location || "",
          assignedUserId: resolvedUserId, // Preserves the user!
          purchaseDate: freshAsset.purchaseDate
            ? freshAsset.purchaseDate.split("T")[0]
            : null,
          warrantyExpiry: freshAsset.warrantyExpiry
            ? freshAsset.warrantyExpiry.split("T")[0]
            : null,
          currentStatus: "Active",
        });
      }

      setStatusVisible(false);

      if (onRefresh) {
        onRefresh();
      }

      navigateBackToList();
    } catch (err: any) {
      console.error("Status update failed:", err);
      Alert.alert("Error", err.message || "Could not update asset status.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Portal>
      <Dialog
        visible={deleteVisible}
        onDismiss={() => !submitting && setDeleteVisible(false)}
        style={[styles.dialog, { backgroundColor: theme.colors.surface }]}
      >
        <Dialog.Icon icon="alert" color={theme.colors.error} />
        <Dialog.Title
          style={{ textAlign: "center", color: theme.colors.onSurface }}
        >
          Delete Asset?
        </Dialog.Title>
        <Dialog.Content>
          <Text
            variant="bodyMedium"
            style={{
              textAlign: "center",
              color: theme.colors.onSurfaceVariant,
            }}
          >
            Are you sure you want to delete{" "}
            <Text style={{ fontWeight: "bold", color: theme.colors.onSurface }}>
              {asset.model || "this asset"}
            </Text>
            ? This action cannot be undone.
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button disabled={submitting} onPress={() => setDeleteVisible(false)}>
            Cancel
          </Button>
          <Button
            mode="contained"
            buttonColor={theme.colors.error}
            loading={submitting}
            disabled={submitting}
            onPress={handleConfirmDelete}
          >
            Yes, Delete
          </Button>
        </Dialog.Actions>
      </Dialog>

      <Dialog
        visible={statusVisible}
        onDismiss={() => !submitting && setStatusVisible(false)}
        style={[styles.dialog, { backgroundColor: theme.colors.surface }]}
      >
        <Dialog.Title style={{ color: theme.colors.onSurface }}>
          {(asset.status || "").toLowerCase() === "active"
            ? "Report Stolen?"
            : "Mark as Active?"}
        </Dialog.Title>
        <Dialog.Content>
          <Text
            variant="bodyMedium"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            Are you sure you want to change the status of{" "}
            <Text style={{ fontWeight: "bold", color: theme.colors.onSurface }}>
              {asset.serialNumber}
            </Text>{" "}
            to {(asset.status || "").toLowerCase() === "active" ? "Stolen" : "Active"}?
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button disabled={submitting} onPress={() => setStatusVisible(false)}>
            Cancel
          </Button>
          <Button
            mode="contained"
            loading={submitting}
            disabled={submitting}
            onPress={handleConfirmStatus}
          >
            Confirm
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
};

const styles = StyleSheet.create({
  dialog: { borderRadius: 16 },
});