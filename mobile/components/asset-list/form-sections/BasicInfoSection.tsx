import { AssetFormData } from "@/hooks/useAssetForm";
import { resolveAssetStatusKind } from "@/utils/assetAdapter";
import React from "react";
import { StyleSheet } from "react-native";
import { Card, SegmentedButtons, Text, TextInput, useTheme } from "react-native-paper";

interface BasicInfoSectionProps {
  form: Partial<AssetFormData>;
  updateField: <K extends keyof AssetFormData>(
    field: K,
    value: AssetFormData[K]
  ) => void;
  isEdit?: boolean;
}

/**
 * Form section capturing primary asset identity details:
 * Serial Number (immutable on edit), Model, Manufacturer, and lifecycle Status.
 */
export const BasicInfoSection = ({
  form,
  updateField,
  isEdit = false,
}: BasicInfoSectionProps) => {
  const theme = useTheme();
  const isStolen = resolveAssetStatusKind(form.status) === "stolen";

  return (
    <Card style={styles.card} elevation={1}>
      <Card.Content>
        <Text variant="titleMedium" style={styles.title}>
          Basic Information
        </Text>

        {/* Primary Identifier: Serial Number is locked in edit mode to preserve history */}
        <TextInput
          label="Serial Number *"
          value={form.serialNumber || ""}
          onChangeText={(text) => updateField("serialNumber", text)}
          mode="outlined"
          disabled={isEdit}
          autoCapitalize="characters"
          autoCorrect={false}
          right={isEdit ? <TextInput.Icon icon="lock-outline" /> : undefined}
          style={styles.input}
        />

        {/* Hardware Model Name */}
        <TextInput
          label="Model *"
          value={form.model || ""}
          onChangeText={(text) => updateField("model", text)}
          mode="outlined"
          autoCapitalize="words"
          style={styles.input}
        />

        {/* Device Manufacturer */}
        <TextInput
          label="Manufacturer"
          value={form.manufacturer || ""}
          onChangeText={(text) => updateField("manufacturer", text)}
          mode="outlined"
          autoCapitalize="words"
          style={styles.input}
        />

        {/* Stolen status is managed via security dialogs; Active and Maintenance are selectable here */}
        {isStolen ? (
          <TextInput
            label="Status"
            value="Stolen"
            mode="outlined"
            editable={false}
            disabled
            right={<TextInput.Icon icon="lock-outline" />}
            style={styles.statusInput}
          />
        ) : (
          <>
            <Text
              variant="labelMedium"
              style={[styles.statusLabel, { color: theme.colors.onSurfaceVariant }]}
            >
              Status
            </Text>
            <SegmentedButtons
              value={form.status === "Maintenance" ? "Maintenance" : "Active"}
              onValueChange={(value) => updateField("status", value)}
              buttons={[
                { value: "Active", label: "Active", icon: "shield-check" },
                { value: "Maintenance", label: "Maintenance", icon: "wrench" },
              ]}
              style={styles.statusInput}
            />
          </>
        )}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 12,
  },
  title: {
    fontWeight: "bold",
    marginBottom: 12,
  },
  input: {
    marginBottom: 12,
  },
  statusLabel: {
    marginBottom: 6,
  },
  statusInput: {
    marginBottom: 4,
  },
});