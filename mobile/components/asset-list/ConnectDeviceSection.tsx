import { createEnrollmentToken } from "@/services/asset.service";
import { EnrollmentTokenResponse } from "@/types/api";
import React, { useEffect, useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Card,
  Text,
  useTheme,
} from "react-native-paper";

interface ConnectDeviceSectionProps {
  allowReenroll?: boolean;
}

/**
 * Generates a one-time Windows agent enrollment token on mount and displays
 * the PowerShell install command. Agent enrollment auto-creates the asset if
 * its serial number is not yet registered.
 */
export function ConnectDeviceSection({
  allowReenroll = false,
}: ConnectDeviceSectionProps) {
  const theme = useTheme();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tokenData, setTokenData] = useState<EnrollmentTokenResponse | null>(
    null
  );
  const [copied, setCopied] = useState(false);
  const [copyHint, setCopyHint] = useState<string | null>(null);

  const generate = async () => {
    try {
      setLoading(true);
      setError(null);
      setCopied(false);
      setCopyHint(null);
      const data = await createEnrollmentToken(60, 1, allowReenroll);
      setTokenData(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to generate token"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generate();
  }, [allowReenroll]);

  const installCommand = tokenData
    ? `.\\install-agent.ps1 -EnrollmentToken "${tokenData.token}"`
    : "";

  const handleCopy = async () => {
    if (!installCommand) return;
    setCopyHint(null);
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(installCommand);
        setCopied(true);
        return;
      }
      await Share.share({ message: installCommand });
    } catch {
      // Clipboard API is blocked on non-HTTPS LAN origins; text is selectable.
      setCopyHint("Clipboard unavailable here — select and copy the command above.");
    }
  };

  return (
    <Card style={styles.card} elevation={1}>
      <Card.Content style={styles.body}>
        <Text variant="titleMedium" style={styles.title}>
          Connect Windows Device
        </Text>
        <Text
          variant="bodySmall"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          Enrolling the Windows agent automatically registers the device in
          Asset Inventory (or links to an existing asset with the same serial
          number).
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="small" />
            <Text variant="bodySmall" style={{ marginTop: 8 }}>
              Generating one-time enrollment token...
            </Text>
          </View>
        ) : error ? (
          <Text style={{ color: theme.colors.error }}>{error}</Text>
        ) : tokenData ? (
          <>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Run in elevated PowerShell on the target Windows PC. Shown once;
              expires{" "}
              {new Date(tokenData.expiresAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
              .
            </Text>

            <View
              style={[
                styles.codeBox,
                {
                  backgroundColor: theme.colors.surfaceVariant,
                  borderColor: theme.colors.outlineVariant,
                },
              ]}
            >
              <Text selectable style={styles.codeText}>
                {installCommand}
              </Text>
            </View>

            <View style={styles.actions}>
              <Button
                mode="contained"
                icon={copied ? "check" : "content-copy"}
                onPress={handleCopy}
                style={styles.actionButton}
              >
                {copied ? "Copied Command" : "Copy Command"}
              </Button>
              <Button
                mode="outlined"
                icon="refresh"
                onPress={generate}
                disabled={loading}
                style={styles.actionButton}
              >
                New Token
              </Button>
            </View>

            {copyHint ? (
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {copyHint}
              </Text>
            ) : null}
          </>
        ) : null}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 16, borderRadius: 12 },
  title: { fontWeight: "bold" },
  center: { alignItems: "center", paddingVertical: 16 },
  body: { gap: 12 },
  codeBox: {
    padding: 12,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  codeText: { fontFamily: "monospace", fontSize: 12 },
  actions: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  actionButton: { flex: 1, borderRadius: 8 },
});
