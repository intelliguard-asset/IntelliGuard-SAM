import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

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
  location: "Lab",
  purchaseDate: "",
  warrantyDate: "",
  manufacturer: "",
};

/**
 * Standard image compression and editing options for invoice attachments.
 */
const INVOICE_IMAGE_PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  allowsEditing: true,
  quality: 0.8,
};

/**
 * Evaluates whether an expiry string corresponds to an expired date relative to today.
 */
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

/**
 * Custom hook encapsulating asset creation/editing form state, field validation,
 * image acquisition for OCR, and modal date picker triggers.
 */
export const useAssetForm = (initialData?: Partial<AssetFormData>) => {
  const [form, setForm] = useState<AssetFormData>({
    ...DEFAULT_FORM_STATE,
    ...initialData,
  });

  const [image, setImage] = useState<string | null>(null);
  const [showPurchasePicker, setShowPurchasePicker] = useState(false);
  const [showWarrantyPicker, setShowWarrantyPicker] = useState(false);

  // Sync external prefilled data (e.g., when editing an existing asset)
  useEffect(() => {
    if (initialData) {
      setForm((prev) => ({
        ...prev,
        ...initialData,
      }));
    }
  }, [initialData]);

  /**
   * Updates a specific field on the asset form with strict type checking.
   */
  const updateField = <K extends keyof AssetFormData>(
    field: K,
    value: AssetFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  /**
   * Dismisses the virtual keyboard before showing native date picker overlays.
   */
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
   * Captures an image from either the device camera or the photo library.
   */
  const pickImage = async (useCamera: boolean) => {
    const result = useCamera
      ? await ImagePicker.launchCameraAsync(INVOICE_IMAGE_PICKER_OPTIONS)
      : await ImagePicker.launchImageLibraryAsync(INVOICE_IMAGE_PICKER_OPTIONS);

    if (!result.canceled && result.assets?.[0]?.uri) {
      setImage(result.assets[0].uri);
    }
  };

  /**
   * Discards the currently selected invoice image.
   */
  const removeImage = () => setImage(null);

  /**
   * Resets form fields and attachments to default states.
   */
  const resetForm = () => {
    setForm(DEFAULT_FORM_STATE);
    setImage(null);
  };

  // Basic required field constraints
  const isFormValid =
    form.serialNumber.trim() !== "" && form.model.trim() !== "";

  return {
    form,
    image,
    updateField,
    pickImage,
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