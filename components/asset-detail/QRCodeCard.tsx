import React from "react";
import { StyleSheet, View } from "react-native";
import { Card, Text, useTheme } from "react-native-paper";
import QRCode from "react-native-qrcode-svg";

interface QRCodeCardProps {
  serialNumber: string;
}

export const QRCodeCard = ({ serialNumber }: QRCodeCardProps) => {
  const theme = useTheme();

  return (
    <Card style={styles.qrCard} elevation={1}>
      <Card.Content style={styles.qrContent}>
        <View style={styles.headerRow}>
          <View>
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
              Scan for quick access to asset
            </Text>
          </View>
        </View>

        <View style={styles.qrWrapper}>
          <QRCode
            value={serialNumber}
            size={180}
            color="black"
            backgroundColor="white"
          />
        </View>

        <Text variant="labelMedium" style={styles.qrFooter}>
          SN: {serialNumber}
        </Text>
        <Text variant="labelMedium" style={styles.qrFooter}>
          Use mobile app to scan and view details
        </Text>
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  qrCard: {
    borderRadius: 12,
    marginBottom: 20,
  },
  qrContent: {
    alignItems: "center",
    paddingVertical: 15,
  },
  headerRow: {
    alignSelf: "flex-start",
    marginBottom: 20,
  },
  qrTitle: {
    fontWeight: "bold",
  },
  qrWrapper: {
    padding: 20,
    backgroundColor: "white",
    borderRadius: 12,
    // Add a slight shadow specifically for the QR white box
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  qrFooter: {
    marginTop: 15,
    color: "#666",
    letterSpacing: 1,
  },
});
