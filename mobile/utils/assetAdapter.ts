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

export function normalizeAsset(item: BackendAsset): NormalizedAsset {
  return {
    id: item.id || item.assetId || item.serialNumber,
    serialNumber: item.serialNumber,
    model: item.modelName || item.model || "Unknown Model",
    manufacturer: item.manufacturer || "",
    status: item.currentStatus || item.status || "Active",
    assignedTo:
      item.assignedUser?.fullName ||
      (item.assignedUserId ? `User #${item.assignedUserId}` : "Unassigned"),
    department: item.assignedUser?.department || item.department || "N/A",
    location: item.location || "N/A",
  };
}