import React from "react";
import { StyleSheet, View } from "react-native";
import { Card, Divider, IconButton, Text, useTheme } from "react-native-paper";

interface AssetDetails {
  serialNumber: string;
  model: string;
  manufacturer?: string;
  assignedTo: string;
  department: string;
  location: string;
  purchaseDate?: string;
  warrantyDate?: string;
}

interface DetailCardsProps {
  asset: AssetDetails;
}

type WarrantyState = "no_data" | "invalid" | "expired" | "active";

interface WarrantyVisualInfo {
  label: string;
  bg: string;
  text: string;
}

/**
 * Parses date string formatted as YYYY-MM-DD or standard ISO format.
 */
function parseDateSafely(dateStr?: string): Date | null {
  if (!dateStr || !dateStr.trim() || dateStr.toLowerCase() === "yyyy-mm-dd") {
    return null;
  }

  const datePortion = dateStr.split("T")[0];
  const parts = datePortion.split("-");

  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const parsed = new Date(year, month, day);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  const fallback = new Date(dateStr);
  return isNaN(fallback.getTime()) ? null : fallback;
}

/**
 * Calculates current warranty validity status against the current date.
 */
function calculateWarrantyStatus(expiryDate?: string): WarrantyState {
  const parsedDate = parseDateSafely(expiryDate);
  if (!expiryDate || !expiryDate.trim() || expiryDate.toLowerCase() === "yyyy-mm-dd") {
    return "no_data";
  }
  if (!parsedDate) {
    return "invalid";
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return parsedDate < today ? "expired" : "active";
}

/**
 * Returns badge label and theme colors for a given warranty state.
 */
function getWarrantyBadgeStyle(status: WarrantyState, isDark: boolean): WarrantyVisualInfo {
  switch (status) {
    case "active":
      return {
        label: "Active",
        bg: isDark ? "rgba(22, 163, 74, 0.2)" : "#dcfce7",
        text: isDark ? "#86efac" : "#15803d",
      };
    case "expired":
      return {
        label: "Expired",
        bg: isDark ? "rgba(220, 38, 38, 0.2)" : "#fee2e2",
        text: isDark ? "#fca5a5" : "#b91c1c",
      };
    case "invalid":
      return {
        label: "Invalid Date",
        bg: isDark ? "rgba(107, 114, 128, 0.2)" : "#f3f4f6",
        text: isDark ? "#9ca3af" : "#4b5563",
      };
    case "no_data":
    default:
      return {
        label: "No Data",
        bg: isDark ? "rgba(107, 114, 128, 0.2)" : "#f3f4f6",
        text: isDark ? "#9ca3af" : "#4b5563",
      };
  }
}

/**
 * Metadata definition for rendering device specification fields.
 */
interface FieldConfig {
  icon: string;
  label: string;
  getValue: (asset: AssetDetails) => string | undefined;
}

const DEVICE_INFO_FIELDS: FieldConfig[] = [
  { icon: "barcode", label: "Serial Number", getValue: (a) => a.serialNumber },
  { icon: "laptop", label: "Model", getValue: (a) => a.model },
  { icon: "factory", label: "Manufacturer", getValue: (a) => a.manufacturer },
  { icon: "account", label: "Assigned To", getValue: (a) => a.assignedTo },
  { icon: "office-building", label: "Department", getValue: (a) => a.department },
  { icon: "map-marker", label: "Location", getValue: (a) => a.location },
  { icon: "calendar-import", label: "Purchase Date", getValue: (a) => a.purchaseDate },
];

/**
 * Displays hardware specifications and warranty overview cards for an asset.
 */
export const DetailCards = ({ asset }: DetailCardsProps) => {
  return (
    <View style={styles.container}>
      <DeviceInfoCard asset={asset} />
      <WarrantyCard warrantyDate={asset.warrantyDate} />
    </View>
  );
};

/**
 * Card containing itemized device hardware attributes and assignment metadata.
 */
function DeviceInfoCard({ asset }: { asset: AssetDetails }) {
  const theme = useTheme();

  return (
    <Card
      style={[
        styles.infoCard,
        {
          backgroundColor: theme.colors.elevation.level1,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
      elevation={1}
    >
      <Card.Content>
        <Text
          variant="titleMedium"
          style={[styles.cardTitle, { color: theme.colors.onSurface }]}
        >
          Device Information
        </Text>
        <Text
          variant="bodySmall"
          style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}
        >
          Core asset specifications and assignment details
        </Text>

        {DEVICE_INFO_FIELDS.map((field, index) => (
          <InfoRow
            key={field.label}
            icon={field.icon}
            label={field.label}
            value={field.getValue(asset) || "N/A"}
            isLast={index === DEVICE_INFO_FIELDS.length - 1}
          />
        ))}
      </Card.Content>
    </Card>
  );
}

/**
 * Card displaying warranty expiration status with dynamic state badges.
 */
function WarrantyCard({ warrantyDate }: { warrantyDate?: string }) {
  const theme = useTheme();
  const status = calculateWarrantyStatus(warrantyDate);
  const badge = getWarrantyBadgeStyle(status, theme.dark);

  return (
    <Card
      style={[
        styles.infoCard,
        {
          backgroundColor: theme.colors.elevation.level1,
          borderColor: theme.colors.outlineVariant,
        },
      ]}
      elevation={1}
    >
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
              {warrantyDate || "No Expiry"}
            </Text>
          </View>

          <View style={[styles.activeBadge, { backgroundColor: badge.bg }]}>
            <Text style={[styles.badgeText, { color: badge.text }]}>
              {badge.label}
            </Text>
          </View>
        </View>
      </Card.Content>
    </Card>
  );
}

/**
 * Reusable row item displaying an icon, label, and value with an optional divider.
 */
function InfoRow({
  icon,
  label,
  value,
  isLast = false,
}: {
  icon: string;
  label: string;
  value: string;
  isLast?: boolean;
}) {
  const theme = useTheme();

  return (
    <>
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
            style={[styles.valueText, { color: theme.colors.onSurface }]}
          >
            {value}
          </Text>
        </View>
      </View>
      {!isLast && <Divider style={styles.rowDivider} />}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  infoCard: {
    marginBottom: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  cardTitle: {
    fontWeight: "bold",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  rowDivider: {
    marginVertical: 4,
    opacity: 0.5,
  },
  infoTextContainer: {
    flex: 1,
  },
  valueText: {
    fontWeight: "600",
  },
  rowIcon: {
    margin: 0,
    marginRight: 10,
  },
  warrantyHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  activeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "bold",
  },
});