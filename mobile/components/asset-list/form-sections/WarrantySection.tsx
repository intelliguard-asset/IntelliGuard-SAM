import { AssetFormData } from "@/hooks/useAssetForm";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Button, Card, Text, TextInput, useTheme } from "react-native-paper";

interface WarrantySectionProps {
  form: Partial<AssetFormData>;
  updateField: <K extends keyof AssetFormData>(
    field: K,
    value: AssetFormData[K]
  ) => void;
  showPurchasePicker: boolean;
  setShowPurchasePicker: (val: boolean) => void;
  showWarrantyPicker: boolean;
  setShowWarrantyPicker: (val: boolean) => void;
  triggerPicker: (type: "purchase" | "warranty") => void;
}

/**
 * Formats a JavaScript Date instance into an ISO standard YYYY-MM-DD string.
 */
const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

/**
 * Safely parses a YYYY-MM-DD or ISO string into a valid Date object.
 */
const parseDateSafely = (dateStr?: string): Date => {
  if (!dateStr || dateStr.trim() === "" || dateStr.toLowerCase() === "yyyy-mm-dd") {
    return new Date();
  }

  const parts = dateStr.split("T")[0].split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d;
  }

  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

/**
 * Form section capturing procurement date and warranty expiration.
 * Accommodates Web, Android, and iOS date selection primitives.
 */
export const WarrantySection = ({
  form,
  updateField,
  showPurchasePicker,
  setShowPurchasePicker,
  showWarrantyPicker,
  setShowWarrantyPicker,
  triggerPicker,
}: WarrantySectionProps) => {
  return (
    <Card style={styles.card} elevation={1}>
      <Card.Content>
        <Text variant="titleMedium" style={styles.sectionHeader}>
          Purchase & Warranty
        </Text>

        <CrossPlatformDateField
          label="Purchase Date"
          value={form.purchaseDate || ""}
          showPicker={showPurchasePicker}
          onTriggerPicker={() => triggerPicker("purchase")}
          onClosePicker={() => setShowPurchasePicker(false)}
          onChangeDate={(dateStr) => updateField("purchaseDate", dateStr)}
        />

        <CrossPlatformDateField
          label="Warranty Expiry"
          value={form.warrantyDate || ""}
          showPicker={showWarrantyPicker}
          onTriggerPicker={() => triggerPicker("warranty")}
          onClosePicker={() => setShowWarrantyPicker(false)}
          onChangeDate={(dateStr) => updateField("warrantyDate", dateStr)}
        />
      </Card.Content>
    </Card>
  );
};

/**
 * Reusable date input field supporting Web `<input type="date">`
 * and native modal pickers on iOS and Android.
 */
function CrossPlatformDateField({
  label,
  value,
  showPicker,
  onTriggerPicker,
  onClosePicker,
  onChangeDate,
}: {
  label: string;
  value: string;
  showPicker: boolean;
  onTriggerPicker: () => void;
  onClosePicker: () => void;
  onChangeDate: (formattedDate: string) => void;
}) {
  const theme = useTheme();
  const isWeb = Platform.OS === "web";

  const handleNativeChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    // Android automatically dismisses on selection
    if (Platform.OS === "android") {
      onClosePicker();
    }

    if (event.type === "set" && selectedDate) {
      onChangeDate(formatLocalDate(selectedDate));
    }
  };

  if (isWeb) {
    const webInputStyles = {
      height: 48,
      padding: "8px 12px",
      borderRadius: 8,
      border: `1px solid ${theme.colors.outlineVariant}`,
      backgroundColor: theme.colors.surface,
      color: theme.colors.onSurface,
      fontFamily: "inherit",
      fontSize: 15,
      width: "100%",
      marginTop: 6,
      marginBottom: 16,
      boxSizing: "border-box" as const,
      outline: "none",
      colorScheme: theme.dark ? ("dark" as const) : ("light" as const),
    };

    return (
      <View style={styles.webContainer}>
        <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {label}
        </Text>
        <input
          type="date"
          value={value}
          onChange={(e) => onChangeDate(e.target.value)}
          style={webInputStyles}
        />
      </View>
    );
  }

  return (
    <>
      <TextInput
        label={label}
        value={value}
        mode="outlined"
        placeholder="YYYY-MM-DD"
        style={styles.input}
        showSoftInputOnFocus={false}
        onPressIn={onTriggerPicker}
        right={
          value ? (
            <TextInput.Icon
              icon="close-circle-outline"
              onPress={() => onChangeDate("")}
            />
          ) : (
            <TextInput.Icon icon="calendar" onPress={onTriggerPicker} />
          )
        }
      />

      {showPicker && (
        <View style={styles.pickerWrapper}>
          <DateTimePicker
            value={parseDateSafely(value)}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={handleNativeChange}
          />
          {Platform.OS === "ios" && (
            <Button onPress={onClosePicker}>Confirm Date</Button>
          )}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 12,
  },
  sectionHeader: {
    fontWeight: "bold",
    marginBottom: 12,
  },
  input: {
    marginBottom: 12,
  },
  webContainer: {
    marginBottom: 4,
  },
  pickerWrapper: {
    marginBottom: 10,
  },
});