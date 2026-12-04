export type AssetStatus = "Active" | "Stolen" | "Maintenance";

export interface AgentInfo {
  agentId: number;
  lastCheckIn: string;
  isOnline: boolean;
  status: string;
  hostname?: string | null;
  osVersion?: string | null;
  agentVersion?: string | null;
  isRevoked: boolean;
}

export interface EnrollmentTokenResponse {
  id: number;
  token: string;
  expiresAt: string;
  maxUses: number;
  allowReenroll: boolean;
}

export interface BackendAsset {
  id?: number;
  assetId?: number;
  serialNumber: string;
  modelName?: string;
  model?: string;
  manufacturer?: string;
  location?: string;
  assignedUserId?: number;
  assignedUser?: { userId?: number; fullName?: string; department?: string };
  assignedTo?: string;
  department?: string;
  currentStatus?: AssetStatus;
  status?: string;
  purchaseDate?: string;
  warrantyExpiry?: string;
  agent?: AgentInfo | null;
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
  username?: string;
  fullName: string;
  email?: string;
  role?: string;
  department?: string;
  location?: string;
}

export interface UserPayload {
  fullName: string;
  email?: string | null;
  role?: string | null;
  department?: string | null;
  location?: string | null;
}

// Invoice & OCR Types
export interface OcrResponse {
  rawText: string;
  vendorName: string | null;
  invoiceDate: string | null;
  totalAmount: string | null;
}

export interface ApiMessage {
  message: string;
}

export interface CreateInvoiceRequest {
  enterpriseName?: string | null;
  totalAmount?: number | null;
  imageUrl?: string | null;
}