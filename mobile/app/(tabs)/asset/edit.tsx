import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";

// Logic & Data
import { MOCK_ASSETS } from "@/constants/MockData";
import { useAssetForm } from "@/hooks/useAssetForm";

// Component Sections
import { AssignmentSection } from "@/components/asset-list/form-sections/AssignmentSection";
import { BasicInfoSection } from "@/components/asset-list/form-sections/BasicInfoSection";
import { WarrantySection } from "@/components/asset-list/form-sections/WarrantySection";

export default function EditAssetScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const theme = useTheme();

  const assetId = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);
  const existingAsset = useMemo(
    () => MOCK_ASSETS.find((a) => a.serialNumber === assetId),
    [assetId],
  );

  const {
    form,
    updateField,
    isFormValid,
    showPurchasePicker,
    setShowPurchasePicker,
    showWarrantyPicker,
    setShowWarrantyPicker,
    triggerPicker,
  } = useAssetForm(existingAsset);

  const handleExit = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: "/asset/[id]" as any,
        params: { id: assetId ?? "" },
      });
    }
  };

  const handleSave = () => {
    console.log("Saving changes for Serial:", form.serialNumber);
    // DATABASE TODO: update asset info via API call
    handleExit();
  };

  if (!existingAsset) {
    return (
      <View
        style={[styles.center, { backgroundColor: theme.colors.background }]}
      >
        <IconButton
          icon="alert-circle"
          size={48}
          iconColor={theme.colors.error}
        />
        <Text
          variant="headlineSmall"
          style={{ color: theme.colors.onBackground }}
        >
          Asset Not Found
        </Text>
        <Button
          mode="contained"
          onPress={() => router.replace("/AssetList" as any)}
          style={{ marginTop: 20 }}
        >
          Go Back to List
        </Button>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1 }}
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
            <Text variant="headlineSmall" style={styles.title}>
              Edit Asset
            </Text>
            <Text variant="bodySmall">Update asset information</Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <BasicInfoSection
            form={form}
            updateField={updateField}
            isEdit={true}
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
              icon="content-save-outline"
              disabled={!isFormValid}
              onPress={handleSave}
              style={styles.bottomButton}
            >
              Save Changes
            </Button>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  subHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  title: { fontWeight: "bold" },
  scrollContent: { padding: 16, paddingBottom: 60 },
  bottomActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    gap: 12,
  },
  bottomButton: { flex: 1, borderRadius: 8 },
});
