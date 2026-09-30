import { ScrollView, StyleSheet, TouchableOpacity, View } from "react-native";
import { Surface, Text, useTheme } from "react-native-paper";

interface Asset {
  serialNumber: string;
  model: string;
  assignedTo: string;
  department: string;
  location: string;
  status: string;
}

interface AssetTableProps {
  assets: Asset[];
  onAssetPress: (serialNumber: string) => void;
}

export default function AssetTable({ assets, onAssetPress }: AssetTableProps) {
  const theme = useTheme();

  const getStatusColors = (status: string) => {
    if (status === "Stolen") {
      return {
        bg: theme.dark ? "rgba(220, 38, 38, 0.2)" : "#fee2e2",
        text: theme.dark ? "#fca5a5" : "#b91c1c",
      };
    }
    if (status === "Active") {
      return {
        bg: theme.dark ? "rgba(22, 163, 74, 0.2)" : "#dcfce7",
        text: theme.dark ? "#86efac" : "#15803d",
      };
    }
    return {
      bg: theme.colors.surfaceVariant,
      text: theme.colors.onSurfaceVariant,
    };
  };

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
            {/* Table Header */}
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
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  styles.colSerial,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                Serial Number
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  styles.colModel,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                Model
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  styles.colAssigned,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                Assigned To
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  styles.colDept,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                Department
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  styles.colLocation,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                Location
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  styles.colStatus,
                  { color: theme.colors.onSurfaceVariant },
                ]}
              >
                Status
              </Text>
            </View>

            {/* Table Content */}
            {assets.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  No assets found matching the criteria.
                </Text>
              </View>
            ) : (
              assets.map((item) => {
                const statusColors = getStatusColors(item.status);

                return (
                  <TouchableOpacity
                    key={item.serialNumber}
                    activeOpacity={0.7}
                    onPress={() => onAssetPress(item.serialNumber)}
                    style={[
                      styles.tableRow,
                      { borderBottomColor: theme.colors.outlineVariant },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        styles.serialText,
                        styles.colSerial,
                        { color: theme.colors.onSurface },
                      ]}
                    >
                      {item.serialNumber}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        styles.colModel,
                        { color: theme.colors.onSurface },
                      ]}
                    >
                      {item.model}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        styles.colAssigned,
                        { color: theme.colors.onSurface },
                      ]}
                    >
                      {item.assignedTo}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        styles.colDept,
                        { color: theme.colors.onSurface },
                      ]}
                    >
                      {item.department}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        styles.colLocation,
                        { color: theme.colors.onSurface },
                      ]}
                    >
                      {item.location}
                    </Text>
                    <View style={[styles.statusBadge, styles.colStatus]}>
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: statusColors.bg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            { color: statusColors.text },
                          ]}
                        >
                          {item.status}
                        </Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>
    </Surface>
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
    width: "100%",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    width: "100%",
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
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  serialText: {
    fontWeight: "600",
  },
  colSerial: {
    flex: 1.4,
    minWidth: 140,
  },
  colModel: {
    flex: 2,
    minWidth: 180,
  },
  colAssigned: {
    flex: 1.4,
    minWidth: 140,
  },
  colDept: {
    flex: 1.2,
    minWidth: 130,
  },
  colLocation: {
    flex: 1.2,
    minWidth: 130,
  },
  colStatus: {
    flex: 1,
    minWidth: 110,
    alignItems: "flex-start",
  },
  statusBadge: {
    paddingHorizontal: 12,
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