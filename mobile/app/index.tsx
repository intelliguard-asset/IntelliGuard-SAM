import { getAuthToken } from "@/services/api.client";
import { Redirect } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ActivityIndicator, useTheme } from "react-native-paper";

/**
 * Root routing splash screen.
 * Validates the user's persisted session and gates navigation
 * between public authentication and protected application tabs.
 */
export default function RootIndex() {
  const theme = useTheme();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    async function verifySession() {
      try {
        // Await token retrieval in case storage lookup is asynchronous
        const token = (await getAuthToken?.()) || null;
        setIsAuthenticated(Boolean(token));
      } catch (err) {
        setIsAuthenticated(false);
      } finally {
        setCheckingAuth(false);
      }
    }

    verifySession();
  }, []);

  // Display centered loader while checking cached authentication credentials
  if (checkingAuth) {
    return (
      <View
        style={[
          styles.loadingContainer,
          { backgroundColor: theme.colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  // Route to login if unauthenticated; otherwise proceed to app tabs
  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});