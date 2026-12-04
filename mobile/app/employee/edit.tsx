import { LAYOUT } from "@/constants/theme";
import { fetchUserById, updateUser } from "@/services/user.service";
import { UserPayload } from "@/types/api";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  Button,
  Card,
  HelperText,
  IconButton,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

export default function EditEmployeeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams();

  const employeeId = useMemo(() => (Array.isArray(id) ? id[0] : id), [id]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");

  const loadEmployee = useCallback(async () => {
    if (!employeeId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const user = await fetchUserById(employeeId);
      setFullName(user.fullName || "");
      setEmail(user.email || "");
      setRole(user.role || "");
      setDepartment(user.department || "");
      setLocation(user.location || "");
    } catch (error: unknown) {
      console.error("Failed to load employee:", error);
      const message =
        error instanceof Error ? error.message : "Failed to load employee.";
      Alert.alert("Load Error", message);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    loadEmployee();
  }, [loadEmployee]);

  const isEmailValid =
    !email.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isFormValid = fullName.trim().length > 0 && isEmailValid;

  const handleExit = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)/employeePage");
    }
  };

  const handleSave = async () => {
    if (!employeeId || !isFormValid) return;

    try {
      setSubmitting(true);

      const payload: UserPayload = {
        fullName: fullName.trim(),
        email: email.trim() || null,
        role: role.trim() || null,
        department: department.trim() || null,
        location: location.trim() || null,
      };

      await updateUser(employeeId, payload);
      handleExit();
    } catch (error: unknown) {
      console.error("Update Employee Failed:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to update employee. Please try again.";
      Alert.alert("Update Failed", message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View
        style={[
          styles.centerContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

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
                Edit Employee
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Update employee profile details
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.centerWrapper}>
            <View style={styles.formContainer}>
              <Card
                mode="outlined"
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
              >
                <Card.Title
                  title="Employee Information"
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

              {/* Bottom Action Buttons */}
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
                  icon="content-save"
                  disabled={!isFormValid || submitting}
                  loading={submitting}
                  onPress={handleSave}
                  style={styles.bottomButton}
                >
                  {submitting ? "Saving..." : "Save Changes"}
                </Button>
              </View>
            </View>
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
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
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
  centerWrapper: {
    width: "100%",
    alignItems: "center",
  },
  formContainer: {
    width: "100%",
    maxWidth: 800,
  },
  sectionCard: {
    borderRadius: 12,
    marginBottom: 16,
  },
  inputGroup: {
    gap: 12,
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
});