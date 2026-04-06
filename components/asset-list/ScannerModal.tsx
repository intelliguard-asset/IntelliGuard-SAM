import { CameraView } from "expo-camera";
import React from "react";
import { Modal, StyleSheet, View } from "react-native";
import { Button, Text } from "react-native-paper";

interface ScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScan: (data: { data: string }) => void;
}

export default function ScannerModal({
  visible,
  onClose,
  onScan,
}: ScannerModalProps) {
  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.scannerContainer}>
        <CameraView
          style={StyleSheet.absoluteFillObject}
          onBarcodeScanned={onScan}
          barcodeScannerSettings={{
            barcodeTypes: ["qr"],
          }}
        />

        <View style={styles.scannerOverlay}>
          <View style={styles.topTextContainer}>
            <Text variant="titleLarge" style={styles.scannerText}>
              Scan Asset QR Code
            </Text>
            <Text variant="bodyMedium" style={styles.scannerSubText}>
              Align the code within the frame to search
            </Text>
          </View>

          <Button
            mode="contained"
            onPress={onClose}
            style={styles.scannerCloseButton}
            buttonColor="rgba(255, 255, 255, 0.3)"
            textColor="white"
          >
            Cancel
          </Button>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scannerContainer: {
    flex: 1,
    backgroundColor: "black",
  },
  scannerOverlay: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 80,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  topTextContainer: {
    alignItems: "center",
    paddingHorizontal: 20,
  },
  scannerText: {
    color: "white",
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 8,
  },
  scannerSubText: {
    color: "rgba(255, 255, 255, 0.7)",
    textAlign: "center",
  },
  scannerCloseButton: {
    width: 200,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "white",
  },
});
