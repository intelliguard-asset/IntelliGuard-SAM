import { STATUS_OPTIONS } from "@/constants/AssetConstants";
import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";
import { Card, Menu, Text, TextInput } from "react-native-paper";

interface BasicInfoSectionProps {
  form: {
    serialNumber?: string;
    model?: string;
    status?: string;
    [key: string]: any;
  };
  updateField: (field: string, value: string) => void;
  isEdit?: boolean;
}

export const BasicInfoSection = ({
  form,
  updateField,
  isEdit = false,
}: BasicInfoSectionProps) => {
  const [statusVisible, setStatusVisible] = useState(false);

  return (
    <Card style={styles.card} elevation={1}>
      <Card.Content>
        <Text variant="titleMedium" style={styles.title}>
          Basic Information
        </Text>

        <TextInput
          label="Serial Number *"
          value={form.serialNumber || ""}
          onChangeText={(text) => updateField("serialNumber", text)}
          mode="outlined"
          disabled={isEdit}
          autoCapitalize="characters"
          autoCorrect={false}
          style={styles.input}
        />

        <TextInput
          label="Model *"
          value={form.model || ""}
          onChangeText={(text) => updateField("model", text)}
          mode="outlined"
          autoCapitalize="words"
          style={styles.input}
        />

        <Menu
          visible={statusVisible}
          onDismiss={() => setStatusVisible(false)}
          anchor={
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setStatusVisible(true);
              }}
            >
              <View pointerEvents="none">
                <TextInput
                  label="Status"
                  value={form.status || ""}
                  mode="outlined"
                  editable={false}
                  right={<TextInput.Icon icon="chevron-down" />}
                />
              </View>
            </Pressable>
          }
        >
          {STATUS_OPTIONS.map((opt) => (
            <Menu.Item
              key={opt}
              onPress={() => {
                updateField("status", opt);
                setStatusVisible(false);
              }}
              title={opt}
            />
          ))}
        </Menu>
      </Card.Content>
    </Card>
  );
};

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
