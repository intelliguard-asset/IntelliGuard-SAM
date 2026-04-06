import React from "react";
import { Card, TextInput, Text } from "react-native-paper";

export const AssignmentSection = ({ form, updateField }: any) => (
  <Card style={{ marginBottom: 16 }} elevation={1}>
    <Card.Content>
      <Text variant="titleMedium" style={{ fontWeight: "bold", marginBottom: 12 }}>
        Assignment Details
      </Text>

      <TextInput
        label="Assigned To"
        value={form.assignedTo}
        onChangeText={(t) => updateField("assignedTo", t)}
        mode="outlined"
        style={{ marginBottom: 12 }}
      />

      <TextInput
        label="Department"
        value={form.department}
        onChangeText={(t) => updateField("department", t)}
        mode="outlined"
        style={{ marginBottom: 12 }}
      />

      <TextInput
        label="Location"
        value={form.location}
        onChangeText={(t) => updateField("location", t)}
        mode="outlined"
        style={{ marginBottom: 12 }}
      />
    </Card.Content>
  </Card>
);