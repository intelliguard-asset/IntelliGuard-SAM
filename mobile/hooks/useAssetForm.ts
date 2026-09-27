import { Asset } from "@/constants/MockData";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

export const useAssetForm = (initialData?: Asset) => {
  const [form, setForm] = useState<Asset>(
    initialData || {
      serialNumber: "",
      model: "",
      status: "Active",
      assignedTo: "",
      department: "",
      location: "",
      purchaseDate: "",
      warrantyDate: "",
      manufacturer: "",
    },
  );

  const [image, setImage] = useState<string | null>(null);

  const [showPurchasePicker, setShowPurchasePicker] = useState(false);
  const [showWarrantyPicker, setShowWarrantyPicker] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm(initialData);
    }
  }, [initialData]);

  const getWarrantyInfo = (expiryDate?: string) => {
    if (
      !expiryDate ||
      expiryDate.trim() === "" ||
      expiryDate === "yyyy-mm-dd"
    ) {
      return { label: "No Data", color: "#6b7280", isExpired: false };
    }

    const expiry = new Date(expiryDate);
    if (isNaN(expiry.getTime())) {
      return { label: "Invalid Date", color: "#6b7280", isExpired: false };
    }

    const today = new Date();
    const isExpired = expiry < today;

    return {
      label: isExpired ? "Expired" : "Active",
      color: isExpired ? "#dc2626" : "#16a34a",
      isExpired,
    };
  };

  // Accepts any keyof Asset or general string field
  const updateField = (field: keyof Asset | string, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const triggerPicker = (type: "purchase" | "warranty") => {
    Keyboard.dismiss();
    setTimeout(() => {
      if (type === "purchase") setShowPurchasePicker(true);
      else setShowWarrantyPicker(true);
    }, 100);
  };

  const pickImage = async (useCamera: boolean) => {
    const options: ImagePicker.ImagePickerOptions = {
      allowsEditing: true,
      quality: 0.8,
    };

    const result = useCamera
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);

    if (!result.canceled && result.assets?.[0]?.uri) {
      setImage(result.assets[0].uri);
    }
  };

  const removeImage = () => setImage(null);

  const isFormValid =
    form.serialNumber.trim() !== "" && form.model.trim() !== "";

  const resetForm = () => {
    setForm({
      serialNumber: "",
      model: "",
      status: "Active",
      assignedTo: "",
      department: "",
      location: "",
      purchaseDate: "",
      warrantyDate: "",
      manufacturer: "",
    });
    setImage(null);
  };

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
    getWarrantyInfo,
    warrantyStatus: getWarrantyInfo(form.warrantyDate),
  };
};
