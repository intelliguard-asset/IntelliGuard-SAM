import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import {
  Button,
  Card,
  Divider,
  IconButton,
  Menu,
  Text,
  useTheme,
} from "react-native-paper";

interface InvoiceSectionProps {
  image: string | null;
  pickImage: (useCamera: boolean) => void;
  removeImage: () => void;
}

export const InvoiceSection = ({
  image,
  pickImage,
  removeImage,
}: InvoiceSectionProps) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const theme = useTheme();

  return (
    <Card
      style={[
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
            style={styles.icon}
          />
          <View style={styles.textContainer}>
            <Text
              variant="titleMedium"
              style={[styles.title, { color: theme.colors.onSurface }]}
            >
              AI Invoice Upload
            </Text>
            <Text
              variant="bodySmall"
              style={{ color: theme.colors.onSurfaceVariant }}
            >
              OCR parsing will auto-fill details.
            </Text>
          </View>
          <Menu
            visible={menuVisible}
            onDismiss={() => setMenuVisible(false)}
            anchor={
              <Button mode="outlined" onPress={() => setMenuVisible(true)}>
                Upload
              </Button>
            }
          >
            <Menu.Item
              onPress={() => {
                pickImage(false);
                setMenuVisible(false);
              }}
              title="Gallery"
              leadingIcon="image"
            />
            <Menu.Item
              onPress={() => {
                pickImage(true);
                setMenuVisible(false);
              }}
              title="Camera"
              leadingIcon="camera"
            />
          </Menu>
        </View>

        {image && (
          <View style={styles.previewContainer}>
            <Divider style={styles.divider} />
            <Image
              source={{ uri: image }}
              style={[
                styles.previewImage,
                { backgroundColor: theme.colors.surfaceVariant },
              ]}
            />
            <Button
              compact
              onPress={removeImage}
              textColor={theme.colors.error}
              style={styles.removeButton}
            >
              Remove Image
            </Button>
          </View>
        )}
      </Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  aiCard: {
    marginBottom: 20,
    borderRadius: 12,
    borderStyle: "dashed",
    borderWidth: 1,
  },
  aiContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  icon: {
    margin: 0,
    marginRight: 8,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontWeight: "bold",
  },
  previewContainer: {
    marginTop: 10,
    alignItems: "center",
  },
  divider: {
    width: "100%",
    marginVertical: 12,
  },
  previewImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    resizeMode: "contain",
  },
  removeButton: {
    marginTop: 6,
  },
});
