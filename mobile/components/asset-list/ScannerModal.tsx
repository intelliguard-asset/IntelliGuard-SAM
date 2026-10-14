import {
  BarcodeScanningResult,
  CameraView,
  useCameraPermissions,
} from "expo-camera";
import React, { useEffect, useState } from "react";
import { Linking, Modal, StyleSheet, View } from "react-native";
import { Button, IconButton, Text } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";

interface ScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScan: (data: { data: string }) => void;
}

const SUPPORTED_BARCODE_TYPES = [
  "qr",
  "code128",
  "code39",
  "ean13",
  "ean8",
] as const;

/**
 * Fullscreen camera modal for scanning 1D barcodes and 2D QR asset tags.
 * Manages device permissions, torch illumination, and single-scan debounce.
 */
export default function ScannerModal({
  visible,
  onClose,
  onScan,
}: ScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanned, setIsScanned] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  // Reset scan state and request hardware permission whenever modal opens
  useEffect(() => {
    if (visible) {
      setIsScanned(false);
      setTorchOn(false);
      if (!permission?.granted && permission?.canAskAgain) {
        requestPermission();
      }
    }
  }, [
    visible,
    permission?.granted,
    permission?.canAskAgain,
    requestPermission,
  ]);

  /**
   * Dispatches the scanned barcode value once and blocks duplicate reads.
   */
  function handleBarcodeScanned(result: BarcodeScanningResult) {
    if (isScanned || !result?.data) {
      return;
    }

    setIsScanned(true);

    onScan({ data: result.data });
  }

  /**
   * Toggles camera flashlight state.
   */
  const handleToggleTorch = () => {
    setTorchOn((prev) => !prev);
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
          <CameraPermissionFallback
            canAskAgain={permission?.canAskAgain}
            onRequestPermission={requestPermission}
            onClose={onClose}
          />
        ) : (
          <>
            <CameraView
              style={StyleSheet.absoluteFill}
              enableTorch={torchOn}
              onBarcodeScanned={isScanned ? undefined : handleBarcodeScanned}
              barcodeScannerSettings={{
                barcodeTypes: [...SUPPORTED_BARCODE_TYPES],
              }}
            />

            <SafeAreaView
              edges={["top", "bottom"]}
              style={styles.scannerOverlay}
            >
              <ScannerTopBar
                torchOn={torchOn}
                onToggleTorch={handleToggleTorch}
              />

              <ScannerReticle />

              <Button
                mode="contained"
                onPress={onClose}
                style={styles.scannerCloseButton}
                buttonColor="rgba(255, 255, 255, 0.22)"
                textColor="#ffffff"
              >
                Cancel
              </Button>
            </SafeAreaView>
          </>
        )}
      </View>
    </Modal>
  );
}

/**
 * Top control bar containing instructions and torch switch.
 */
function ScannerTopBar({
  torchOn,
  onToggleTorch,
}: {
  torchOn: boolean;
  onToggleTorch: () => void;
}) {
  return (
    <View style={styles.topBar}>
      <View style={styles.topTextContainer}>
        <Text variant="titleMedium" style={styles.scannerText}>
          Scan Asset Tag
        </Text>
        <Text variant="bodySmall" style={styles.scannerSubText}>
          Align QR or barcode inside the frame
        </Text>
      </View>

      <IconButton
        icon={torchOn ? "flash" : "flash-off"}
        iconColor="#ffffff"
        size={24}
        mode="contained"
        containerColor="rgba(0, 0, 0, 0.4)"
        onPress={onToggleTorch}
      />
    </View>
  );
}

/**
 * Aiming reticle overlay with accented corner indicators.
 */
function ScannerReticle() {
  return (
    <View style={styles.targetFrame}>
      <View style={[styles.corner, styles.topLeft]} />
      <View style={[styles.corner, styles.topRight]} />
      <View style={[styles.corner, styles.bottomLeft]} />
      <View style={[styles.corner, styles.bottomRight]} />
    </View>
  );
}

/**
 * Fallback screen presented when device camera permissions are missing or denied.
 */
function CameraPermissionFallback({
  canAskAgain,
  onRequestPermission,
  onClose,
}: {
  canAskAgain?: boolean;
  onRequestPermission: () => void;
  onClose: () => void;
}) {
  const handleOpenSettings = async () => {
    await Linking.openSettings();
  };

  return (
    <SafeAreaView style={styles.permissionContainer}>
      <IconButton
        icon="camera-off"
        size={54}
        iconColor="#ef4444"
        style={styles.permissionIcon}
      />
      <Text variant="titleMedium" style={styles.permissionTitle}>
        Camera Access Required
      </Text>
      <Text variant="bodyMedium" style={styles.permissionText}>
        IntelliGuard needs camera permission to scan barcodes and QR tags on
        assets.
      </Text>

      {canAskAgain ? (
        <Button
          mode="contained"
          onPress={onRequestPermission}
          style={styles.actionBtn}
        >
          Grant Permission
        </Button>
      ) : (
        <Button
          mode="contained"
          onPress={handleOpenSettings}
          icon="cog"
          style={styles.actionBtn}
        >
          Open Device Settings
        </Button>
      )}

      <Button mode="text" textColor="#9ca3af" onPress={onClose}>
        Cancel
      </Button>
    </SafeAreaView>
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
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
  },
  topTextContainer: {
    flex: 1,
  },
  scannerText: {
    color: "#ffffff",
    fontWeight: "bold",
  },
  scannerSubText: {
    color: "rgba(255, 255, 255, 0.75)",
  },
  targetFrame: {
    width: 250,
    height: 250,
    position: "relative",
  },
  corner: {
    position: "absolute",
    width: 34,
    height: 34,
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
    width: 160,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.4)",
  },
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 28,
  },
  permissionIcon: {
    marginBottom: 8,
  },
  permissionTitle: {
    color: "#ffffff",
    fontWeight: "bold",
    marginBottom: 6,
  },
  permissionText: {
    color: "rgba(255, 255, 255, 0.75)",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  actionBtn: {
    marginBottom: 12,
    borderRadius: 8,
    width: 200,
  },
});
