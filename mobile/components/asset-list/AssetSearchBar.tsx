import { STATUS_OPTIONS } from "@/constants/AssetConstants";
import { LAYOUT } from "@/constants/theme";
import React, { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Button, Menu, TextInput } from "react-native-paper";

interface AssetSearchBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filter: string;
  setFilter: (filter: string) => void;
  onScanPress: () => void;
}

/**
 * Filter options prepend "All" to the supported domain statuses.
 */
const FILTER_OPTIONS = ["All", ...(STATUS_OPTIONS || ["Active", "Stolen"])];

/**
 * Search and filter control panel for the asset inventory list.
 * Includes text search with clear action, status filter dropdown, and barcode scan trigger.
 */
export default function AssetSearchBar({
  searchQuery,
  setSearchQuery,
  filter,
  setFilter,
  onScanPress,
}: AssetSearchBarProps) {
  const [isFilterMenuOpen, setIsFilterMenuOpen] = useState(false);
  const { width } = useWindowDimensions();
  const isWide = width >= LAYOUT.DESKTOP_BREAKPOINT;

  /**
   * Resets the active search query to empty.
   */
  const handleClearSearch = () => {
    setSearchQuery("");
  };

  /**
   * Updates status filter criteria and closes the dropdown menu.
   */
  const handleSelectFilter = (selectedOption: string) => {
    setFilter(selectedOption);
    setIsFilterMenuOpen(false);
  };

  return (
    <View style={[styles.container, isWide && styles.containerWide]}>
      {/* Search Input and Status Dropdown Filter */}
      <View style={[styles.searchRow, isWide && styles.searchRowWide]}>
        <TextInput
          mode="outlined"
          placeholder="Search assets..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          dense
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          left={<TextInput.Icon icon="magnify" />}
          right={
            searchQuery ? (
              <TextInput.Icon
                icon="close-circle"
                onPress={handleClearSearch}
              />
            ) : undefined
          }
          style={styles.searchInput}
        />

        <FilterDropdownMenu
          isOpen={isFilterMenuOpen}
          activeFilter={filter}
          onOpen={() => setIsFilterMenuOpen(true)}
          onClose={() => setIsFilterMenuOpen(false)}
          onSelect={handleSelectFilter}
        />
      </View>

      {/* Barcode / QR Camera Scanner Launcher */}
      <Button
        mode="contained-tonal"
        icon="qrcode-scan"
        onPress={onScanPress}
        style={styles.qrButton}
        contentStyle={isWide ? styles.qrButtonContentWide : undefined}
      >
        Scan QR code to search
      </Button>
    </View>
  );
}

/**
 * Dropdown anchor menu for selecting inventory status filters.
 */
function FilterDropdownMenu({
  isOpen,
  activeFilter,
  onOpen,
  onClose,
  onSelect,
}: {
  isOpen: boolean;
  activeFilter: string;
  onOpen: () => void;
  onClose: () => void;
  onSelect: (option: string) => void;
}) {
  return (
    <Menu
      visible={isOpen}
      onDismiss={onClose}
      anchor={
        <Button
          mode="outlined"
          onPress={onOpen}
          style={styles.filterButton}
          contentStyle={styles.filterButtonContent}
          icon="filter-variant"
          compact
        >
          {activeFilter}
        </Button>
      }
    >
      {FILTER_OPTIONS.map((option) => (
        <Menu.Item
          key={option}
          onPress={() => onSelect(option)}
          title={option}
          leadingIcon={activeFilter === option ? "check" : undefined}
        />
      ))}
    </Menu>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
    gap: 12,
  },
  containerWide: {
    flexDirection: "row",
    alignItems: "center",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchRowWide: {
    flex: 1,
  },
  searchInput: {
    flex: 1,
  },
  filterButton: {
    justifyContent: "center",
    borderRadius: 8,
    height: 44,
  },
  filterButtonContent: {
    height: 44,
  },
  qrButton: {
    borderRadius: 8,
  },
  qrButtonContentWide: {
    height: 44,
  },
});