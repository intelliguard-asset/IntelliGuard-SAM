import type { BackendAsset } from "@/types/api";

export type AssetStatusKind = "active" | "maintenance" | "stolen";

export interface NormalizedAsset {
  id: string | number;
  serialNumber: string;
  model: string;
  manufacturer: string;
  status: string;
  assignedTo: string;
  department: string;
  location: string;
}

export function resolveAssetStatusKind(status?: string | null): AssetStatusKind {
  const normalized = (status || "").trim().toLowerCase();
  if (normalized === "stolen") return "stolen";
  if (normalized === "maintenance") return "maintenance";
  return "active";
}

export function parseLocalDate(dateStr?: string | null): Date | null {
  if (!dateStr || !dateStr.trim() || dateStr.trim().toLowerCase() === "yyyy-mm-dd") {
    return null;
  }

  const parts = dateStr.trim().split("T")[0].split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const parsed = new Date(year, month, day);
    return isNaN(parsed.getTime()) ? null : parsed;
  }

  const fallback = new Date(dateStr);
  return isNaN(fallback.getTime()) ? null : fallback;
}

export function getInitials(name?: string | null): string {
  if (!name?.trim()) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function sanitizeDate(date?: string | null): string | null {
  if (!date) return null;
  const trimmed = date.trim();
  if (!trimmed || trimmed.toLowerCase() === "yyyy-mm-dd") {
    return null;
  }

  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) {
    return null;
  }

  const isoPrefix = trimmed.match(/^(\d{4}-\d{2}-\d{2})(?:$|[T\s])/);
  if (isoPrefix) {
    return isoPrefix[1];
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// GET returns assignedUser.userId. A missing assignedUserId is not an unassign, and PUT 0 clears it.
export function readAssignedUserId(asset: {
  assignedUserId?: number | null;
  assignedUser?: { userId?: number | null };
}): number {
  return Number(asset.assignedUserId) || Number(asset.assignedUser?.userId) || 0;
}

export function normalizeAsset(item: BackendAsset): NormalizedAsset {
  const assignedUserId = readAssignedUserId(item);
  return {
    id: item.id || item.assetId || item.serialNumber,
    serialNumber: item.serialNumber,
    model: item.modelName || item.model || "Unknown Model",
    manufacturer: item.manufacturer || "",
    status: item.currentStatus || item.status || "Active",
    assignedTo:
      item.assignedUser?.fullName ||
      (assignedUserId ? `User #${assignedUserId}` : "Unassigned"),
    department: item.assignedUser?.department || item.department || "N/A",
    location: item.location || "N/A",
  };
}