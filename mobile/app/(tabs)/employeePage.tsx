import { fetchUsers } from "@/services/user.service";
import { UserSummary } from "@/types/api";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Avatar,
  Button,
  Card,
  Chip,
  IconButton,
  Searchbar,
  Text,
  useTheme,
} from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Checks whether an employee matches the active search query and department filter.
 */
function matchesSearchAndFilter(
  employee: UserSummary,
  normalizedQuery: string,
  selectedDepartment: string
): boolean {
  const matchesSearch =
    !normalizedQuery ||
    employee.fullName?.toLowerCase().includes(normalizedQuery) ||
    employee.email?.toLowerCase().includes(normalizedQuery) ||
    employee.role?.toLowerCase().includes(normalizedQuery) ||
    employee.department?.toLowerCase().includes(normalizedQuery) ||
    employee.location?.toLowerCase().includes(normalizedQuery) ||
    String(employee.userId).includes(normalizedQuery);

  const matchesDepartment =
    selectedDepartment === "All" ||
    (employee.department || "Unassigned").toLowerCase() ===
      selectedDepartment.toLowerCase();

  return Boolean(matchesSearch && matchesDepartment);
}

/**
 * Generates up to 2 uppercase initials from an employee's full name.
 */
function getInitials(name?: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Employee directory screen with live search, department filtering,
 * pull-to-refresh, and quick navigation to add, view, or edit records.
 */
export default function EmployeeListScreen() {
  const theme = useTheme();
  const router = useRouter();

  const [employees, setEmployees] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");

  const hasLoadedRef = useRef(false);

  const loadEmployees = useCallback(
    async (showSpinner = false, forceRefresh = false) => {
      try {
        if (showSpinner) setLoading(true);
        setErrorMessage(null);

        const data = await fetchUsers(forceRefresh);
        setEmployees(data);
      } catch (err: unknown) {
        console.error("Error loading employees:", err);
        const message =
          err instanceof Error ? err.message : "Failed to load employees";
        setErrorMessage(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  // Force refresh on focus so edits/additions from sub-screens appear immediately
  useFocusEffect(
    useCallback(() => {
      const isInitial = !hasLoadedRef.current;
      loadEmployees(isInitial, true);
      hasLoadedRef.current = true;
    }, [loadEmployees])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadEmployees(false, true);
  }, [loadEmployees]);

  // Build unique department filter options dynamically from loaded employees
  const departments = useMemo(() => {
    const unique = new Set<string>();
    employees.forEach((emp) => {
      if (emp.department?.trim()) {
        unique.add(emp.department.trim());
      }
    });
    return ["All", ...Array.from(unique).sort()];
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return employees.filter((emp) =>
      matchesSearchAndFilter(emp, query, departmentFilter)
    );
  }, [employees, searchQuery, departmentFilter]);

  const navigateToEmployee = (userId: number) => {
    router.push({
      pathname: "/employee/[id]",
      params: { id: String(userId) },
    });
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        <View style={styles.centerWrapper}>
          <View style={styles.paddingContainer}>
            {/* Header Title & Add Action */}
            <View style={styles.headerRow}>
              <View>
                <Text
                  variant="headlineMedium"
                  style={[styles.title, { color: theme.colors.onBackground }]}
                >
                  Employee Directory
                </Text>
                <Text
                  variant="bodyMedium"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {filteredEmployees.length} employees found
                </Text>
              </View>

              <Button
                mode="contained"
                icon="account-plus"
                onPress={() => router.push("/employee/add")}
                style={styles.addButton}
              >
                Add Employee
              </Button>
            </View>

            {/* Search Input */}
            <Searchbar
              placeholder="Search name, role, department, location..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[
                styles.searchBar,
                { backgroundColor: theme.colors.elevation.level2 },
              ]}
            />

            {/* Department Filter Chips */}
            {departments.length > 1 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {departments.map((dept) => (
                  <Chip
                    key={dept}
                    selected={departmentFilter === dept}
                    onPress={() => setDepartmentFilter(dept)}
                    style={styles.chip}
                  >
                    {dept}
                  </Chip>
                ))}
              </ScrollView>
            )}

            {/* Content States */}
            {loading && !refreshing ? (
              <ActivityIndicator
                size="large"
                color={theme.colors.primary}
                style={styles.loader}
              />
            ) : errorMessage ? (
              <View style={styles.errorContainer}>
                <Text style={{ color: theme.colors.error, marginBottom: 8 }}>
                  {errorMessage}
                </Text>
                <Button
                  mode="outlined"
                  onPress={() => loadEmployees(true, true)}
                >
                  Retry
                </Button>
              </View>
            ) : filteredEmployees.length === 0 ? (
              <Card
                mode="outlined"
                style={[
                  styles.emptyCard,
                  { backgroundColor: theme.colors.surface },
                ]}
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
                    Try adjusting your search or add a new employee to the
                    directory.
                  </Text>
                </Card.Content>
              </Card>
            ) : (
              <View style={styles.listContainer}>
                {filteredEmployees.map((employee) => (
                  <Card
                    key={employee.userId}
                    mode="outlined"
                    onPress={() => navigateToEmployee(employee.userId)}
                    style={[
                      styles.card,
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
                        onPress={() => navigateToEmployee(employee.userId)}
                      />
                    </Card.Content>
                  </Card>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingBottom: 32 },
  centerWrapper: {
    width: "100%",
    alignItems: "center",
  },
  paddingContainer: {
    width: "100%",
    maxWidth: 1200,
    padding: 20,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },
  title: { fontWeight: "bold" },
  addButton: { borderRadius: 8 },
  searchBar: {
    borderRadius: 10,
    marginBottom: 12,
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
    paddingBottom: 14,
  },
  chip: {
    borderRadius: 8,
  },
  loader: { marginTop: 40 },
  errorContainer: { marginTop: 40, alignItems: "center" },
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
  card: {
    borderRadius: 12,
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