import { Platform } from "react-native";
import { File } from "expo-file-system";
import { ENV } from "@/config/env";
import { getAuthToken, notifyUnauthorized, ApiError } from "./api.client";
import type { OcrResponse } from "../types/api";

export async function scanInvoiceImage(imageUri: string): Promise<OcrResponse> {
  const token = getAuthToken();
  if (!token) {
    throw new ApiError("No active session. Please log in.", 401);
  }

  const formData = new FormData();
  if (Platform.OS === "web") {
    // expo-file-system File throws on web. The picker uri is a blob: URL.
    const blob = await (await fetch(imageUri)).blob();
    const image = blob.type.startsWith("image/") ? blob : new Blob([blob], { type: "image/jpeg" });
    formData.append("image", image as any);
  } else {
    formData.append("image", new File(imageUri) as any);
  }

  const response = await fetch(`${ENV.API_BASE_URL}/invoices/ocr`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
    },
    body: formData,
  });

  if (!response.ok) {
    if (response.status === 401) {
      notifyUnauthorized();
    }
    const errorBody = await response.json().catch(() => null);
    throw new ApiError(
      errorBody?.message || `Upload failed with status ${response.status}`,
      response.status
    );
  }

  return response.json();
}