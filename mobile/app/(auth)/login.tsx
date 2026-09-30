import { login } from "@/constants/api";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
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

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const theme = useTheme();
  const router = useRouter();

  const handleLogin = async () => {
    if (!identifier.trim() || !password.trim()) {
      setErrorMessage("Please enter both username/email and password.");
      return;
    }

    try {
      setLoading(true);
      setErrorMessage(null);

      await login(identifier.trim(), password);

      router.replace("/(tabs)");
    } catch (err: any) {
      console.error("Login failed:", err);
      setErrorMessage(
        err.message || "Invalid credentials or unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  const fillTestCredentials = (user: string, pass: string) => {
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
            { backgroundColor: theme.colors.elevation.level1 },
          ]}
          elevation={2}
        >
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

          {errorMessage && (
            <HelperText type="error" visible={!!errorMessage} style={styles.helperText}>
              {errorMessage}
            </HelperText>
          )}

          <TextInput
            label="Username or Email"
            value={identifier}
            mode="outlined"
            onChangeText={(text) => {
              setIdentifier(text);
              if (errorMessage) setErrorMessage(null);
            }}
            style={styles.input}
            keyboardType="default"
            autoCapitalize="none"
            autoCorrect={false}
            disabled={loading}
            left={<TextInput.Icon icon="account-outline" />}
          />

          <TextInput
            label="Password"
            value={password}
            mode="outlined"
            secureTextEntry={!isPasswordVisible}
            onChangeText={(text) => {
              setPassword(text);
              if (errorMessage) setErrorMessage(null);
            }}
            style={styles.input}
            autoCapitalize="none"
            autoCorrect={false}
            disabled={loading}
            left={<TextInput.Icon icon="lock-outline" />}
            right={
              <TextInput.Icon
                icon={isPasswordVisible ? "eye-off" : "eye"}
                onPress={() => setIsPasswordVisible(!isPasswordVisible)}
                forceTextInputFocus={false}
              />
            }
          />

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

          {/* Quick-fill helper chips for local development */}
          <View style={styles.quickFillContainer}>
            <Text variant="labelSmall" style={{ color: theme.colors.outline, marginBottom: 6 }}>
              Quick Fill Test Accounts:
            </Text>
            <View style={styles.chipRow}>
              <Chip
                compact
                onPress={() => fillTestCredentials("admin_01", "Admin123!")}
              >
                admin_01
              </Chip>
              <Chip
                compact
                onPress={() => fillTestCredentials("staff_johnd", "Staff123!")}
              >
                staff_johnd
              </Chip>
            </View>
          </View>
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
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
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingBottom: 28,
    paddingTop: 0,
  },
  logoContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: 260,
    marginTop: -10,
  },
  logo: {
    width: 300,
    height: 300,
  },
  textContainer: {
    marginTop: -30,
    marginBottom: 16,
  },
  title: {
    textAlign: "center",
    fontWeight: "800",
    marginBottom: 2,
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