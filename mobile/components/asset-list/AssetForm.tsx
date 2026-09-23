import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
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
  serialNumber: string;
  model: string;
  status: string;
  assignedTo: string;
  department: string;
  location: string;
  purchaseDate: string;
  warrantyDate: string;
  image: string | null;
}

interface Props {
  initialData?: Partial<AssetFormData>;
  onSubmit: (data: AssetFormData) => void;
  onCancel: () => void;
  submitLabel: string;
  isEdit?: boolean;
}

const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseDateSafely = (dateStr?: string): Date => {
  if (!dateStr) return new Date();
  const parsed = new Date(dateStr);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

export default function AssetForm({
  initialData,
  onSubmit,
  onCancel,
  submitLabel,
  isEdit = false,
}: Props) {
  const theme = useTheme();

  const [form, setForm] = useState<AssetFormData>({
    serialNumber: initialData?.serialNumber || "",
    model: initialData?.model || "",
    status: initialData?.status || "Active",
    assignedTo: initialData?.assignedTo || "",
    department: initialData?.department || "",
    location: initialData?.location || "",
    purchaseDate: initialData?.purchaseDate || "",
    warrantyDate: initialData?.warrantyDate || "",
    image: initialData?.image || null,
  });

  const [statusVisible, setStatusVisible] = useState(false);
  const [showPurchasePicker, setShowPurchasePicker] = useState(false);
  const [showWarrantyPicker, setShowWarrantyPicker] = useState(false);
  const [aiMenuVisible, setAiMenuVisible] = useState(false);

  const isFormValid =
    form.serialNumber.trim() !== "" && form.model.trim() !== "";

  const triggerPicker = (picker: "purchase" | "warranty") => {
    Keyboard.dismiss();
    setTimeout(() => {
      if (picker === "purchase") setShowPurchasePicker(true);
      else setShowWarrantyPicker(true);
    }, 100);
  };

  const onDateChange = (
    event: DateTimePickerEvent,
    selectedDate: Date | undefined,
    pickerType: "purchase" | "warranty",
  ) => {
    if (Platform.OS === "android") {
      if (pickerType === "purchase") setShowPurchasePicker(false);
      else setShowWarrantyPicker(false);
    }

    if (event.type === "set" && selectedDate) {
      const formatted = formatLocalDate(selectedDate);
      setForm((prev) => ({
        ...prev,
        [pickerType === "purchase" ? "purchaseDate" : "warrantyDate"]:
          formatted,
      }));
    }
  };

  const pickImage = async (useCamera: boolean) => {
    setAiMenuVisible(false);
    const options: ImagePicker.ImagePickerOptions = {
      allowsEditing: true,
      quality: 0.8,
    };

    const result = useCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

    if (!result.canceled && result.assets?.[0]?.uri) {
      setForm((prev) => ({ ...prev, image: result.assets[0].uri }));
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* Invoice Section */}
      <Card
        style={[
          styles.card,
          styles.aiCard,
          {
            backgroundColor: theme.colors.elevation.level2,
            borderColor: theme.colors.outlineVariant,
          },
        ]}
        elevation={2}
      >
        <Card.Content>
          <View style={styles.aiContent}>
            <IconButton
              icon="file-document-outline"
              size={30}
              iconColor={theme.colors.primary}
              style={styles.noMargin}
            />
            <View style={styles.aiTextContainer}>
              <Text
                variant="titleMedium"
                style={[
                  styles.sectionHeader,
                  { color: theme.colors.onSurface },
                ]}
              >
                Invoice Management
              </Text>
              <Text
                variant="bodySmall"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                Upload or update asset invoice
              </Text>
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
              <Divider style={styles.divider} />
              <Image
                source={{ uri: form.image }}
                style={[
                  styles.previewImage,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              />
              <Button
                compact
                onPress={() => setForm((prev) => ({ ...prev, image: null }))}
                textColor={theme.colors.error}
              >
                Remove
              </Button>
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Basic Information */}
      <Card style={styles.card} elevation={1}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionHeader}>
            Basic Information
          </Text>
          <TextInput
            label="Serial Number *"
            value={form.serialNumber}
            disabled={isEdit}
            autoCapitalize="characters"
            autoCorrect={false}
            onChangeText={(t) =>
              setForm((prev) => ({ ...prev, serialNumber: t }))
            }
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="Model *"
            value={form.model}
            autoCapitalize="words"
            onChangeText={(t) => setForm((prev) => ({ ...prev, model: t }))}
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
                    editable={false}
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
                  setForm((prev) => ({ ...prev, status: opt }));
                  setStatusVisible(false);
                }}
                title={opt}
              />
            ))}
          </Menu>
        </Card.Content>
      </Card>

      {/* Assignment Details */}
      <Card style={styles.card} elevation={1}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionHeader}>
            Assignment Details
          </Text>
          <TextInput
            label="Assigned To"
            value={form.assignedTo}
            autoCapitalize="words"
            onChangeText={(t) =>
              setForm((prev) => ({ ...prev, assignedTo: t }))
            }
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="Department"
            value={form.department}
            autoCapitalize="words"
            onChangeText={(t) =>
              setForm((prev) => ({ ...prev, department: t }))
            }
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="Location"
            value={form.location}
            autoCapitalize="words"
            onChangeText={(t) => setForm((prev) => ({ ...prev, location: t }))}
            mode="outlined"
            style={styles.input}
          />
        </Card.Content>
      </Card>

      {/* Purchase & Warranty */}
      <Card style={styles.card} elevation={1}>
        <Card.Content>
          <Text variant="titleMedium" style={styles.sectionHeader}>
            Purchase & Warranty
          </Text>
          <TextInput
            label="Purchase Date"
            value={form.purchaseDate}
            placeholder="YYYY-MM-DD"
            mode="outlined"
            style={styles.input}
            showSoftInputOnFocus={false}
            onPressIn={() => triggerPicker("purchase")}
            right={
              <TextInput.Icon
                icon="calendar"
                onPress={() => triggerPicker("purchase")}
              />
            }
          />
          {showPurchasePicker && (
            <View style={styles.pickerBox}>
              <DateTimePicker
                value={parseDateSafely(form.purchaseDate)}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(e, d) => onDateChange(e, d, "purchase")}
              />
              {Platform.OS === "ios" && (
                <Button onPress={() => setShowPurchasePicker(false)}>
                  Confirm Date
                </Button>
              )}
            </View>
          )}

          <TextInput
            label="Warranty Expiry"
            value={form.warrantyDate}
            placeholder="YYYY-MM-DD"
            mode="outlined"
            style={styles.input}
            showSoftInputOnFocus={false}
            onPressIn={() => triggerPicker("warranty")}
            right={
              <TextInput.Icon
                icon="calendar"
                onPress={() => triggerPicker("warranty")}
              />
            }
          />
          {showWarrantyPicker && (
            <View style={styles.pickerBox}>
              <DateTimePicker
                value={parseDateSafely(form.warrantyDate)}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                onChange={(e, d) => onDateChange(e, d, "warranty")}
              />
              {Platform.OS === "ios" && (
                <Button onPress={() => setShowWarrantyPicker(false)}>
                  Confirm Date
                </Button>
              )}
            </View>
          )}
        </Card.Content>
      </Card>

      {/* Actions */}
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
  aiCard: { borderStyle: "dashed", borderWidth: 1 },
  aiContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  aiTextContainer: { flex: 1, marginHorizontal: 8 },
  noMargin: { margin: 0 },
  previewContainer: { alignItems: "center" },
  divider: { width: "100%", marginVertical: 12 },
  previewImage: {
    width: "100%",
    height: 150,
    borderRadius: 8,
    resizeMode: "contain",
  },
  pickerBox: { marginBottom: 12 },
  bottomActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 12,
    marginTop: 10,
  },
  bottomButton: { flex: 1, borderRadius: 8 },
});
