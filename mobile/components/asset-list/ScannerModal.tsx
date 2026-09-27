import {
  BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from "expo-camera";
import { useEffect, useState } from "react";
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
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanned, setIsScanned] = useState(false);

  // Reset scan state whenever the modal opens
  useEffect(() => {
    if (visible) {
      setIsScanned(false);
      if (!permission?.granted && permission?.canAskAgain) {
        requestPermission();
      }
    }
  }, [visible]);

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (isScanned || !result?.data) return;
    setIsScanned(true);
    onScan({ data: result.data });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent={true}
      onRequestClose={onClose}
    >
      <View style={styles.scannerContainer}>
        {!permission?.granted ? (
          <View style={styles.permissionContainer}>
            <Text variant="bodyLarge" style={styles.permissionText}>
              Camera permission is required to scan QR codes.
            </Text>
            <Button
              mode="contained"
              onPress={requestPermission}
              style={styles.permissionButton}
            >
              Grant Permission
            </Button>
            <Button mode="text" textColor="#ffffff" onPress={onClose}>
              Cancel
            </Button>
          </View>
        ) : (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              onBarcodeScanned={isScanned ? undefined : handleBarcodeScanned}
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

              {/* Aiming Reticle */}
              <View style={styles.targetFrame}>
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
              </View>

              <Button
                mode="contained"
                onPress={onClose}
                style={styles.scannerCloseButton}
                buttonColor="rgba(255, 255, 255, 0.25)"
                textColor="#ffffff"
              >
                Cancel
              </Button>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scannerContainer: {
    flex: 1,
    backgroundColor: "#000000",
  },
  scannerOverlay: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 70,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
  },
  topTextContainer: {
    alignItems: "center",
    paddingHorizontal: 20,
  },
  scannerText: {
    color: "#ffffff",
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 8,
  },
  scannerSubText: {
    color: "rgba(255, 255, 255, 0.75)",
    textAlign: "center",
  },
  targetFrame: {
    width: 240,
    height: 240,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 32,
    height: 32,
    borderColor: "#38bdf8",
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 8,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 8,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 8,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 8,
  },
  scannerCloseButton: {
    width: 180,
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.5)",
  },
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  permissionText: {
    color: "#ffffff",
    textAlign: "center",
    marginBottom: 20,
  },
  permissionButton: {
    marginBottom: 12,
  },
});
