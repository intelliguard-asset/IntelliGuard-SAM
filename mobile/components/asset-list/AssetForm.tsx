// components/asset-list/AssetForm.tsx
import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import {
  Image,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  Button,
  Card,
  Divider,
  IconButton,
  Menu,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";

export interface AssetFormData {
  sn: string;
  model: string;
  status: string;
  user: string;
  dept: string;
  loc: string;
  purchaseDate: string;
  warrantyDate: string;
  image: string | null;
}

interface Props {
  initialData?: AssetFormData;
  onSubmit: (data: AssetFormData) => void;
  onCancel: () => void;
  submitLabel: string;
}

export default function AssetForm({
  initialData,
  onSubmit,
  onCancel,
  submitLabel,
}: Props) {
  const theme = useTheme();

  const [form, setForm] = useState<AssetFormData>(
    initialData || {
      sn: "",
      model: "",
      status: "Active",
      user: "",
      dept: "",
      loc: "",
      purchaseDate: "",
      warrantyDate: "",
      image: null,
    },
  );

  const [statusVisible, setStatusVisible] = useState(false);
  const [showPurchasePicker, setShowPurchasePicker] = useState(false);
  const [showWarrantyPicker, setShowWarrantyPicker] = useState(false);
  const [aiMenuVisible, setAiMenuVisible] = useState(false);

  const isFormValid = form.sn.trim() !== "" && form.model.trim() !== "";

  const triggerPicker = (picker: "purchase" | "warranty") => {
    Keyboard.dismiss();
    setTimeout(() => {
      if (picker === "purchase") setShowPurchasePicker(true);
      else setShowWarrantyPicker(true);
    }, 150);
  };

  const pickImage = async (useCamera: boolean) => {
    setAiMenuVisible(false);
    let result = useCamera
      ? await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 1 })
      : await ImagePicker.launchImageLibraryAsync({
          allowsEditing: true,
          quality: 1,
        });
    if (!result.canceled) setForm({ ...form, image: result.assets[0].uri });
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      {/* AI Upload Card */}
      <Card
        style={[
          styles.card,
          styles.aiCard,
          { backgroundColor: theme.colors.elevation.level2 },
        ]}
        elevation={2}
      >
        <Card.Content>
          <View style={styles.aiContent}>
            <IconButton
              icon="file-document-outline"
              size={30}
              iconColor={theme.colors.primary}
            />
            <View style={styles.aiTextContainer}>
              <Text variant="titleMedium" style={{ fontWeight: "bold" }}>
                Invoice Management
              </Text>
              <Text variant="bodySmall">Upload or update asset invoice</Text>
            </View>
            <Menu
              visible={aiMenuVisible}
              onDismiss={() => setAiMenuVisible(false)}
              anchor={
                <Button mode="outlined" onPress={() => setAiMenuVisible(true)}>
                  Upload
                </Button>
              }
            >
              <Menu.Item
                onPress={() => pickImage(false)}
                title="Gallery"
                leadingIcon="image"
              />
              <Menu.Item
                onPress={() => pickImage(true)}
                title="Camera"
                leadingIcon="camera"
              />
            </Menu>
          </View>
          {form.image && (
            <View style={styles.previewContainer}>
              <Divider style={{ marginVertical: 12 }} />
              <Image source={{ uri: form.image }} style={styles.previewImage} />
              <Button
                compact
                onPress={() => setForm({ ...form, image: null })}
                textColor={theme.colors.error}
              >
                Remove
              </Button>
            </View>
          )}
        </Card.Content>
      </Card>

      <Card style={styles.card} elevation={1}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionHeader}>
            Basic Information
          </Text>
          <TextInput
            label="Serial Number *"
            value={form.sn}
            onChangeText={(t) => setForm({ ...form, sn: t })}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="Model *"
            value={form.model}
            onChangeText={(t) => setForm({ ...form, model: t })}
            mode="outlined"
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
                    value={form.status}
                    mode="outlined"
                    right={<TextInput.Icon icon="chevron-down" />}
                  />
                </View>
              </Pressable>
            }
          >
            {["Active", "Stolen"].map((opt) => (
              <Menu.Item
                key={opt}
                onPress={() => {
                  setForm({ ...form, status: opt });
                  setStatusVisible(false);
                }}
                title={opt}
              />
            ))}
          </Menu>
        </Card.Content>
      </Card>

      <Card style={styles.card} elevation={1}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionHeader}>
            Assignment & Dates
          </Text>
          <TextInput
            label="Assigned To"
            value={form.user}
            onChangeText={(t) => setForm({ ...form, user: t })}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="Purchase Date (YYYY-MM-DD)"
            value={form.purchaseDate}
            onChangeText={(t) => setForm({ ...form, purchaseDate: t })}
            mode="outlined"
            style={styles.input}
            right={
              <TextInput.Icon
                icon="calendar"
                onPress={() => triggerPicker("purchase")}
              />
            }
          />
          {showPurchasePicker && (
            <DateTimePicker
              value={new Date()}
              mode="date"
              display={Platform.OS === "ios" ? "spinner" : "default"}
              onChange={(e, d) => {
                setShowPurchasePicker(false);
                if (d)
                  setForm({
                    ...form,
                    purchaseDate: d.toISOString().split("T")[0],
                  });
              }}
            />
          )}
        </Card.Content>
      </Card>

      <View style={styles.bottomActions}>
        <Button mode="outlined" onPress={onCancel} style={styles.bottomButton}>
          Cancel
        </Button>
        <Button
          mode="contained"
          disabled={!isFormValid}
          onPress={() => onSubmit(form)}
          style={styles.bottomButton}
        >
          {submitLabel}
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 40 },
  card: { marginBottom: 16, borderRadius: 12 },
  sectionHeader: { fontWeight: "bold", marginBottom: 12 },
  input: { marginBottom: 12 },
  aiCard: { borderStyle: "dashed", borderWidth: 1, borderColor: "#555" },
  aiContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  aiTextContainer: { flex: 1, marginRight: 8 },
  previewContainer: { alignItems: "center" },
  previewImage: {
    width: "100%",
    height: 150,
    borderRadius: 8,
    resizeMode: "contain",
  },
  bottomActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 10,
  },
  bottomButton: { flex: 1, borderRadius: 8 },
});
