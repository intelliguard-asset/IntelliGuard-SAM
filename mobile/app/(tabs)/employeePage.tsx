import EmployeeList from "@/components/employee-list/EmployeeList";
import EmployeeSearchBar from "@/components/employee-list/EmployeeSearchBar";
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
import { Button, Text, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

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

            {/* Search & Department Filters */}
            <EmployeeSearchBar
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              departments={departments}
              departmentFilter={departmentFilter}
              setDepartmentFilter={setDepartmentFilter}
            />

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
            ) : (
              <EmployeeList
                employees={filteredEmployees}
                onEmployeePress={navigateToEmployee}
              />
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
  loader: { marginTop: 40 },
  errorContainer: { marginTop: 40, alignItems: "center" },
});