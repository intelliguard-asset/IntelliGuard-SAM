import React from "react";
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

  return (
    <Surface
      style={[
        styles.tableContainer,
        { backgroundColor: theme.colors.elevation.level1 },
      ]}
      elevation={1}
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={true}>
        <View>
          <View
            style={[
              styles.tableRow,
              styles.tableHeader,
              { borderBottomColor: theme.colors.outlineVariant },
            ]}
          >
            <Text style={[styles.cell, styles.headerCell, { width: 120 }]}>
              Serial Number
            </Text>
            <Text style={[styles.cell, styles.headerCell, { width: 180 }]}>
              Model
            </Text>
            <Text style={[styles.cell, styles.headerCell, { width: 140 }]}>
              Assigned To
            </Text>
            <Text style={[styles.cell, styles.headerCell, { width: 120 }]}>
              Department
            </Text>
            <Text style={[styles.cell, styles.headerCell, { width: 180 }]}>
              Location
            </Text>
            <Text style={[styles.cell, styles.headerCell, { width: 100 }]}>
              Status
            </Text>
          </View>

          {assets.map((item, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => onAssetPress(item.serialNumber)}
              style={[
                styles.tableRow,
                { borderBottomColor: theme.colors.outlineVariant },
              ]}
            >
              <Text
                style={[
                  styles.cell,
                  { width: 120, color: theme.colors.onSurface },
                ]}
              >
                {item.serialNumber}
              </Text>
              <Text
                style={[
                  styles.cell,
                  { width: 180, color: theme.colors.onSurface },
                ]}
              >
                {item.model}
              </Text>
              <Text
                style={[
                  styles.cell,
                  { width: 140, color: theme.colors.onSurface },
                ]}
              >
                {item.assignedTo}
              </Text>
              <Text
                style={[
                  styles.cell,
                  { width: 120, color: theme.colors.onSurface },
                ]}
              >
                {item.department}
              </Text>
              <Text
                style={[
                  styles.cell,
                  { width: 180, color: theme.colors.onSurface },
                ]}
              >
                {item.location}
              </Text>
              <View style={[styles.statusBadge, { width: 100 }]}>
                <Surface
                  style={[
                    styles.badge,
                    { backgroundColor: theme.colors.primaryContainer },
                  ]}
                >
                  <Text
                    style={{
                      color: theme.colors.onPrimaryContainer,
                      fontSize: 12,
                    }}
                  >
                    {item.status}
                  </Text>
                </Surface>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </Surface>
  );
}

const styles = StyleSheet.create({
  tableContainer: {
    borderRadius: 12,
    overflow: "hidden",
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  tableHeader: {
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  cell: {
    paddingHorizontal: 15,
    fontSize: 14,
  },
  headerCell: {
    fontWeight: "bold",
    color: "#888",
  },
  statusBadge: {
    paddingHorizontal: 15,
  },
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: "center",
  },
});