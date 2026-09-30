import React, { useEffect, useRef, useState } from "react";
import {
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

import { searchUsersByName, UserSummary } from "@/constants/api";

interface AssignmentSectionProps {
  form: {
    assignedTo?: string;
    department?: string;
    location?: string;
    assignedUserId?: number | null;
    [key: string]: any;
  };
  updateField: (field: string, value: any) => void;
}

export const AssignmentSection = ({
  form,
  updateField,
}: AssignmentSectionProps) => {
  const theme = useTheme();

  const [searchQuery, setSearchQuery] = useState(form.assignedTo || "");
  const [suggestions, setSuggestions] = useState<UserSummary[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const isSelectingRef = useRef(false);

  useEffect(() => {
    setSearchQuery(form.assignedTo || "");
  }, [form.assignedTo]);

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
      } catch (err) {
        console.error("Failed to query users:", err);
        setSuggestions([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, showDropdown]);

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

  return (
    <>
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

          <View style={styles.autocompleteWrapper}>
            <TextInput
              label="Assigned To"
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                updateField("assignedTo", text);
                if (!text.trim()) {
                  updateField("assignedUserId", 0);
                }
                setShowDropdown(true);
              }}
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
                  {suggestions.slice(0, 5).map((user, index) => {
                    const subtitle = [user.department, user.location]
                      .filter(Boolean)
                      .join(" • ");

                    return (
                      <React.Fragment key={user.userId}>
                        <List.Item
                          title={user.fullName}
                          description={subtitle || undefined}
                          left={(props) => <List.Icon {...props} icon="account" />}
                          onPress={() => handleSelectUser(user)}
                          style={styles.suggestionItem}
                        />
                        {index < Math.min(suggestions.length, 5) - 1 && <Divider />}
                      </React.Fragment>
                    );
                  })}
                </ScrollView>
              </Surface>
            )}
          </View>

          <TextInput
            label="Department"
            value={form.department || ""}
            onChangeText={(text) => updateField("department", text)}
            mode="outlined"
            autoCapitalize="words"
            style={styles.input}
          />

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

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 12,
    overflow: "visible",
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