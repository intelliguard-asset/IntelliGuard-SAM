import { UserSummary } from "@/types/api";
import { NormalizedAsset } from "@/utils/assetAdapter";
import { useRouter } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";
import { Avatar, Card, Chip, Divider, Text, useTheme } from "react-native-paper";

interface EmployeeDetailCardsProps {
  employee: UserSummary;
  assignedAssets: NormalizedAsset[];
}

function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function EmployeeDetailCards({
  employee,
  assignedAssets,
}: EmployeeDetailCardsProps) {
  const theme = useTheme();
  const router = useRouter();

  return (
    <>
      {/* Profile & Contact Card */}
      <Card
        mode="outlined"
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        <Card.Content style={styles.profileHeader}>
          <Avatar.Text
            size={56}
            label={getInitials(employee.fullName)}
            style={{ backgroundColor: theme.colors.primaryContainer }}
            color={theme.colors.onPrimaryContainer}
          />
          <View style={styles.profileTitleBlock}>
            <Text
              variant="titleLarge"
              style={{ fontWeight: "bold", color: theme.colors.onSurface }}
            >
              {employee.fullName}
            </Text>
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              {employee.role || "Team Member"}
            </Text>
          </View>
        </Card.Content>

        <Divider />

        <Card.Content style={styles.detailsGrid}>
          <View style={styles.detailRow}>
            <Text
              variant="labelMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Employee ID
            </Text>
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
              #{employee.userId}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text
              variant="labelMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Email
            </Text>
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
              {employee.email || "Not provided"}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text
              variant="labelMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Department
            </Text>
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
              {employee.department || "Unassigned"}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text
              variant="labelMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              Location
            </Text>
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurface }}>
              {employee.location || "Not specified"}
            </Text>
          </View>
        </Card.Content>
      </Card>

      {/* Assigned Assets Card */}
      <Card
        mode="outlined"
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      >
        <Card.Title
          title={`Assigned Assets (${assignedAssets.length})`}
          titleVariant="titleMedium"
        />
        <Card.Content>
          {assignedAssets.length === 0 ? (
            <Text
              variant="bodyMedium"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              No assets currently assigned to this employee.
            </Text>
          ) : (
            <View style={styles.assetList}>
              {assignedAssets.map((asset) => (
                <Card
                  key={asset.serialNumber}
                  mode="contained"
                  onPress={() =>
                    router.push({
                      pathname: "/asset/[id]",
                      params: { id: asset.serialNumber },
                    })
                  }
                  style={styles.assetItem}
                >
                  <Card.Content style={styles.assetItemContent}>
                    <View style={{ flex: 1 }}>
                      <Text variant="titleSmall" style={{ fontWeight: "600" }}>
                        {asset.model}
                      </Text>
                      <Text
                        variant="bodySmall"
                        style={{ color: theme.colors.onSurfaceVariant }}
                      >
                        SN: {asset.serialNumber}
                      </Text>
                    </View>
                    <Chip compact>{asset.status}</Chip>
                  </Card.Content>
                </Card>
              ))}
            </View>
          )}
        </Card.Content>
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    marginBottom: 16,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingVertical: 16,
  },
  profileTitleBlock: {
    flex: 1,
  },
  detailsGrid: {
    paddingTop: 16,
    gap: 14,
  },
  detailRow: {
    gap: 2,
  },
  assetList: {
    gap: 10,
  },
  assetItem: {
    borderRadius: 8,
  },
  assetItemContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
});