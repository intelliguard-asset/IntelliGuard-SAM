import { ConnectDeviceSection } from "@/components/asset-list/ConnectDeviceSection";
import { AssignmentSection } from "@/components/asset-list/form-sections/AssignmentSection";
import { BasicInfoSection } from "@/components/asset-list/form-sections/BasicInfoSection";
import { WarrantySection } from "@/components/asset-list/form-sections/WarrantySection";
import { LAYOUT } from "@/constants/theme";
import { useAssetForm } from "@/hooks/useAssetForm";
import { getCurrentUser } from "@/services/api.client";
import { fetchAssetBySerial, updateAsset } from "@/services/asset.service";
import { readAssignedUserId, sanitizeDate } from "@/utils/assetAdapter";
import { AssetPayload, AssetStatus } from "@/types/api";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { Button, IconButton, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

export default function EditAssetScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const theme = useTheme();

  const assetIdentifier = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [backendAssetId, setBackendAssetId] = useState<number | string | null>(null);
  const [originalStatus, setOriginalStatus] = useState<string>("Active");
  const [hasActiveAgent, setHasActiveAgent] = useState(false);
  const [showAgentConnect, setShowAgentConnect] = useState(false);
  const isAdmin = getCurrentUser()?.role === "Administrator";

  const {
    form,
    updateField,
    isFormValid,
    showPurchasePicker,
    setShowPurchasePicker,
    showWarrantyPicker,
    setShowWarrantyPicker,
    triggerPicker,
  } = useAssetForm();

  const loadExistingAsset = useCallback(async () => {
    if (!assetIdentifier) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await fetchAssetBySerial(assetIdentifier);

      const status = data.currentStatus || data.status || "Active";
      setOriginalStatus(status);

      const primaryId = data.assetId ?? data.id ?? data.serialNumber;
      setBackendAssetId(primaryId);
      setHasActiveAgent(Boolean(data.agent && !data.agent.isRevoked));

      // Hydrate form values
      updateField("serialNumber", data.serialNumber || "");
      updateField("model", data.modelName || data.model || "");
      updateField("manufacturer", data.manufacturer || "");
      updateField("status", status);
      updateField("location", data.location || "");
      const assignedUserId = readAssignedUserId(data);
      updateField("assignedUserId", assignedUserId);
      updateField(
        "assignedTo",
        data.assignedUser?.fullName ||
        (assignedUserId ? `User #${assignedUserId}` : "")
      );
      updateField("department", data.assignedUser?.department || data.department || "");
      updateField("purchaseDate", data.purchaseDate ? data.purchaseDate.split("T")[0] : "");
      updateField("warrantyDate", data.warrantyExpiry ? data.warrantyExpiry.split("T")[0] : "");
    } catch (err: any) {
      console.error("Failed to load asset for edit:", err);
      Alert.alert("Error", "Could not load asset details.");
    } finally {
      setLoading(false);
    }
  }, [assetIdentifier, updateField]);

  useEffect(() => {
    loadExistingAsset();
  }, [loadExistingAsset]);

  const handleExit = (updatedSerial?: string) => {
    const targetSerial = updatedSerial?.trim() || form.serialNumber?.trim() || assetIdentifier;

    if (updatedSerial && updatedSerial !== assetIdentifier) {
      router.replace({
        pathname: "/asset/[id]",
        params: { id: targetSerial },
      });
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace({
        pathname: "/asset/[id]",
        params: { id: targetSerial },
      });
    }
  };

  const handleSave = async () => {
    if (!backendAssetId) {
      Alert.alert("Error", "Asset ID is missing.");
      return;
    }

    try {
      setSubmitting(true);

      const finalSerial = form.serialNumber.trim();

      const statusToSend =
        originalStatus === "Stolen"
          ? undefined
          : ((form.status as AssetStatus) || "Active");

      const payload: AssetPayload = {
        serialNumber: finalSerial,
        modelName: form.model.trim(),
        manufacturer: form.manufacturer?.trim() || "Unknown",
        location: form.location?.trim() || "",
        assignedUserId: Number(form.assignedUserId) || 0,
        purchaseDate: sanitizeDate(form.purchaseDate),
        warrantyExpiry: sanitizeDate(form.warrantyDate),
        currentStatus: statusToSend,
      };

      await updateAsset(backendAssetId, payload);

      handleExit(finalSerial);
    } catch (err: any) {
      console.error("Failed to update asset:", err);
      Alert.alert("Update Failed", err.message || "Failed to update asset.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!backendAssetId) {
    return (
      <SafeAreaView
        edges={["top"]}
        style={[styles.center, { backgroundColor: theme.colors.background }]}
      >
        <IconButton icon="alert-circle" size={48} iconColor={theme.colors.error} />
        <Text variant="headlineSmall" style={{ color: theme.colors.onBackground }}>
          Asset Not Found
        </Text>
        <Button
          mode="contained"
          onPress={() => router.replace("/(tabs)")}
          style={{ marginTop: 20 }}
        >
          Go Back to List
        </Button>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={["top"]}
      style={[
        styles.mainContainer,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <View
          style={[
            styles.subHeader,
            { borderBottomColor: theme.colors.outlineVariant },
          ]}
        >
          <View style={styles.subHeaderInner}>
            <IconButton icon="arrow-left" size={24} onPress={() => handleExit()} />
            <View>
              <Text variant="headlineSmall" style={styles.title}>
                Edit Asset
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Update asset information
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

          {isAdmin &&
            (showAgentConnect ? (
              <ConnectDeviceSection allowReenroll={hasActiveAgent} />
            ) : (
              <Button
                mode="outlined"
                icon="laptop"
                onPress={() => setShowAgentConnect(true)}
                style={styles.agentButton}
              >
                {hasActiveAgent
                  ? "Re-enroll Windows Agent"
                  : "Connect Windows Agent"}
              </Button>
            ))}

          <View style={styles.bottomActions}>
            <Button
              mode="outlined"
              onPress={() => handleExit()}
              disabled={submitting}
              style={styles.bottomButton}
            >
              Cancel
            </Button>

            <Button
              mode="contained"
              icon="content-save-outline"
              disabled={!isFormValid || submitting}
              loading={submitting}
              onPress={handleSave}
              style={styles.bottomButton}
            >
              {submitting ? "Saving..." : "Save Changes"}
            </Button>
          </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  title: { fontWeight: "bold" },
  scrollContent: { padding: 16, paddingBottom: 60 },
  formContainer: {
    width: "100%",
    maxWidth: LAYOUT.FORM_MAX_WIDTH,
    alignSelf: "center",
  },
  agentButton: { marginBottom: 16, borderRadius: 8 },
  bottomActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
    gap: 12,
  },
  bottomButton: { flex: 1, borderRadius: 8 },
});