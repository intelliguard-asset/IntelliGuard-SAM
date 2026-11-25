import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Surface, Text, TouchableRipple, useTheme } from "react-native-paper";

export interface TableAssetItem {
  serialNumber: string;
  model: string;
  assignedTo: string;
  department: string;
  location: string;
  status: string;
}

interface AssetTableProps {
  assets: TableAssetItem[];
  onAssetPress: (serialNumber: string) => void;
}

/**
 * Fixed column widths to support consistent horizontal scrolling across screen sizes.
 */
const COLUMN_WIDTHS = {
  serial: 140,
  model: 180,
  assigned: 150,
  department: 130,
  location: 130,
  status: 120,
} as const;

/**
 * Column metadata configuration for table header and cell rendering.
 */
interface TableColumnConfig {
  key: keyof TableAssetItem;
  label: string;
  width: number;
}

const TABLE_COLUMNS: TableColumnConfig[] = [
  { key: "serialNumber", label: "Serial Number", width: COLUMN_WIDTHS.serial },
  { key: "model", label: "Model", width: COLUMN_WIDTHS.model },
  { key: "assignedTo", label: "Assigned To", width: COLUMN_WIDTHS.assigned },
  { key: "department", label: "Department", width: COLUMN_WIDTHS.department },
  { key: "location", label: "Location", width: COLUMN_WIDTHS.location },
  { key: "status", label: "Status", width: COLUMN_WIDTHS.status },
];

/**
 * Resolves color palette tokens for asset status pills based on current theme.
 */

function resolveStatusColors(
  status: string,

  isDark: boolean,

  fallbackBg: string,

  fallbackText: string,
) {
  let safeStatus = "";

  if (status) {
    safeStatus = status;
  }

  const normalized = safeStatus.toLowerCase();

  if (normalized === "stolen") {
    if (isDark) {
      return {
        bg: "rgba(220, 38, 38, 0.2)",

        text: "#fca5a5",
      };
    } else {
      return {
        bg: "#fee2e2",

        text: "#b91c1c",
      };
    }
  }

  if (normalized === "active") {
    if (isDark) {
      return {
        bg: "rgba(34, 197, 94, 0.2)",

        text: "#86efac",
      };
    } else {
      return {
        bg: "#dcfce7",

        text: "#15803d",
      };
    }
  }

  if (normalized === "maintenance") {
    return isDark
      ? { bg: "rgba(245, 158, 11, 0.2)", text: "#fcd34d" }
      : { bg: "#fef3c7", text: "#b45309" };
  }

  return {
    bg: fallbackBg,

    text: fallbackText,
  };
}

/**
 * Horizontally scrollable data table displaying asset inventory records.
 */
export default function AssetTable({ assets, onAssetPress }: AssetTableProps) {
  const theme = useTheme();

  return (
    <Surface
      style={[
        styles.tableContainer,
        { backgroundColor: theme.colors.elevation.level1 },
      ]}
      elevation={1}
    >
      <View style={styles.tableInner}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={true}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.contentWrapper}>
            {/* Table Header Row */}
            <View
              style={[
                styles.tableRow,
                styles.tableHeader,
                {
                  borderBottomColor: theme.colors.outlineVariant,
                  backgroundColor: theme.dark
                    ? "rgba(255, 255, 255, 0.04)"
                    : "rgba(0, 0, 0, 0.02)",
                },
              ]}
            >
              {TABLE_COLUMNS.map((column) => (
                <Text
                  key={column.key}
                  style={[
                    styles.cell,
                    styles.headerCell,
                    {
                      width: column.width,
                      color: theme.colors.onSurfaceVariant,
                    },
                  ]}
                >
                  {column.label}
                </Text>
              ))}
            </View>

            {/* Table Data Rows or Empty Fallback */}
            {assets.length === 0 ? (
              <EmptyTableState />
            ) : (
              assets.map((item) => (
                <AssetTableRow
                  key={item.serialNumber}
                  item={item}
                  onPress={() => onAssetPress(item.serialNumber)}
                />
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </Surface>
  );
}

/**
 * Individual interactive asset record row.
 */
function AssetTableRow({
  item,
  onPress,
}: {
  item: TableAssetItem;
  onPress: () => void;
}) {
  const theme = useTheme();

  return (
    <TouchableRipple
      onPress={onPress}
      style={[
        styles.tableRow,
        { borderBottomColor: theme.colors.outlineVariant },
      ]}
    >
      <View style={styles.rowInner}>
        <Text
          numberOfLines={1}
          style={[
            styles.cell,
            styles.serialText,
            { width: COLUMN_WIDTHS.serial, color: theme.colors.onSurface },
          ]}
        >
          {item.serialNumber}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.cell,
            { width: COLUMN_WIDTHS.model, color: theme.colors.onSurface },
          ]}
        >
          {item.model}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.cell,
            { width: COLUMN_WIDTHS.assigned, color: theme.colors.onSurface },
          ]}
        >
          {item.assignedTo}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.cell,
            { width: COLUMN_WIDTHS.department, color: theme.colors.onSurface },
          ]}
        >
          {item.department}
        </Text>
        <Text
          numberOfLines={1}
          style={[
            styles.cell,
            { width: COLUMN_WIDTHS.location, color: theme.colors.onSurface },
          ]}
        >
          {item.location}
        </Text>
        <View style={[{ width: COLUMN_WIDTHS.status }, styles.statusBadge]}>
          <StatusBadge status={item.status} />
        </View>
      </View>
    </TouchableRipple>
  );
}

/**
 * Colored pill indicator representing asset lifecycle/security status.
 */
function StatusBadge({ status }: { status: string }) {
  const theme = useTheme();
  const colors = resolveStatusColors(
    status,
    theme.dark,
    theme.colors.surfaceVariant,
    theme.colors.onSurfaceVariant,
  );

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.badgeText, { color: colors.text }]}>{status}</Text>
    </View>
  );
}

/**
 * Empty inventory state indicator.
 */
function EmptyTableState() {
  const theme = useTheme();

  return (
    <View style={styles.emptyContainer}>
      <Text
        variant="bodyMedium"
        style={{ color: theme.colors.onSurfaceVariant }}
      >
        No assets found matching the criteria.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tableContainer: {
    borderRadius: 12,
    width: "100%",
  },
  tableInner: {
    borderRadius: 12,
    overflow: "hidden",
    width: "100%",
  },
  scrollContent: {
    minWidth: "100%",
  },
  contentWrapper: {
    minWidth: "100%",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowInner: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
  },
  tableHeader: {
    paddingVertical: 12,
  },
  cell: {
    paddingHorizontal: 12,
    fontSize: 14,
  },
  headerCell: {
    fontWeight: "bold",
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  serialText: {
    fontWeight: "600",
  },
  statusBadge: {
    paddingHorizontal: 12,
    alignItems: "flex-start",
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "bold",
  },
  emptyContainer: {
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
});
