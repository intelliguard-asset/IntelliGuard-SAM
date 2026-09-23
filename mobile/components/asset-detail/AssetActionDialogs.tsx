import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet } from "react-native";
import { Button, Dialog, Portal, Text, useTheme } from "react-native-paper";

interface AssetActionDialogsProps {
  deleteVisible: boolean;
  setDeleteVisible: (visible: boolean) => void;
  statusVisible: boolean;
  setStatusVisible: (visible: boolean) => void;
  asset: {
    serialNumber: string;
    model: string;
    status: string;
  };
}

export const AssetActionDialogs = ({
  deleteVisible,
  setDeleteVisible,
  statusVisible,
  setStatusVisible,
  asset,
}: AssetActionDialogsProps) => {
  const theme = useTheme();
  const router = useRouter();

  const handleConfirmDelete = () => {
    // DATABASE TODO: Call API to delete asset by serial number
    console.log("Database Delete Requested for:", asset.serialNumber);
    setDeleteVisible(false);

    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/AssetList" as any);
    }
  };

  const handleConfirmStatus = () => {
    // DATABASE TODO: Call API to update asset status
    console.log("Database Status Update Requested for:", asset.serialNumber);
    setStatusVisible(false);
  };

  return (
    <Portal>
      <Dialog
        visible={deleteVisible}
        onDismiss={() => setDeleteVisible(false)}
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
          <Button onPress={() => setDeleteVisible(false)}>Cancel</Button>
          <Button
            mode="contained"
            buttonColor={theme.colors.error}
            onPress={handleConfirmDelete}
          >
            Yes, Delete
          </Button>
        </Dialog.Actions>
      </Dialog>

      <Dialog
        visible={statusVisible}
        onDismiss={() => setStatusVisible(false)}
        style={[styles.dialog, { backgroundColor: theme.colors.surface }]}
      >
        <Dialog.Title style={{ color: theme.colors.onSurface }}>
          {asset.status === "Active" ? "Report Stolen?" : "Mark as Active?"}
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
            to {asset.status === "Active" ? "Stolen" : "Active"}?
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => setStatusVisible(false)}>Cancel</Button>
          <Button mode="contained" onPress={handleConfirmStatus}>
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