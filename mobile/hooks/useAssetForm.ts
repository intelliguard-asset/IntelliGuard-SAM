import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useState } from "react";
import { Keyboard, Alert } from "react-native";
import { scanInvoiceImage } from "@/services/invoice.service";
import { OcrResponse } from "@/types/api";
import { ApiError } from "@/services/api.client";
import { sanitizeDate } from "@/utils/assetAdapter";

export interface AssetFormData {
  serialNumber: string;
  model: string;
  status: string;
  assignedTo?: string;
  assignedUserId?: number | null;
  department?: string;
  location?: string;
  purchaseDate?: string;
  warrantyDate?: string;
  manufacturer?: string;
}

const DEFAULT_FORM_STATE: AssetFormData = {
  serialNumber: "",
  model: "",
  status: "Active",
  assignedTo: "",
  assignedUserId: 0,
  department: "",
  location: "",
  purchaseDate: "",
  warrantyDate: "",
  manufacturer: "",
};

const INVOICE_IMAGE_PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ["images"],
  allowsEditing: false,
  quality: 0.8,
};

export function checkIsWarrantyExpired(expiryDate?: string): boolean {
  if (!expiryDate || !expiryDate.trim() || expiryDate.toLowerCase() === "yyyy-mm-dd") {
    return false;
  }
  const expiry = new Date(expiryDate);
  if (isNaN(expiry.getTime())) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return expiry < today;
}

function calculateDefaultWarranty(purchaseDateStr?: string | null): string | undefined {
  if (!purchaseDateStr) return undefined;
  const parsed = new Date(purchaseDateStr);
  if (isNaN(parsed.getTime())) return undefined;

  parsed.setFullYear(parsed.getFullYear() + 1);
  return parsed.toISOString().split("T")[0];
}

export const useAssetForm = (initialData?: Partial<AssetFormData>) => {
  const [form, setForm] = useState<AssetFormData>({
    ...DEFAULT_FORM_STATE,
    ...initialData,
  });

  const [image, setImage] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [ocrData, setOcrData] = useState<OcrResponse | null>(null);
  const [showPurchasePicker, setShowPurchasePicker] = useState(false);
  const [showWarrantyPicker, setShowWarrantyPicker] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm((prev) => ({
        ...prev,
        ...initialData,
      }));
    }
  }, [initialData]);

  const updateField = useCallback(<K extends keyof AssetFormData>(
    field: K,
    value: AssetFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  }, []);

  const triggerPicker = (type: "purchase" | "warranty") => {
    Keyboard.dismiss();
    setTimeout(() => {
      if (type === "purchase") {
        setShowPurchasePicker(true);
      } else {
        setShowWarrantyPicker(true);
      }
    }, 100);
  };

  /**
   * Only acquires the image and saves it to state without initiating network upload.
   */
  const pickImage = async (useCamera: boolean) => {
    const permission = useCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Permission Required",
        "Camera / library access is required to attach an invoice image."
      );
      return;
    }

    const result = useCamera
      ? await ImagePicker.launchCameraAsync(INVOICE_IMAGE_PICKER_OPTIONS)
      : await ImagePicker.launchImageLibraryAsync(INVOICE_IMAGE_PICKER_OPTIONS);

    if (!result.canceled && result.assets?.[0]?.uri) {
      setImage(result.assets[0].uri);
    }
  };

  /**
   * Explicitly triggers OCR processing for the currently attached image.
   */
  const processImage = async () => {
    if (!image) {
      Alert.alert("No Image Attached", "Please attach an image before scanning.");
      return;
    }

    try {
      setIsScanning(true);
      const result = await scanInvoiceImage(image);
      setOcrData(result);

      const raw = result.rawText || "";
      const serialMatch = raw.match(/(?:Serial\s*(?:Number|No|#)?|S\/N)[:\s]+([A-Za-z0-9-]+)/i);
      const modelMatch = raw.match(/(?:Model(?:\s*(?:Name|No|#))?)[:\s]+([A-Za-z0-9-\s]+)/i);
      const warrantyMatch = raw.match(/(?:Warranty|Warranty\s*Expiry|Expires?)[:\s]+([A-Za-z0-9\s,\/-]+)/i);

      const extractedSerial = serialMatch ? serialMatch[1].trim() : null;
      const extractedModel = modelMatch ? modelMatch[1].split("\n")[0].trim() : null;
      const rawWarranty = warrantyMatch ? warrantyMatch[1].split("\n")[0].trim() : null;
      const explicitWarranty = sanitizeDate(rawWarranty);
      const parsedPurchaseDate = sanitizeDate(result.invoiceDate);
      const computedWarranty = explicitWarranty || calculateDefaultWarranty(parsedPurchaseDate);

      setForm((prev) => ({
        ...prev,
        serialNumber: extractedSerial || prev.serialNumber,
        model: extractedModel || prev.model,
        manufacturer: result.vendorName || prev.manufacturer,
        purchaseDate: parsedPurchaseDate || prev.purchaseDate,
        warrantyDate: computedWarranty || prev.warrantyDate,
      }));
    } catch (err: unknown) {
      const message =
        err instanceof ApiError || err instanceof Error
          ? err.message
          : "Failed to scan invoice image.";
      Alert.alert("OCR Scan Notice", message);
    } finally {
      setIsScanning(false);
    }
  };

  const removeImage = () => {
    setImage(null);
    setOcrData(null);
  };

  const resetForm = () => {
    setForm(DEFAULT_FORM_STATE);
    setImage(null);
    setOcrData(null);
  };

  const isFormValid =
    form.serialNumber.trim() !== "" && form.model.trim() !== "";

  return {
    form,
    image,
    isScanning,
    ocrData,
    updateField,
    pickImage,
    processImage,
    removeImage,
    isFormValid,
    resetForm,
    showPurchasePicker,
    setShowPurchasePicker,
    showWarrantyPicker,
    setShowWarrantyPicker,
    triggerPicker,
    isWarrantyExpired: checkIsWarrantyExpired(form.warrantyDate),
  };
};