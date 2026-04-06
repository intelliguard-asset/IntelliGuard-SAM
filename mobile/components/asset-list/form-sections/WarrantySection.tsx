import DateTimePicker from "@react-native-community/datetimepicker";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Button, Card, Text, TextInput } from "react-native-paper";

interface WarrantySectionProps {
  form: any;
  updateField: (field: any, value: any) => void;
  showPurchasePicker: boolean;
  setShowPurchasePicker: (val: boolean) => void;
  showWarrantyPicker: boolean;
  setShowWarrantyPicker: (val: boolean) => void;
  triggerPicker: (type: "purchase" | "warranty") => void;
}

export const WarrantySection = ({
  form,
  updateField,
  showPurchasePicker,
  setShowPurchasePicker,
  showWarrantyPicker,
  setShowWarrantyPicker,
  triggerPicker,
}: WarrantySectionProps) => {
  const onDateChange = (
    event: any,
    selectedDate?: Date,
    isWarranty = false,
  ) => {
    if (Platform.OS === "android") {
      isWarranty ? setShowWarrantyPicker(false) : setShowPurchasePicker(false);
    }

    if (selectedDate) {
      const formatted = selectedDate.toISOString().split("T")[0];
      updateField(isWarranty ? "warrantyDate" : "purchaseDate", formatted);
    }
  };

  return (
    <Card style={styles.card} elevation={1}>
      <Card.Content>
        <Text variant="titleMedium" style={styles.sectionHeader}>
          Purchase & Warranty
        </Text>

        <TextInput
          label="Purchase Date"
          value={form.purchaseDate}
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
              value={
                form.purchaseDate ? new Date(form.purchaseDate) : new Date()
              }
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(e, d) => onDateChange(e, d, false)}
            />
            {Platform.OS === "ios" && (
              <Button onPress={() => setShowPurchasePicker(false)}>
                Confirm Date
              </Button>
            )}
          </View>
        )}

        <TextInput
          label="Warranty Expiry"
          value={form.warrantyDate}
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
              value={
                form.warrantyDate ? new Date(form.warrantyDate) : new Date()
              }
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(e, d) => onDateChange(e, d, true)}
            />
            {Platform.OS === "ios" && (
              <Button onPress={() => setShowWarrantyPicker(false)}>
                Confirm Date
              </Button>
            )}
          </View>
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
  pickerWrapper: {
    marginBottom: 10,
  },
});
