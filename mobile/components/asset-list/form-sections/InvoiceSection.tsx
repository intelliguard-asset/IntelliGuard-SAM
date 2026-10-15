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

interface InvoiceSectionProps {
  image: string | null;
  pickImage: (useCamera: boolean) => void | Promise<void>;
  removeImage: () => void;
  isScanning: boolean;
  processImage: () => Promise<void>;
}

/**
 * Section for uploading physical or digital invoice receipts.
 * Supports image capture via camera or device gallery and triggers backend OCR parsing.
 */
export const InvoiceSection = ({
  image,
  pickImage,
  removeImage,
  isScanning,
  processImage,
}: InvoiceSectionProps) => {
  const [isUploadMenuVisible, setIsUploadMenuVisible] = useState(false);
  const theme = useTheme();

  /**
   * Closes the source selector menu and triggers the chosen image picker method.
   */
  const handleSelectSource = (useCamera: boolean) => {
    setIsUploadMenuVisible(false);
    pickImage(useCamera);
  };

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
        {/* Header and Upload Source Selector */}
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
              {isScanning
                ? "Scanning invoice with AI... please wait"
                : "Attach an invoice image and process to auto-fill details."}
            </Text>
          </View>

          <UploadSourceMenu
            visible={isUploadMenuVisible}
            disabled={isScanning}
            onOpen={() => setIsUploadMenuVisible(true)}
            onClose={() => setIsUploadMenuVisible(false)}
            onSelectSource={handleSelectSource}
          />
        </View>

        {/* Selected Image Preview with Removal and Process Actions */}
        {image && (
          <InvoiceImagePreview
            imageUri={image}
            isScanning={isScanning}
            onRemove={removeImage}
            onProcess={processImage}
          />
        )}
      </Card.Content>
    </Card>
  );
};

/**
 * Anchor menu for choosing between Camera capture and Photo Gallery selection.
 */
function UploadSourceMenu({
  visible,
  disabled,
  onOpen,
  onClose,
  onSelectSource,
}: {
  visible: boolean;
  disabled?: boolean;
  onOpen: () => void;
  onClose: () => void;
  onSelectSource: (useCamera: boolean) => void;
}) {
  return (
    <Menu
      visible={visible}
      onDismiss={onClose}
      anchor={
        <Button mode="outlined" onPress={onOpen} icon="upload" disabled={disabled}>
          Upload
        </Button>
      }
    >
      <Menu.Item
        onPress={() => onSelectSource(false)}
        title="Gallery"
        leadingIcon="image"
      />
      <Menu.Item
        onPress={() => onSelectSource(true)}
        title="Camera"
        leadingIcon="camera"
      />
    </Menu>
  );
}

/**
 * Displays the selected invoice document thumbnail with side-by-side action buttons.
 */
function InvoiceImagePreview({
  imageUri,
  isScanning,
  onRemove,
  onProcess,
}: {
  imageUri: string;
  isScanning: boolean;
  onRemove: () => void;
  onProcess: () => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.previewContainer}>
      <Divider style={styles.divider} />
      <Image
        source={{ uri: imageUri }}
        accessibilityLabel="Uploaded invoice preview"
        style={[
          styles.previewImage,
          { backgroundColor: theme.colors.surfaceVariant },
        ]}
      />
      <View style={styles.actionRow}>
        {/* Remove Image Action */}
        <Button
          compact
          mode="outlined"
          icon="delete-outline"
          onPress={onRemove}
          disabled={isScanning}
          textColor={theme.colors.error}
          style={styles.actionButton}
        >
          Remove
        </Button>

        {/* Process OCR Action */}
        <Button
          compact
          mode="contained"
          icon="text-recognition"
          onPress={onProcess}
          loading={isScanning}
          disabled={isScanning}
          style={styles.actionButton}
        >
          {isScanning ? "Processing..." : "Process OCR"}
        </Button>
      </View>
    </View>
  );
}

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
  actionRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
    width: "100%",
    justifyContent: "space-between",
  },
  actionButton: {
    flex: 1,
    borderRadius: 8,
  },
});