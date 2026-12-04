import { login } from "@/services/auth.service";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput as NativeTextInput,
  View,
} from "react-native";
import {
  Button,
  Chip,
  HelperText,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";

/**
 * Login screen handling authentication credentials, inline input validation,
 * secure password toggling, and development account shortcuts.
 */
export default function LoginScreen() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const theme = useTheme();
  const router = useRouter();
  const passwordInputRef = useRef<NativeTextInput>(null);

  /**
   * Clears active error messaging when the user edits input fields.
   */
  const handleInputChange = (
    setter: React.Dispatch<React.SetStateAction<string>>,
    value: string
  ) => {
    setter(value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  /**
   * Validates form input, invokes the authentication service,
   * and routes to the main app dashboard on success.
   */
  const handleLogin = async () => {
    Keyboard.dismiss();

    const trimmedIdentifier = identifier.trim();
    const trimmedPassword = password.trim();

    if (!trimmedIdentifier || !trimmedPassword) {
      setErrorMessage("Please enter both username/email and password.");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage(null);

      await login(trimmedIdentifier, trimmedPassword);
      router.replace("/(tabs)");
    } catch (err: unknown) {
      console.error("Login failed:", err);
      const message =
        err instanceof Error
          ? err.message
          : "Invalid credentials or unable to connect to the server.";
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Pre-fills credentials for rapid testing in development environments.
   */
  const handleSelectDevAccount = (user: string, pass: string) => {
    setIdentifier(user);
    setPassword(pass);
    setErrorMessage(null);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={[
        styles.mainContainer,
        { backgroundColor: theme.colors.background },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Surface
          style={[
            styles.loginCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
          elevation={1}
        >
          {/* Brand Logo & Header */}
          <View style={styles.logoContainer}>
            <Image
              source={require("@/assets/images/intelliGuardLogoWithText.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <View style={styles.textContainer}>
            <Text
              variant="headlineSmall"
              style={[styles.title, { color: theme.colors.onSurface }]}
            >
              Smart Asset Manager
            </Text>

            <Text
              variant="bodyMedium"
              style={[
                styles.subtitle,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              Sign in to your account
            </Text>
          </View>

          {/* Validation & Server Error Feedback */}
          {errorMessage && (
            <HelperText
              type="error"
              visible={Boolean(errorMessage)}
              style={styles.helperText}
            >
              {errorMessage}
            </HelperText>
          )}

          {/* Credential Inputs */}
          <TextInput
            label="Username or Email"
            value={identifier}
            mode="outlined"
            onChangeText={(text) => handleInputChange(setIdentifier, text)}
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            textContentType="username"
            disabled={loading}
            returnKeyType="next"
            onSubmitEditing={() => passwordInputRef.current?.focus()}
            left={<TextInput.Icon icon="account-outline" />}
          />

          <TextInput
            ref={passwordInputRef}
            label="Password"
            value={password}
            mode="outlined"
            secureTextEntry={!isPasswordVisible}
            onChangeText={(text) => handleInputChange(setPassword, text)}
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="current-password"
            textContentType="password"
            disabled={loading}
            returnKeyType="done"
            onSubmitEditing={handleLogin}
            left={<TextInput.Icon icon="lock-outline" />}
            right={
              <TextInput.Icon
                icon={isPasswordVisible ? "eye-off" : "eye"}
                onPress={() => setIsPasswordVisible(!isPasswordVisible)}
                forceTextInputFocus={false}
              />
            }
          />

          {/* Submission Action */}
          <Button
            mode="contained"
            onPress={handleLogin}
            loading={loading}
            disabled={loading}
            style={styles.button}
            contentStyle={styles.buttonContent}
            labelStyle={styles.buttonLabel}
          >
            {loading ? "Signing In..." : "Sign In"}
          </Button>

          {/* Development Quick-Fill Shortcuts */}
          {__DEV__ && (
            <DevTestCredentials onSelectAccount={handleSelectDevAccount} />
          )}
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/**
 * Dev-only shortcut bar for rapid credential switching.
 */
function DevTestCredentials({
  onSelectAccount,
}: {
  onSelectAccount: (user: string, pass: string) => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.quickFillContainer}>
      <Text
        variant="labelSmall"
        style={{ color: theme.colors.outline, marginBottom: 6 }}
      >
        Quick Fill Test Accounts:
      </Text>
      <View style={styles.chipRow}>
        <Chip
          compact
          onPress={() => onSelectAccount("admin_01", "Admin123!")}
        >
          admin_01
        </Chip>
        <Chip
          compact
          onPress={() => onSelectAccount("staff_johnd", "Staff123!")}
        >
          staff_johnd
        </Chip>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 16,
  },
  loginCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 28,
    paddingVertical: 32,
  },
  logoContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: 180,
    marginBottom: 8,
  },
  logo: {
    width: 220,
    height: 180,
  },
  textContainer: {
    marginBottom: 20,
  },
  title: {
    textAlign: "center",
    fontWeight: "800",
    marginBottom: 4,
  },
  subtitle: {
    textAlign: "center",
    opacity: 0.7,
  },
  helperText: {
    textAlign: "center",
    marginBottom: 8,
  },
  input: {
    marginBottom: 16,
  },
  button: {
    marginTop: 8,
    borderRadius: 12,
  },
  buttonContent: {
    height: 56,
  },
  buttonLabel: {
    fontWeight: "bold",
    fontSize: 16,
  },
  quickFillContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
  },
});