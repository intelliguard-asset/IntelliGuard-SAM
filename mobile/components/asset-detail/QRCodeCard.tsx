import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { Card, Text, useTheme } from "react-native-paper";
import QRCode from "react-native-qrcode-svg";

interface QRCodeCardProps {
  serialNumber: string;
}

const MONOSPACE_FONT = Platform.select({
  ios: "Menlo",
  android: "monospace",
  web: '"DM Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace',
  default: "monospace",
});

/**
 * Visual QR card displaying a scannable serial code for on-site device identification.
 */
export const QRCodeCard = ({ serialNumber }: QRCodeCardProps) => {
  const theme = useTheme();
  const cleanSerial = serialNumber?.trim();
  const qrValue = cleanSerial || "UNKNOWN";

  return (
    <Card
      style={[
        styles.qrCard,
        {
          backgroundColor: theme.colors.elevation.level1,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
      elevation={1}
    >
      <Card.Content style={styles.qrContent}>
        {/* Card Header */}
        <View style={styles.headerRow}>
          <Text
            variant="titleMedium"
            style={[styles.qrTitle, { color: theme.colors.onSurface }]}
          >
            Asset QR Code
          </Text>
          <Text
            variant="bodySmall"
            style={{ color: theme.colors.onSurfaceVariant }}
          >
            Scan for quick access to asset details
          </Text>
        </View>

        {/* QR Code Container */}
        <View style={styles.qrWrapper}>
          <QRCode
            value={qrValue}
            size={180}
            color="#000000"
            backgroundColor="#ffffff"
          />
        </View>

        {/* Monospaced Serial Number Display */}
        <Text
          variant="labelLarge"
          style={[
            styles.serialText,
            { color: theme.colors.onSurface, fontFamily: MONOSPACE_FONT },
          ]}
        >
          SN: {cleanSerial || "N/A"}
        </Text>
        <Text
          variant="bodySmall"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          Use scanner to search and view asset
        </Text>
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  qrCard: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: 20,
  },
  qrContent: {
    alignItems: "center",
    paddingVertical: 18,
  },
  headerRow: {
    alignSelf: "flex-start",
    marginBottom: 16,
  },
  qrTitle: {
    fontWeight: "bold",
  },
  qrWrapper: {
    padding: 16,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  serialText: {
    marginTop: 16,
    marginBottom: 4,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
});