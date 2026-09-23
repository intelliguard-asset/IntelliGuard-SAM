import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { Platform, StyleSheet, View } from "react-native";
import { Button, Card, Text, TextInput, useTheme } from "react-native-paper";

interface WarrantySectionProps {
  form: {
    purchaseDate?: string;
    warrantyDate?: string;
    [key: string]: any;
  };
  updateField: (field: string, value: string) => void;
  showPurchasePicker: boolean;
  setShowPurchasePicker: (val: boolean) => void;
  showWarrantyPicker: boolean;
  setShowWarrantyPicker: (val: boolean) => void;
  triggerPicker: (type: "purchase" | "warranty") => void;
}

// Safely format local date to YYYY-MM-DD without UTC day-shift
const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Safe date parser fallback
const parseDateSafely = (dateStr?: string): Date => {
  if (!dateStr) return new Date();
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

export const WarrantySection = ({
  form,
  updateField,
  showPurchasePicker,
  setShowPurchasePicker,
  showWarrantyPicker,
  setShowWarrantyPicker,
  triggerPicker,
}: WarrantySectionProps) => {
  const theme = useTheme();
  const isWeb = Platform.OS === "web";

  const onNativeDateChange = (
    event: DateTimePickerEvent,
    selectedDate?: Date,
    isWarranty = false,
  ) => {
    if (Platform.OS === "android") {
      if (isWarranty) {
        setShowWarrantyPicker(false);
      } else {
        setShowPurchasePicker(false);
      }
    }

    if (event.type === "set" && selectedDate) {
      const formatted = formatLocalDate(selectedDate);
      updateField(isWarranty ? "warrantyDate" : "purchaseDate", formatted);
    }
  };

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
    colorScheme: theme.dark ? "dark" : "light",
  };

  return (
    <Card style={styles.card} elevation={1}>
      <Card.Content>
        <Text variant="titleMedium" style={styles.sectionHeader}>
          Purchase & Warranty
        </Text>

        {/* --- PURCHASE DATE --- */}
        {isWeb ? (
          <View style={styles.webContainer}>
            <Text
              variant="labelMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Purchase Date
            </Text>
            <input
              type="date"
              value={form.purchaseDate || ""}
              onChange={(e) => updateField("purchaseDate", e.target.value)}
              style={webInputStyles}
            />
          </View>
        ) : (
          <>
            <TextInput
              label="Purchase Date"
              value={form.purchaseDate || ""}
              mode="outlined"
              placeholder="YYYY-MM-DD"
              style={styles.input}
              showSoftInputOnFocus={false}
              onPressIn={() => triggerPicker("purchase")}
              right={
                <TextInput.Icon
                  icon="calendar"
                  onPress={() => triggerPicker("purchase")}
                />
              }
            />

            {showPurchasePicker && (
              <View style={styles.pickerWrapper}>
                <DateTimePicker
                  value={parseDateSafely(form.purchaseDate)}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={(e, d) => onNativeDateChange(e, d, false)}
                />
                {Platform.OS === "ios" && (
                  <Button onPress={() => setShowPurchasePicker(false)}>
                    Confirm Date
                  </Button>
                )}
              </View>
            )}
          </>
        )}

        {/* --- WARRANTY EXPIRY DATE --- */}
        {isWeb ? (
          <View style={styles.webContainer}>
            <Text
              variant="labelMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Warranty Expiry
            </Text>
            <input
              type="date"
              value={form.warrantyDate || ""}
              onChange={(e) => updateField("warrantyDate", e.target.value)}
              style={webInputStyles}
            />
          </View>
        ) : (
          <>
            <TextInput
              label="Warranty Expiry"
              value={form.warrantyDate || ""}
              mode="outlined"
              placeholder="YYYY-MM-DD"
              style={styles.input}
              showSoftInputOnFocus={false}
              onPressIn={() => triggerPicker("warranty")}
              right={
                <TextInput.Icon
                  icon="calendar"
                  onPress={() => triggerPicker("warranty")}
                />
              }
            />

            {showWarrantyPicker && (
              <View style={styles.pickerWrapper}>
                <DateTimePicker
                  value={parseDateSafely(form.warrantyDate)}
                  mode="date"
                  display={Platform.OS === "ios" ? "spinner" : "default"}
                  onChange={(e, d) => onNativeDateChange(e, d, true)}
                />
                {Platform.OS === "ios" && (
                  <Button onPress={() => setShowWarrantyPicker(false)}>
                    Confirm Date
                  </Button>
                )}
              </View>
            )}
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
