export type AssetStatus = "Active" | "Stolen" | "Maintenance";

export interface BackendAsset {
  id?: number;
  assetId?: number;
  serialNumber: string;
  modelName?: string;
  model?: string;
  manufacturer?: string;
  location?: string;
  assignedUserId?: number;
  assignedUser?: { fullName?: string; department?: string };
  assignedTo?: string;
  department?: string;
  currentStatus?: AssetStatus;
  status?: string;
  purchaseDate?: string;
  warrantyExpiry?: string;
}

export interface AssetPayload {
  serialNumber: string;
  modelName: string;
  manufacturer: string;
  location: string;
  assignedUserId: number; 
  purchaseDate?: string | null;
  warrantyExpiry?: string | null;
  currentStatus?: AssetStatus;
}

export interface UserSummary {
  userId: number;
  fullName: string;
  department?: string;
  location?: string;
}