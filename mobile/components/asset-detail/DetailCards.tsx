import React from "react";

import { StyleSheet, View } from "react-native";

import { Card, IconButton, Text, useTheme } from "react-native-paper";

interface DetailCardsProps {
  asset: {
    serialNumber: string;

    model: string;

    manufacturer?: string;

    assignedTo: string;

    department: string;

    location: string;

    purchaseDate?: string;

    warrantyDate?: string;
  };
}

const InfoRow = ({
  icon,

  label,

  value,
}: {
  icon: string;

  label: string;

  value: string;
}) => {
  const theme = useTheme();

  return (
    <View style={styles.infoRow}>
      <IconButton
        icon={icon}
        size={20}
        style={styles.rowIcon}
        iconColor={theme.colors.primary}
      />

      <View style={styles.infoTextContainer}>
        <Text
          variant="labelSmall"
          style={{ color: theme.colors.onSurfaceVariant }}
        >
          {label}
        </Text>

        <Text
          variant="bodyLarge"
          style={{ fontWeight: "600", color: theme.colors.onSurface }}
        >
          {value || "N/A"}
        </Text>
      </View>
    </View>
  );
};

export const DetailCards = ({ asset }: DetailCardsProps) => {
  const theme = useTheme();

  const getWarrantyInfo = (expiryDate?: string) => {
    if (!expiryDate) return { label: "No Data", color: "#6b7280" };

    const parsedDate = new Date(expiryDate);

    if (isNaN(parsedDate.getTime())) {
      return { label: "Invalid Date", color: "#6b7280" };
    }

    const isExpired = parsedDate < new Date();

    return {
      label: isExpired ? "Expired" : "Active",

      color: isExpired ? "#dc2626" : "#16a34a",
    };
  };

  const warrantyStatus = getWarrantyInfo(asset.warrantyDate);

  return (
    <View style={styles.container}>
      <Card style={styles.infoCard} elevation={1}>
        <Card.Content>
          <Text
            variant="titleMedium"
            style={[styles.cardTitle, { color: theme.colors.onSurface }]}
          >
            Device Information
          </Text>

          <Text
            variant="bodySmall"
            style={{ color: theme.colors.onSurfaceVariant, marginBottom: 15 }}
          >
            Core asset details and specifications
          </Text>

          <InfoRow
            icon="barcode"
            label="Serial Number"
            value={asset.serialNumber}
          />

          <InfoRow icon="laptop" label="Model" value={asset.model} />

          <InfoRow
            icon="factory"
            label="Manufacturer"
            value={asset.manufacturer || "N/A"}
          />

          <InfoRow
            icon="account"
            label="Assigned To"
            value={asset.assignedTo}
          />

          <InfoRow
            icon="office-building"
            label="Department"
            value={asset.department}
          />

          <InfoRow icon="map-marker" label="Location" value={asset.location} />

          <InfoRow
            icon="calendar-import"
            label="Purchase Date"
            value={asset.purchaseDate || "N/A"}
          />
        </Card.Content>
      </Card>

      <Card style={styles.infoCard} elevation={1}>
        <Card.Content>
          <View style={styles.warrantyHeader}>
            <View>
              <Text
                variant="labelMedium"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Warranty Expiry
              </Text>

              <Text
                variant="titleLarge"
                style={{ fontWeight: "bold", color: theme.colors.onSurface }}
              >
                {asset.warrantyDate || "No Expiry"}
              </Text>
            </View>

            <View
              style={[
                styles.activeBadge,

                { backgroundColor: warrantyStatus.color },
              ]}
            >
              <Text style={styles.badgeText}>{warrantyStatus.label}</Text>
            </View>
          </View>
        </Card.Content>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { width: "100%" },

  infoCard: { marginBottom: 15, borderRadius: 12 },

  cardTitle: { fontWeight: "bold" },

  infoRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },

  infoTextContainer: { flex: 1 },

  rowIcon: { margin: 0, marginRight: 10 },

  warrantyHeader: {
    flexDirection: "row",

    justifyContent: "space-between",

    alignItems: "center",
  },

  activeBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 6 },

  badgeText: { color: "#ffffff", fontSize: 12, fontWeight: "bold" },
});
