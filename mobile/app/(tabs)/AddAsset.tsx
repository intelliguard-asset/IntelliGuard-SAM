import { AssignmentSection } from "@/components/asset-list/form-sections/AssignmentSection";
import { BasicInfoSection } from "@/components/asset-list/form-sections/BasicInfoSection";
import { InvoiceSection } from "@/components/asset-list/form-sections/InvoiceSection";
import { WarrantySection } from "@/components/asset-list/form-sections/WarrantySection";
import { useAssetForm } from "@/hooks/useAssetForm";
import { useRouter } from "expo-router";
import React from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";

export default function AddAssetScreen() {
  const theme = useTheme();
  const router = useRouter();

  const {
    form,
    image,
    removeImage,
    updateField,
    isFormValid,
    triggerPicker,
    pickImage,
    resetForm,
    showPurchasePicker,
    setShowPurchasePicker,
    showWarrantyPicker,
    setShowWarrantyPicker,
  } = useAssetForm();

  const handleExit = () => {
    resetForm();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/AssetList" as any);
    }
  };

  const handleCreate = () => {
    console.log("Submitting to Team Database:", form);
    // Add your API call here to save the new asset
    handleExit();
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={styles.keyboardContainer}
    >
      <View
        style={[
          styles.mainContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <View style={styles.subHeader}>
          <IconButton icon="arrow-left" size={24} onPress={handleExit} />
          <View>
            <Text
              variant="headlineSmall"
              style={[styles.title, { color: theme.colors.onSurface }]}
            >
              Add New Asset
            </Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Register a new asset in the system
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <InvoiceSection
            image={image}
            pickImage={pickImage}
            removeImage={removeImage}
          />

          <BasicInfoSection
            form={form}
            updateField={updateField}
            isEdit={false}
          />

          <AssignmentSection form={form} updateField={updateField} />

          <WarrantySection
            form={form}
            updateField={updateField}
            showPurchasePicker={showPurchasePicker}
            setShowPurchasePicker={setShowPurchasePicker}
            showWarrantyPicker={showWarrantyPicker}
            setShowWarrantyPicker={setShowWarrantyPicker}
            triggerPicker={triggerPicker}
          />

          <View style={styles.bottomActions}>
            <Button
              mode="outlined"
              onPress={handleExit}
              style={styles.bottomButton}
            >
              Cancel
            </Button>
            <Button
              mode="contained"
              icon="plus-box"
              disabled={!isFormValid}
              onPress={handleCreate}
              style={styles.bottomButton}
            >
              Create Asset
            </Button>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },
  mainContainer: {
    flex: 1,
  },
  subHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  title: {
    fontWeight: "bold",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  bottomActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    gap: 12,
  },
  bottomButton: {
    flex: 1,
    borderRadius: 8,
  },
});