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
        <ScrollView horizontal showsHorizontalScrollIndicator={true}>
          <View>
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
                  { width: 140, color: theme.colors.onSurfaceVariant },
                ]}
              >
                Serial Number
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  { width: 180, color: theme.colors.onSurfaceVariant },
                ]}
              >
                Model
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  { width: 140, color: theme.colors.onSurfaceVariant },
                ]}
              >
                Assigned To
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  { width: 130, color: theme.colors.onSurfaceVariant },
                ]}
              >
                Department
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  { width: 160, color: theme.colors.onSurfaceVariant },
                ]}
              >
                Location
              </Text>
              <Text
                style={[
                  styles.cell,
                  styles.headerCell,
                  { width: 110, color: theme.colors.onSurfaceVariant },
                ]}
              >
                Status
              </Text>
            </View>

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
                        { width: 140, color: theme.colors.onSurface },
                      ]}
                    >
                      {item.serialNumber}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        { width: 180, color: theme.colors.onSurface },
                      ]}
                    >
                      {item.model}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        { width: 140, color: theme.colors.onSurface },
                      ]}
                    >
                      {item.assignedTo}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        { width: 130, color: theme.colors.onSurface },
                      ]}
                    >
                      {item.department}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        { width: 160, color: theme.colors.onSurface },
                      ]}
                    >
                      {item.location}
                    </Text>
                    <View style={[styles.statusBadge, { width: 110 }]}>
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
  },
  tableInner: {
    borderRadius: 12,
    overflow: "hidden",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
  statusBadge: {
    paddingHorizontal: 12,
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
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
  },
});
