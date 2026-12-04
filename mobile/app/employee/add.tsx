import { LAYOUT } from "@/constants/theme";
import { createUser } from "@/services/user.service";
import { UserPayload } from "@/types/api";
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

export default function AddEmployeeScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

  const handleCreate = async () => {
    if (!isFormValid) return;

    try {
      setSubmitting(true);

      const payload: UserPayload = {
        fullName: fullName.trim(),
        email: email.trim() || undefined,
        role: role.trim() || undefined,
        department: department.trim() || undefined,
        location: location.trim() || undefined,
      };

      await createUser(payload);
      handleExit();
    } catch (error: unknown) {
      console.error("Create Employee Failed:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Failed to create employee. Please try again.";
      Alert.alert("Creation Failed", message);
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
                Add New Employee
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Register a new employee in the directory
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
                      placeholder="e.g., Jordan Taylor"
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
                      placeholder="e.g., jordan.taylor@company.com"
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
                    placeholder="e.g., Systems Analyst"
                    autoCapitalize="words"
                    left={<TextInput.Icon icon="briefcase-outline" />}
                  />

                  <TextInput
                    label="Department"
                    mode="outlined"
                    value={department}
                    onChangeText={setDepartment}
                    placeholder="e.g., IT Operations"
                    autoCapitalize="words"
                    left={<TextInput.Icon icon="domain" />}
                  />

                  <TextInput
                    label="Location"
                    mode="outlined"
                    value={location}
                    onChangeText={setLocation}
                    placeholder="e.g., Building A - Floor 2"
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
                  icon="account-plus"
                  disabled={!isFormValid || submitting}
                  loading={submitting}
                  onPress={handleCreate}
                  style={styles.bottomButton}
                >
                  {submitting ? "Creating..." : "Create Employee"}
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