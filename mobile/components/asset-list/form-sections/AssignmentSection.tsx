import React from "react";
import { StyleSheet } from "react-native";
import { Card, Text, TextInput } from "react-native-paper";

interface AssignmentSectionProps {
  form: {
    assignedTo?: string;
    department?: string;
    location?: string;
    [key: string]: any;
  };
  updateField: (field: string, value: string) => void;
}

export const AssignmentSection = ({
  form,
  updateField,
}: AssignmentSectionProps) => (
  <Card style={styles.card} elevation={1}>
    <Card.Content>
      <Text variant="titleMedium" style={styles.title}>
        Assignment Details
      </Text>

      <TextInput
        label="Assigned To"
        value={form.assignedTo || ""}
        onChangeText={(text) => updateField("assignedTo", text)}
        mode="outlined"
        autoCapitalize="words"
        style={styles.input}
      />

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
);

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
    borderRadius: 12,
  },
  title: {
    fontWeight: "bold",
    marginBottom: 12,
  },
  input: {
    marginBottom: 12,
  },
});