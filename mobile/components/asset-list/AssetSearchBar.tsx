import { STATUS_OPTIONS } from "@/constants/AssetConstants";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Menu, TextInput } from "react-native-paper";

interface AssetSearchBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filter: string;
  setFilter: (filter: string) => void;
  onScanPress: () => void;
}

const FILTER_OPTIONS = ["All", ...(STATUS_OPTIONS || ["Active", "Stolen"])];

export default function AssetSearchBar({
  searchQuery,
  setSearchQuery,
  filter,
  setFilter,
  onScanPress,
}: AssetSearchBarProps) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <TextInput
          mode="outlined"
          placeholder="Search assets..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          dense
          autoCapitalize="none"
          autoCorrect={false}
          left={<TextInput.Icon icon="magnify" />}
          right={
            searchQuery ? (
              <TextInput.Icon
                icon="close-circle"
                onPress={() => setSearchQuery("")}
              />
            ) : undefined
          }
          style={styles.searchInput}
        />

        <Menu
          visible={visible}
          onDismiss={() => setVisible(false)}
          anchor={
            <Button
              mode="outlined"
              onPress={() => setVisible(true)}
              style={styles.filterButton}
              icon="filter-variant"
              compact
            >
              {filter}
            </Button>
          }
        >
          {FILTER_OPTIONS.map((option) => (
            <Menu.Item
              key={option}
              onPress={() => {
                setFilter(option);
                setVisible(false);
              }}
              title={option}
            />
          ))}
        </Menu>
      </View>

      <Button
        mode="contained-tonal"
        icon="qrcode-scan"
        onPress={onScanPress}
        style={styles.qrButton}
      >
        Scan QR code to search
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 15,
  },
  searchInput: {
    flex: 1,
  },
  filterButton: {
    justifyContent: "center",
    borderRadius: 8,
  },
  qrButton: {
    borderRadius: 8,
  },
});
