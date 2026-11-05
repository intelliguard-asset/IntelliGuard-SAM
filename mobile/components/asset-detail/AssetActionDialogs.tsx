import {
  deleteAsset,
  fetchAssetBySerial,
  markAssetStolen,
  updateAsset,
} from "@/services/asset.service";
import { readAssignedUserId } from "@/utils/assetAdapter";
import { AssetPayload, BackendAsset } from "@/types/api";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { Button, Dialog, Portal, Text, useTheme } from "react-native-paper";

interface TargetAsset {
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
}

interface AssetActionDialogsProps {
  deleteVisible: boolean;
  setDeleteVisible: (visible: boolean) => void;
  statusVisible: boolean;
  setStatusVisible: (visible: boolean) => void;
  onRefresh?: () => void;
  asset: TargetAsset;
}

/**
 * Extracts the YYYY-MM-DD portion from an ISO timestamp string.
 */
function formatDateOnly(dateStr?: string | null): string | null {
  if (!dateStr) return null;
  return dateStr.split("T")[0] || null;
}

/**
 * Resolves the primary numeric/string ID for an asset, falling back to a fresh backend lookup.
 */
async function resolveTargetId(asset: TargetAsset): Promise<number | string> {
  if (asset.id && typeof asset.id === "number") return asset.id;
  if (asset.assetId && typeof asset.assetId === "number") return asset.assetId;

  try {
    const fresh: BackendAsset = await fetchAssetBySerial(asset.serialNumber);
    return fresh.id || fresh.assetId || asset.serialNumber;
  } catch {
    return asset.id || asset.serialNumber;
  }
}

/**
 * Resolves assigned user identifier with fallback order: fresh record -> prop asset -> cached ref.
 */
function resolveAssignedUserId(
  freshAsset: BackendAsset,
  propAsset: TargetAsset,
  fallbackUserId: number
): number {
  return (
    readAssignedUserId(freshAsset) ||
    readAssignedUserId(propAsset) ||
    fallbackUserId ||
    0
  );
}

/**
 * Constructs an update payload for returning an asset to Active status.
 */
function buildActivePayload(
  freshAsset: BackendAsset,
  propAsset: TargetAsset,
  assignedUserId: number
): AssetPayload {
  return {
    serialNumber: freshAsset.serialNumber || propAsset.serialNumber,
    modelName: freshAsset.modelName || freshAsset.model || propAsset.model,
    manufacturer:
      freshAsset.manufacturer || propAsset.manufacturer || "Unknown",
    location: freshAsset.location || propAsset.location || "",
    assignedUserId,
    purchaseDate: formatDateOnly(freshAsset.purchaseDate),
    warrantyExpiry: formatDateOnly(freshAsset.warrantyExpiry),
    currentStatus: "Active",
  };
}

/**
 * Orchestrates delete and status toggle (Active/Stolen) confirmation dialogs
 * for an asset detail view.
 */
