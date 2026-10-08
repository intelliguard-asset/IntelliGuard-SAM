import { AssetFormData } from "@/hooks/useAssetForm";
import React from "react";
import { StyleSheet } from "react-native";
import { Card, Text, TextInput } from "react-native-paper";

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

        {/* Status is managed exclusively via workflow transitions, so direct editing is disabled */}
        <TextInput
          label="Status"
          value={form.status || "Active"}
          mode="outlined"
          editable={false}
          disabled
          right={<TextInput.Icon icon="lock-outline" />}
          style={styles.statusInput}
        />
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
  statusInput: {
    marginBottom: 4,
  },
});