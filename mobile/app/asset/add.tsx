import { ConnectDeviceSection } from "@/components/asset-list/ConnectDeviceSection";
import { AssignmentSection } from "@/components/asset-list/form-sections/AssignmentSection";
import { BasicInfoSection } from "@/components/asset-list/form-sections/BasicInfoSection";
import { InvoiceSection } from "@/components/asset-list/form-sections/InvoiceSection";
import { WarrantySection } from "@/components/asset-list/form-sections/WarrantySection";
import { LAYOUT } from "@/constants/theme";
import { useAssetForm } from "@/hooks/useAssetForm";
import { getCurrentUser } from "@/services/api.client";
import { createAsset } from "@/services/asset.service";
import { AssetPayload, AssetStatus } from "@/types/api";
import { sanitizeDate } from "@/utils/assetAdapter";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, IconButton, SegmentedButtons, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

export default function AddAssetScreen() {
  const theme = useTheme();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const isAdmin = getCurrentUser()?.role === "Administrator";
  const [entryMode, setEntryMode] = useState<"manual" | "device">("manual");

  const {
    form,
    image,
    isScanning,
    processImage,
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
      router.replace("/(tabs)");
    }
  };

  const handleCreate = async () => {
    try {
      setSubmitting(true);

      const assignedId = Number(form.assignedUserId);

      const payload: AssetPayload = {
        serialNumber: form.serialNumber.trim(),
        modelName: form.model.trim(),
        manufacturer: form.manufacturer?.trim() || "Unknown",
        location: form.location?.trim() || "Lab",
        assignedUserId: assignedId > 0 ? assignedId : 0,
        purchaseDate: sanitizeDate(form.purchaseDate),
        warrantyExpiry: sanitizeDate(form.warrantyDate),
        currentStatus: (form.status as AssetStatus) || "Active",
      };

      await createAsset(payload);

      resetForm();
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)");
      }
    } catch (error: any) {
      console.error("Create Asset Failed:", error);
      Alert.alert(
        "Creation Failed",
        error.message || "Failed to create asset. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.mainContainer, { backgroundColor: theme.colors.background }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardContainer}
      >
        <View
          style={[
            styles.subHeader,
            { borderBottomColor: theme.colors.outlineVariant },
          ]}
        >
          <View style={styles.subHeaderInner}>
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
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.formContainer}>
          {isAdmin && (
            <SegmentedButtons
              value={entryMode}
              onValueChange={(value) =>
                setEntryMode(value as "manual" | "device")
              }
              style={styles.modeSwitcher}
              buttons={[
                {
                  value: "manual",
                  label: "Manual / Invoice",
                  icon: "file-document-edit-outline",
                },
                {
                  value: "device",
                  label: "Connect Windows Device",
                  icon: "laptop",
                },
              ]}
            />
          )}

          {isAdmin && entryMode === "device" ? (
            <>
              <ConnectDeviceSection />
              <Button
                mode="outlined"
                onPress={handleExit}
                style={styles.bottomButton}
              >
                Done
              </Button>
            </>
          ) : (
            <>
              <InvoiceSection
                image={image}
                pickImage={pickImage}
                removeImage={removeImage}
                isScanning={isScanning}
                processImage={processImage}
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
                  disabled={submitting}
                  style={styles.bottomButton}
                >
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  icon="plus-box"
                  disabled={!isFormValid || submitting}
                  loading={submitting}
                  onPress={handleCreate}
                  style={styles.bottomButton}
                >
                  {submitting ? "Creating..." : "Create Asset"}
                </Button>
              </View>
            </>
          )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  keyboardContainer: {
    flex: 1,
  },
  subHeader: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
  },
  subHeaderInner: {
    width: "100%",
    maxWidth: LAYOUT.FORM_MAX_WIDTH,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
  },
  title: {
    fontWeight: "bold",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  formContainer: {
    width: "100%",
    maxWidth: LAYOUT.FORM_MAX_WIDTH,
    alignSelf: "center",
  },
  modeSwitcher: {
    marginBottom: 16,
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