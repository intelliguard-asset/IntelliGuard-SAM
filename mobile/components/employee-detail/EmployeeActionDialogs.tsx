import { deleteUser } from "@/services/user.service";
import { UserSummary } from "@/types/api";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Alert } from "react-native";
import { Button, Dialog, Portal, Text, useTheme } from "react-native-paper";

interface EmployeeActionDialogsProps {
  deleteVisible: boolean;
  setDeleteVisible: (visible: boolean) => void;
  employee: UserSummary;
}

export function EmployeeActionDialogs({
  deleteVisible,
  setDeleteVisible,
  employee,
}: EmployeeActionDialogsProps) {
  const theme = useTheme();
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    try {
      setDeleting(true);
      await deleteUser(employee.userId);
      setDeleteVisible(false);

      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)/employeePage");
      }
    } catch (error: unknown) {
      console.error("Delete Employee Failed:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to delete employee. Ensure no assets are still locked to this user.";
      Alert.alert("Delete Failed", message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Portal>
      <Dialog
        visible={deleteVisible}
        onDismiss={() => !deleting && setDeleteVisible(false)}
      >
        <Dialog.Title>Delete Employee</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">
            Are you sure you want to remove{" "}
            <Text style={{ fontWeight: "bold" }}>{employee.fullName}</Text> from
            the directory? This action cannot be undone.
          </Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button
            onPress={() => setDeleteVisible(false)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            textColor={theme.colors.error}
            loading={deleting}
            disabled={deleting}
            onPress={handleDelete}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}