import { BackendAsset } from "@/types/api";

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