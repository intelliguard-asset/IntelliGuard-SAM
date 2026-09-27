import { StyleSheet, View } from "react-native";
import { Card, Text, useTheme } from "react-native-paper";
import QRCode from "react-native-qrcode-svg";

interface QRCodeCardProps {
  serialNumber: string;
}

export const QRCodeCard = ({ serialNumber }: QRCodeCardProps) => {
  const theme = useTheme();
  const qrValue = serialNumber?.trim() || "UNKNOWN";

  return (
    <Card style={styles.qrCard} elevation={1}>
      <Card.Content style={styles.qrContent}>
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
            Scan for quick access to asset
          </Text>
        </View>

        <View style={styles.qrWrapper}>
          <QRCode
            value={qrValue}
            size={180}
            color="#000000"
            backgroundColor="#ffffff"
          />
        </View>

        <Text
          variant="labelLarge"
          style={[styles.serialText, { color: theme.colors.onSurface }]}
        >
          SN: {serialNumber || "N/A"}
        </Text>
        <Text
          variant="bodySmall"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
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
    padding: 16,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  serialText: {
    marginTop: 16,
    marginBottom: 4,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
