import { createEnrollmentToken } from "@/services/asset.service";
import { EnrollmentTokenResponse } from "@/types/api";
import React, { useEffect, useState } from "react";
import { Share, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Dialog,
  Portal,
  Text,
  useTheme,
} from "react-native-paper";

interface ConnectDeviceModalProps {
  visible: boolean;
  onClose: () => void;
}

export default function ConnectDeviceModal({
  visible,
  onClose,
}: ConnectDeviceModalProps) {
  const theme = useTheme();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tokenData, setTokenData] = useState<EnrollmentTokenResponse | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  const generate = async () => {
    try {
      setLoading(true);
      setError(null);
      setCopied(false);
      const data = await createEnrollmentToken(60, 1, false);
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
    if (visible) {
      generate();
    } else {
      setTokenData(null);
      setError(null);
      setCopied(false);
    }
  }, [visible]);

  const installCommand = tokenData
    ? `.\\install-agent.ps1 -EnrollmentToken "${tokenData.token}"`
    : "";

  const handleCopy = async () => {
    if (!installCommand) return;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(installCommand);
      setCopied(true);
      return;
    }
    await Share.share({ message: installCommand });
  };

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onClose} style={styles.dialog}>
        <Dialog.Title>Connect Windows Device</Dialog.Title>
        <Dialog.Content>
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
            <View style={styles.body}>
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

              <Button
                mode="outlined"
                icon={copied ? "check" : "content-copy"}
                onPress={handleCopy}
              >
                {copied ? "Copied Command" : "Copy Install Command"}
              </Button>
            </View>
          ) : null}
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={generate} disabled={loading}>
            New Token
          </Button>
          <Button onPress={onClose}>Close</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  dialog: { maxWidth: 520, alignSelf: "center", width: "92%" },
  center: { alignItems: "center", paddingVertical: 16 },
  body: { gap: 12 },
  codeBox: {
    padding: 12,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  codeText: { fontFamily: "monospace", fontSize: 12 },
});
