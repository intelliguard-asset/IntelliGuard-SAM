import React, { useState } from "react";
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

export const InvoiceSection = ({ image, pickImage, removeImage }: any) => {
  const [menuVisible, setMenuVisible] = useState(false);
  const theme = useTheme();

  return (
    <Card
      style={[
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
          <View style={{ flex: 1 }}>
            <Text variant="titleMedium" style={{ fontWeight: "bold" }}>
              AI Invoice Upload
            </Text>
            <Text variant="bodySmall">OCR parsing will auto-fill details.</Text>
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
          <View style={{ marginTop: 10, alignItems: "center" }}>
            <Divider style={{ width: "100%", marginVertical: 12 }} />
            <Image source={{ uri: image }} style={styles.previewImage} />
            <Button
              compact
              onPress={removeImage}
              textColor={theme.colors.error}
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
    borderColor: "#555",
  },
  aiContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  previewImage: {
    width: "100%",
    height: 200,
    borderRadius: 8,
    resizeMode: "contain",
    backgroundColor: "#000",
  },
});
