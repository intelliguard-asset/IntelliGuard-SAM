import { AssetFormData } from "@/hooks/useAssetForm";
import { searchUsersByName } from "@/services/user.service";
import { UserSummary } from "@/types/api";
import React, { useEffect, useRef, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  ActivityIndicator,
  Card,
  Divider,
  List,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";

interface AssignmentSectionProps {
  form: Partial<AssetFormData>;
  updateField: <K extends keyof AssetFormData>(
    field: K,
    value: AssetFormData[K]
  ) => void;
}

const DEBOUNCE_DELAY_MS = 300;
const MAX_SUGGESTIONS_DISPLAYED = 5;

/**
 * Form section capturing asset custodian, organizational department, and physical location.
 * Features debounced live user search with automatic location/department cascading.
 */
export const AssignmentSection = ({
  form,
  updateField,
}: AssignmentSectionProps) => {
  const [searchQuery, setSearchQuery] = useState(form.assignedTo || "");
  const [suggestions, setSuggestions] = useState<UserSummary[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  // Guard ref to prevent triggering an API search immediately after tapping a result
  const isSelectingRef = useRef(false);

  // Synchronize local search input if form model changes externally
  useEffect(() => {
    setSearchQuery(form.assignedTo || "");
  }, [form.assignedTo]);

  // Debounced search effect querying user directory
  useEffect(() => {
    if (isSelectingRef.current) {
      isSelectingRef.current = false;
      return;
    }

    if (!searchQuery.trim() || !showDropdown) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const results = await searchUsersByName(searchQuery);
        setSuggestions(results || []);
      } catch (err: unknown) {
        console.error("Failed to query users:", err);
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, DEBOUNCE_DELAY_MS);

    return () => clearTimeout(timer);
  }, [searchQuery, showDropdown]);

  /**
   * Applies selected user profile to the form, autofilling department and location.
   */
  const handleSelectUser = (user: UserSummary) => {
    isSelectingRef.current = true;

    setSearchQuery(user.fullName);
    updateField("assignedTo", user.fullName);
    updateField("assignedUserId", user.userId);
    updateField("department", user.department || "");
    updateField("location", user.location || "");

    setShowDropdown(false);
    setSuggestions([]);
  };

  /**
   * Handles user typing in the assigned field and clears user ID if input is empty.
   */
  const handleSearchTextChange = (text: string) => {
    setSearchQuery(text);
    updateField("assignedTo", text);
    if (!text.trim()) {
      updateField("assignedUserId", 0);
    }
    setShowDropdown(true);
  };

  return (
    <>
      {/* Tap backdrop to dismiss dropdown */}
      {showDropdown && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setShowDropdown(false)}
        />
      )}

      <Card style={styles.card} elevation={1}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.title}>
            Assignment Details
          </Text>

          {/* Autocomplete Search Input */}
          <View style={styles.autocompleteWrapper}>
            <TextInput
              label="Assigned To"
              value={searchQuery}
              onChangeText={handleSearchTextChange}
              onFocus={() => setShowDropdown(true)}
              mode="outlined"
              autoCapitalize="words"
              right={
                isSearching ? (
                  <TextInput.Icon icon={() => <ActivityIndicator size={18} />} />
                ) : (
                  <TextInput.Icon icon="account-search" />
                )
              }
            />

            {showDropdown && suggestions.length > 0 && (
              <UserSuggestionDropdown
                suggestions={suggestions}
                onSelectUser={handleSelectUser}
              />
            )}
          </View>

          {/* Department Field */}
          <TextInput
            label="Department"
            value={form.department || ""}
            onChangeText={(text) => updateField("department", text)}
            mode="outlined"
            autoCapitalize="words"
            style={styles.input}
          />

          {/* Physical Location Field */}
          <TextInput
            label="Location"
            value={form.location || ""}
            onChangeText={(text) => updateField("location", text)}
            mode="outlined"
            autoCapitalize="words"
            style={styles.input}
          />
        </Card.Content>
      </Card>
    </>
  );
};

/**
 * Floating suggestion overlay presenting matching employee directory records.
 */
function UserSuggestionDropdown({
  suggestions,
  onSelectUser,
}: {
  suggestions: UserSummary[];
  onSelectUser: (user: UserSummary) => void;
}) {
  const theme = useTheme();
  const visibleSuggestions = suggestions.slice(0, MAX_SUGGESTIONS_DISPLAYED);

  return (
    <Surface
      style={[
        styles.dropdown,
        { backgroundColor: theme.colors.elevation.level3 },
      ]}
      elevation={5}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
        showsVerticalScrollIndicator
      >
        {visibleSuggestions.map((user, index) => {
          const subtitle = [user.department, user.location]
            .filter(Boolean)
            .join(" • ");

          return (
            <React.Fragment key={user.userId}>
              <List.Item
                title={user.fullName}
                description={subtitle || undefined}
                left={(props) => <List.Icon {...props} icon="account" />}
                onPress={() => onSelectUser(user)}
                style={styles.suggestionItem}
              />
              {index < visibleSuggestions.length - 1 && <Divider />}
            </React.Fragment>
          );
        })}
      </ScrollView>
    </Surface>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: Platform.OS === "android" ? "visible" : "visible",
    zIndex: 10,
  },
  title: {
    fontWeight: "bold",
    marginBottom: 12,
  },
  autocompleteWrapper: {
    position: "relative",
    zIndex: 50,
    marginBottom: 12,
  },
  dropdown: {
    position: "absolute",
    top: 58,
    left: 0,
    right: 0,
    zIndex: 100,
    borderRadius: 8,
    maxHeight: 220,
    overflow: "hidden",
  },
  suggestionItem: {
    paddingVertical: 2,
  },
  input: {
    marginBottom: 12,
  },
});