export const AssetActionDialogs = ({
  deleteVisible,
  setDeleteVisible,
  statusVisible,
  setStatusVisible,
  onRefresh,
  asset,
}: AssetActionDialogsProps) => {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  // Retains the last known assigned user ID across status transitions
  const lastAssignedUserIdRef = useRef<number>(0);

  useEffect(() => {
    const numericUserId = Number(asset?.assignedUserId);
    if (numericUserId && numericUserId > 0) {
      lastAssignedUserIdRef.current = numericUserId;
    }
  }, [asset?.assignedUserId]);

  /**
   * Deletes the target asset from the system and redirects to the tab inventory.
   */
  const handleConfirmDelete = async () => {
    try {
      setSubmitting(true);
      const targetId = await resolveTargetId(asset);
      await deleteAsset(targetId);

      setDeleteVisible(false);
      router.replace("/(tabs)");
    } catch (err: unknown) {
      console.error("Delete failed:", err);
      const message =
        err instanceof Error ? err.message : "Could not delete asset.";
      Alert.alert("Delete Failed", message);
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Toggles asset status between Stolen and Active, updating user assignments accordingly.
   */
  const handleConfirmStatus = async () => {
    try {
      setSubmitting(true);

      const freshAsset: BackendAsset = await fetchAssetBySerial(
        asset.serialNumber
      );
      const targetId = freshAsset.id || freshAsset.assetId || asset.serialNumber;

      const currentStatus = (
        freshAsset.currentStatus ||
        freshAsset.status ||
        asset.status ||
        ""
      ).toLowerCase();
      const isCurrentlyActive = currentStatus === "active";

      if (isCurrentlyActive) {
        // Cache active user ID before reporting stolen
        const currentUserId = resolveAssignedUserId(
          freshAsset,
          asset,
          lastAssignedUserIdRef.current
        );
        if (currentUserId > 0) {
          lastAssignedUserIdRef.current = currentUserId;
        }

        await markAssetStolen(targetId);
      } else {
        // Restore asset to Active status using the last known assignment
        const resolvedUserId = resolveAssignedUserId(
          freshAsset,
          asset,
          lastAssignedUserIdRef.current
        );
        const payload = buildActivePayload(
          freshAsset,
          asset,
          resolvedUserId
        );

        await updateAsset(targetId, payload);
      }

      setStatusVisible(false);
      onRefresh?.();
    } catch (err: unknown) {
      console.error("Status update failed:", err);
      const message =
        err instanceof Error ? err.message : "Could not update asset status.";
      Alert.alert("Error", message);
    } finally {
      setSubmitting(false);
    }
  };

  const isMarkingStolen = (asset.status || "").toLowerCase() === "active";

  return (
    <Portal>
      <DeleteConfirmationDialog
        visible={deleteVisible}
        submitting={submitting}
        modelName={asset.model}
        onDismiss={() => setDeleteVisible(false)}
        onConfirm={handleConfirmDelete}
      />

      <StatusConfirmationDialog
        visible={statusVisible}
        submitting={submitting}
        serialNumber={asset.serialNumber}
        isMarkingStolen={isMarkingStolen}
        onDismiss={() => setStatusVisible(false)}
        onConfirm={handleConfirmStatus}
      />
    </Portal>
  );
};

/**
 * Confirmation dialog for permanently deleting an asset.
 */
function DeleteConfirmationDialog({
  visible,
  submitting,
  modelName,
  onDismiss,
  onConfirm,
}: {
  visible: boolean;
  submitting: boolean;
  modelName?: string;
  onDismiss: () => void;
  onConfirm: () => void;
}) {
  const theme = useTheme();

  return (
    <Dialog
      visible={visible}
      onDismiss={() => !submitting && onDismiss()}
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
            {modelName || "this asset"}
          </Text>
          ? This action cannot be undone.
        </Text>
      </Dialog.Content>
      <Dialog.Actions>
        <Button disabled={submitting} onPress={onDismiss}>
          Cancel
        </Button>
        <Button
          mode="contained"
          buttonColor={theme.colors.error}
          loading={submitting}
          disabled={submitting}
          onPress={onConfirm}
        >
          Yes, Delete
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

/**
 * Confirmation dialog for toggling asset status between Stolen and Active.
 */
function StatusConfirmationDialog({
  visible,
  submitting,
  serialNumber,
  isMarkingStolen,
  onDismiss,
  onConfirm,
}: {
  visible: boolean;
  submitting: boolean;
  serialNumber: string;
  isMarkingStolen: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
}) {
  const theme = useTheme();

  const iconName = isMarkingStolen ? "shield-alert" : "shield-check";
  const actionColor = isMarkingStolen
    ? theme.colors.error
    : theme.colors.primary;
  const actionTitle = isMarkingStolen ? "Report Stolen?" : "Mark as Active?";
  const targetStatusLabel = isMarkingStolen ? "Stolen" : "Active";

  return (
    <Dialog
      visible={visible}
      onDismiss={() => !submitting && onDismiss()}
      style={[styles.dialog, { backgroundColor: theme.colors.surface }]}
    >
      <Dialog.Icon icon={iconName} color={actionColor} />
      <Dialog.Title
        style={{ textAlign: "center", color: theme.colors.onSurface }}
      >
        {actionTitle}
      </Dialog.Title>
      <Dialog.Content>
        <Text
          variant="bodyMedium"
          style={{
            textAlign: "center",
            color: theme.colors.onSurfaceVariant,
          }}
        >
          Are you sure you want to change the status of{" "}
          <Text style={{ fontWeight: "bold", color: theme.colors.onSurface }}>
            {serialNumber}
          </Text>{" "}
          to {targetStatusLabel}?
        </Text>
      </Dialog.Content>
      <Dialog.Actions>
        <Button disabled={submitting} onPress={onDismiss}>
          Cancel
        </Button>
        <Button
          mode="contained"
          buttonColor={actionColor}
          loading={submitting}
          disabled={submitting}
          onPress={onConfirm}
        >
          Confirm
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  dialog: { borderRadius: 16 },
});