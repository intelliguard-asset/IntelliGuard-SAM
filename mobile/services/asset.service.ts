import type {
  AssetPayload,
  BackendAsset,
  EnrollmentTokenResponse,
} from "@/types/api";
import { apiFetch } from "./api.client";

/**
 * Normalizes date properties in the payload, converting empty or whitespace strings to null
 * so backend date parsers do not fail on invalid formats.
 */
function cleanAssetPayload(payload: AssetPayload): AssetPayload {
  return {
    ...payload,
    purchaseDate: payload.purchaseDate?.trim() || null,
    warrantyExpiry: payload.warrantyExpiry?.trim() || null,
  };
}

/**
 * Retrieves all asset inventory records from the server.
 */
export async function fetchAssets(): Promise<BackendAsset[]> {
  return apiFetch<BackendAsset[]>("/assets");
}

/**
 * Looks up an asset by its unique hardware serial number.
 */
export async function fetchAssetBySerial(serial: string): Promise<BackendAsset> {
  return apiFetch<BackendAsset>(
    `/assets/by-serial/${encodeURIComponent(serial.trim())}`
  );
}

/**
 * Creates a new asset record in the database.
 */
export async function createAsset(payload: AssetPayload): Promise<BackendAsset> {
  return apiFetch<BackendAsset>("/assets", {
    method: "POST",
    body: JSON.stringify(cleanAssetPayload(payload)),
  });
}

/**
 * Dedicated endpoint to flag an asset as stolen in security logs.
 */
export async function markAssetStolen(id: number | string): Promise<boolean> {
  await apiFetch(`/assets/${id}/mark-stolen`, { method: "PUT" });
  return true;
}

/**
 * Updates an existing asset's properties.
 * If the target status is 'Stolen', delegates to the dedicated stolen endpoint.
 */
export async function updateAsset(
  id: number | string,
  payload: AssetPayload
): Promise<BackendAsset | boolean> {
  if (payload.currentStatus?.toLowerCase() === "stolen") {
    return markAssetStolen(id);
  }

  return apiFetch<BackendAsset>(`/assets/${id}`, {
    method: "PUT",
    body: JSON.stringify(cleanAssetPayload(payload)),
  });
}

/**
 * Permanently removes an asset record from the system.
 */
export async function deleteAsset(id: number | string): Promise<boolean> {
  await apiFetch(`/assets/${id}`, { method: "DELETE" });
  return true;
}

/**
 * Generates a short-lived enrollment token for onboarding a Windows Agent (Admin only).
 */
export async function createEnrollmentToken(
  ttlMinutes = 60,
  maxUses = 1,
  allowReenroll = false
): Promise<EnrollmentTokenResponse> {
  return apiFetch<EnrollmentTokenResponse>("/agents/enrollment-tokens", {
    method: "POST",
    body: JSON.stringify({ ttlMinutes, maxUses, allowReenroll }),
  });
}

/**
 * Revokes an enrolled Windows Agent's API key (Admin only).
 */
export async function revokeAgent(agentId: number): Promise<void> {
  await apiFetch(`/agents/${agentId}/revoke`, { method: "POST" });
}