import { LAYOUT } from "@/constants/theme";
import { UserSummary } from "@/types/api";
import { getInitials } from "@/utils/assetAdapter";
import React from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Avatar, Card, IconButton, Text, useTheme } from "react-native-paper";

interface EmployeeListProps {
  employees: UserSummary[];
  onEmployeePress: (userId: number) => void;
}

export default function EmployeeList({
  employees,
  onEmployeePress,
}: EmployeeListProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const isWide = width >= LAYOUT.DESKTOP_BREAKPOINT;

  if (employees.length === 0) {
    return (
      <Card
        mode="outlined"
        style={[styles.emptyCard, { backgroundColor: theme.colors.surface }]}
      >
        <Card.Content style={styles.emptyContent}>
          <Text
            variant="titleMedium"
            style={{ color: theme.colors.onSurface, marginBottom: 4 }}
          >
            No employees found
          </Text>
          <Text
            variant="bodyMedium"
            style={{
              color: theme.colors.onSurfaceVariant,
              textAlign: "center",
            }}
          >
            Try adjusting your search or add a new employee to the directory.
          </Text>
        </Card.Content>
      </Card>
    );
  }

  return (
    <View style={[styles.listContainer, isWide && styles.listGridWide]}>
      {employees.map((employee) => (
        <Card
          key={employee.userId}
          mode="outlined"
          onPress={() => onEmployeePress(employee.userId)}
          style={[
            styles.card,
            isWide && styles.cardWide,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.outlineVariant,
            },
          ]}
        >
          <Card.Content style={styles.cardContent}>
            <Avatar.Text
              size={44}
              label={getInitials(employee.fullName)}
              style={{ backgroundColor: theme.colors.primaryContainer }}
              color={theme.colors.onPrimaryContainer}
            />

            <View style={styles.cardInfo}>
              <View style={styles.nameRow}>
                <Text
                  variant="titleMedium"
                  numberOfLines={1}
                  style={[
                    styles.employeeName,
                    { color: theme.colors.onSurface },
                  ]}
                >
                  {employee.fullName}
                </Text>
                <Text
                  variant="labelSmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  ID #{employee.userId}
                </Text>
              </View>

              <Text
                variant="bodyMedium"
                numberOfLines={1}
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {[employee.role, employee.department]
                  .filter(Boolean)
                  .join(" • ") || "No department assigned"}
              </Text>

              {employee.location ? (
                <Text
                  variant="bodySmall"
                  numberOfLines={1}
                  style={{
                    color: theme.colors.onSurfaceVariant,
                    marginTop: 2,
                  }}
                >
                  Location: {employee.location}
                </Text>
              ) : null}
            </View>

            <IconButton
              icon="chevron-right"
              size={22}
              iconColor={theme.colors.onSurfaceVariant}
              onPress={() => onEmployeePress(employee.userId)}
            />
          </Card.Content>
        </Card>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    marginTop: 16,
    borderRadius: 12,
  },
  emptyContent: {
    alignItems: "center",
    paddingVertical: 28,
  },
  listContainer: {
    gap: 12,
  },
  listGridWide: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  card: {
    borderRadius: 12,
  },
  cardWide: {
    width: "49%",
  },
  cardContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cardInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  employeeName: {
    fontWeight: "600",
    flex: 1,
  },
});