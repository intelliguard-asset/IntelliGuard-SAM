import React from "react";
import { ScrollView, StyleSheet } from "react-native";
import { Chip, Searchbar, useTheme } from "react-native-paper";

interface EmployeeSearchBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  departments: string[];
  departmentFilter: string;
  setDepartmentFilter: (dept: string) => void;
}

export default function EmployeeSearchBar({
  searchQuery,
  setSearchQuery,
  departments,
  departmentFilter,
  setDepartmentFilter,
}: EmployeeSearchBarProps) {
  const theme = useTheme();

  return (
    <>
      <Searchbar
        placeholder="Search name, role, department, location..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        style={[
          styles.searchBar,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
      />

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
    </>
  );
}

const styles = StyleSheet.create({
  searchBar: {
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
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
});