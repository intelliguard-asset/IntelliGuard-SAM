import { fetchAssets } from "@/services/asset.service";
import { deleteUser, fetchUserById, updateUser } from "@/services/user.service";
import { UserPayload, UserSummary } from "@/types/api";
import { normalizeAsset, NormalizedAsset } from "@/utils/assetAdapter";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Avatar,
  Button,
  Card,
  Chip,
  Divider,
  HelperText,
  IconButton,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function EmployeeDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [employee, setEmployee] = useState<UserSummary | null>(null);
  const [assignedAssets, setAssignedAssets] = useState<NormalizedAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const populateForm = (user: UserSummary) => {
    setFullName(user.fullName || "");
    setEmail(user.email || "");
    setRole(user.role || "");
    setDepartment(user.department || "");
    setLocation(user.location || "");
  };

  const loadEmployeeDetails = useCallback(async () => {
    if (!id) return;

    try {
      setLoading(true);
      setErrorMessage(null);

      const [userData, allAssets] = await Promise.all([
        fetchUserById(id),
        fetchAssets().catch(() => []),
      ]);

      setEmployee(userData);
      populateForm(userData);

      // Match assets assigned to this employee by userId or fullName
      const normalized = allAssets.map(normalizeAsset);
      const userAssets = normalized.filter(
        (asset) =>
          String(asset.assignedUserId) === String(userData.userId) ||
          (userData.fullName &&
            asset.assignedTo?.toLowerCase() === userData.fullName.toLowerCase())
      );
      setAssignedAssets(userAssets);
    } catch (err: unknown) {
      console.error("Failed to load employee details:", err);
      const message =
        err instanceof Error ? err.message : "Failed to load employee details";
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEmployeeDetails();
  }, [loadEmployeeDetails]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/employeePage");
    }
  };

  const handleCancelEdit = () => {
    if (employee) populateForm(employee);
    setIsEditing(false);
  };

  const isEmailValid =
    !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isFormValid = fullName.trim().length > 0 && isEmailValid;

  const handleSave = async () => {
    if (!employee || !isFormValid) return;

    try {
      setSaving(true);

      const payload: UserPayload = {
        fullName: fullName.trim(),
        email: email.trim() || undefined,
        role: role.trim() || undefined,
        department: department.trim() || undefined,
        location: location.trim() || undefined,
      };

      const updated = await updateUser(employee.userId, payload);
      const merged: UserSummary = { ...employee, ...payload, ...updated };
      setEmployee(merged);
      populateForm(merged);
      setIsEditing(false);
    } catch (error: unknown) {
      console.error("Update Employee Failed:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to update employee. Please try again.";
      Alert.alert("Update Failed", message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!employee) return;

    const executeDelete = async () => {
      try {
        setDeleting(true);
        await deleteUser(employee.userId);
        handleBack();
      } catch (error: unknown) {
        console.error("Delete Employee Failed:", error);
        const message =
          error instanceof Error
            ? error.message
            : "Failed to delete employee. Ensure no assets are locked to this user.";
        Alert.alert("Delete Failed", message);
      } finally {
        setDeleting(false);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm(`Remove ${employee.fullName} from the directory?`)) {
        executeDelete();
      }
    } else {
      Alert.alert(
        "Delete Employee",
        `Are you sure you want to remove ${employee.fullName}?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: executeDelete },
        ]
      );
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
        {/* Sub-Header */}
        <View style={styles.subHeader}>
          <IconButton icon="arrow-left" size={24} onPress={handleBack} />
          <View style={styles.headerText}>
            <Text
              variant="headlineSmall"
              style={[styles.title, { color: theme.colors.onSurface }]}
            >
              {isEditing ? "Edit Employee" : "Employee Profile"}
            </Text>
            {employee && (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Employee ID #{employee.userId}
              </Text>
            )}
          </View>

          {!loading && employee && !isEditing && (
            <Button
              mode="contained-tonal"
              icon="pencil"
              onPress={() => setIsEditing(true)}
            >
              Edit
            </Button>
          )}
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={theme.colors.primary}
            style={styles.loader}
          />
        ) : errorMessage || !employee ? (
          <View style={styles.errorContainer}>
            <Text style={{ color: theme.colors.error, marginBottom: 12 }}>
              {errorMessage || "Employee not found"}
            </Text>
            <Button mode="outlined" onPress={loadEmployeeDetails}>
              Retry
            </Button>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.centerWrapper}>
              <View style={styles.contentContainer}>
                {isEditing ? (
                  /* EDIT MODE */
                  <>
                    <Card
                      mode="outlined"
                      style={[
                        styles.card,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.outlineVariant,
                        },
                      ]}
                    >
                      <Card.Title
                        title="Edit Employee Details"
                        titleVariant="titleMedium"
                      />
                      <Card.Content style={styles.inputGroup}>
                        <View>
                          <TextInput
                            label="Full Name *"
                            mode="outlined"
                            value={fullName}
                            onChangeText={setFullName}
                            autoCapitalize="words"
                            left={<TextInput.Icon icon="account" />}
                          />
                          <HelperText type="info" visible={!fullName.trim()}>
                            Full name is required
                          </HelperText>
                        </View>

                        <View>
                          <TextInput
                            label="Email Address"
                            mode="outlined"
                            value={email}
                            onChangeText={setEmail}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            error={!isEmailValid}
                            left={<TextInput.Icon icon="email-outline" />}
                          />
                          {!isEmailValid && (
                            <HelperText type="error" visible={!isEmailValid}>
                              Please enter a valid email address
                            </HelperText>
                          )}
                        </View>

                        <TextInput
                          label="Role / Job Title"
                          mode="outlined"
                          value={role}
                          onChangeText={setRole}
                          autoCapitalize="words"
                          left={<TextInput.Icon icon="briefcase-outline" />}
                        />

                        <TextInput
                          label="Department"
                          mode="outlined"
                          value={department}
                          onChangeText={setDepartment}
                          autoCapitalize="words"
                          left={<TextInput.Icon icon="domain" />}
                        />

                        <TextInput
                          label="Location"
                          mode="outlined"
                          value={location}
                          onChangeText={setLocation}
                          autoCapitalize="words"
                          left={<TextInput.Icon icon="map-marker-outline" />}
                        />
                      </Card.Content>
                    </Card>

                    <View style={styles.bottomActions}>
                      <Button
                        mode="outlined"
                        onPress={handleCancelEdit}
                        disabled={saving}
                        style={styles.bottomButton}
                      >
                        Cancel
                      </Button>
                      <Button
                        mode="contained"
                        icon="content-save"
                        disabled={!isFormValid || saving}
                        loading={saving}
                        onPress={handleSave}
                        style={styles.bottomButton}
                      >
                        {saving ? "Saving..." : "Save Changes"}
                      </Button>
                    </View>
                  </>
                ) : (
                  /* VIEW MODE */
                  <>
                    <Card
                      mode="outlined"
                      style={[
                        styles.card,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.outlineVariant,
                        },
                      ]}
                    >
                      <Card.Content style={styles.profileHeader}>
                        <Avatar.Text
                          size={56}
                          label={getInitials(employee.fullName)}
                          style={{
                            backgroundColor: theme.colors.primaryContainer,
                          }}
                          color={theme.colors.onPrimaryContainer}
                        />
                        <View style={styles.profileTitleBlock}>
                          <Text
                            variant="titleLarge"
                            style={{
                              fontWeight: "bold",
                              color: theme.colors.onSurface,
                            }}
                          >
                            {employee.fullName}
                          </Text>
                          <Text
                            variant="bodyMedium"
                            style={{ color: theme.colors.onSurfaceVariant }}
                          >
                            {employee.role || "Team Member"}
                          </Text>
                        </View>
                      </Card.Content>

                      <Divider />

                      <Card.Content style={styles.detailsGrid}>
                        <View style={styles.detailRow}>
                          <Text
                            variant="labelMedium"
                            style={{ color: theme.colors.onSurfaceVariant }}
                          >
                            Email
                          </Text>
                          <Text
                            variant="bodyLarge"
                            style={{ color: theme.colors.onSurface }}
                          >
                            {employee.email || "Not provided"}
                          </Text>
                        </View>

                        <View style={styles.detailRow}>
                          <Text
                            variant="labelMedium"
                            style={{ color: theme.colors.onSurfaceVariant }}
                          >
                            Department
                          </Text>
                          <Text
                            variant="bodyLarge"
                            style={{ color: theme.colors.onSurface }}
                          >
                            {employee.department || "Unassigned"}
                          </Text>
                        </View>

                        <View style={styles.detailRow}>
                          <Text
                            variant="labelMedium"
                            style={{ color: theme.colors.onSurfaceVariant }}
                          >
                            Location
                          </Text>
                          <Text
                            variant="bodyLarge"
                            style={{ color: theme.colors.onSurface }}
                          >
                            {employee.location || "Not specified"}
                          </Text>
                        </View>
                      </Card.Content>
                    </Card>

                    {/* Assigned Assets Section */}
                    <Card
                      mode="outlined"
                      style={[
                        styles.card,
                        {
                          backgroundColor: theme.colors.surface,
                          borderColor: theme.colors.outlineVariant,
                        },
                      ]}
                    >
                      <Card.Title
                        title={`Assigned Assets (${assignedAssets.length})`}
                        titleVariant="titleMedium"
                      />
                      <Card.Content>
                        {assignedAssets.length === 0 ? (
                          <Text
                            variant="bodyMedium"
                            style={{ color: theme.colors.onSurfaceVariant }}
                          >
                            No assets currently assigned to this employee.
                          </Text>
                        ) : (
                          <View style={styles.assetList}>
                            {assignedAssets.map((asset) => (
                              <Card
                                key={asset.serialNumber}
                                mode="contained"
                                onPress={() =>
                                  router.push({
                                    pathname: "/asset/[id]",
                                    params: { id: asset.serialNumber },
                                  })
                                }
                                style={styles.assetItem}
                              >
                                <Card.Content style={styles.assetItemContent}>
                                  <View style={{ flex: 1 }}>
                                    <Text
                                      variant="titleSmall"
                                      style={{ fontWeight: "600" }}
                                    >
                                      {asset.model}
                                    </Text>
                                    <Text
                                      variant="bodySmall"
                                      style={{
                                        color: theme.colors.onSurfaceVariant,
                                      }}
                                    >
                                      SN: {asset.serialNumber}
                                    </Text>
                                  </View>
                                  <Chip compact>{asset.status}</Chip>
                                </Card.Content>
                              </Card>
                            ))}
                          </View>
                        )}
                      </Card.Content>
                    </Card>

                    {/* Delete Action */}
                    <Button
                      mode="outlined"
                      icon="delete-outline"
                      textColor={theme.colors.error}
                      loading={deleting}
                      disabled={deleting}
                      onPress={confirmDelete}
                      style={[
                        styles.deleteButton,
                        { borderColor: theme.colors.error },
                      ]}
                    >
                      Delete Employee
                    </Button>
                  </>
                )}
              </View>
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1 },
  keyboardContainer: { flex: 1 },
  subHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 8,
    paddingRight: 16,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontWeight: "bold",
  },
  loader: {
    marginTop: 48,
  },
  errorContainer: {
    marginTop: 48,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  centerWrapper: {
    width: "100%",
    alignItems: "center",
  },
  contentContainer: {
    width: "100%",
    maxWidth: 800,
  },
  card: {
    borderRadius: 12,
    marginBottom: 16,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 16,
  },
  profileTitleBlock: {
    flex: 1,
  },
  detailsGrid: {
    paddingTop: 16,
    gap: 14,
  },
  detailRow: {
    gap: 2,
  },
  inputGroup: {
    gap: 12,
  },
  assetList: {
    gap: 10,
  },
  assetItem: {
    borderRadius: 8,
  },
  assetItemContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  bottomActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
    gap: 12,
  },
  bottomButton: {
    flex: 1,
    borderRadius: 8,
  },
  deleteButton: {
    borderRadius: 8,
    marginTop: 4,
  },
});