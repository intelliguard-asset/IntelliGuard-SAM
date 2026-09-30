import { StyleSheet } from "react-native";
import { Card, HelperText, Text, TextInput } from "react-native-paper";

interface BasicInfoSectionProps {
  form: {
    serialNumber?: string;
    model?: string;
    manufacturer?: string;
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

        <TextInput
          label="Manufacturer"
          value={form.manufacturer || ""}
          onChangeText={(text) => updateField("manufacturer", text)}
          mode="outlined"
          autoCapitalize="words"
          style={styles.input}
        />


        <TextInput
          label="Status"
          value={form.status || "Active"}
          mode="outlined"
          editable={false}
          disabled
          right={<TextInput.Icon icon="lock-outline" />}
          style={styles.statusInput}
        />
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
  statusInput: {
    marginBottom: 4,
  },
});