import { Platform } from "react-native";
import { File } from "expo-file-system";
import { apiFetch } from "./api.client";
import type { OcrResponse } from "../types/api";

export async function scanInvoiceImage(imageUri: string): Promise<OcrResponse> {
  const formData = new FormData();
  if (Platform.OS === "web") {
    // expo-file-system File throws on web. The picker uri is a blob: URL.
    const blob = await (await fetch(imageUri)).blob();
    const image = blob.type.startsWith("image/") ? blob : new Blob([blob], { type: "image/jpeg" });
    formData.append("image", image as any);
  } else {
    formData.append("image", new File(imageUri) as any);
  }

  return apiFetch<OcrResponse>("/invoices/ocr", {
    method: "POST",
    headers: { Accept: "application/json" },
    body: formData,
    cacheBust: false,
  });
}