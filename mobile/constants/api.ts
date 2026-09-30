import { Platform } from "react-native";

const LOCAL_IP = "192.168.50.166";

export const API_BASE_URL = Platform.select({
  android: "http://10.0.2.2:5236/api",
  default: `http://${LOCAL_IP}:5236/api`,
});

let authToken: string | null = null;

export function setAuthToken(token: string) {
  authToken = token;
}

export function getAuthToken() {
  return authToken;
}

async function ensureAuthenticated(): Promise<string> {
  if (authToken) {
    return authToken;
  }
  return await login();
}

export async function login(username = "admin_01", password = "Admin123!") {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || `Login failed: ${response.statusText}`);
  }

  const data = await response.json();
  const token = typeof data === "string" ? data : data.token || data.accessToken;
  setAuthToken(token);
  return token;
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
  assignedUser?: { fullName?: string; department?: string };
  assignedTo?: string;
  department?: string;
  currentStatus?: "Active" | "Stolen" | "Maintenance";
  status?: string;
  purchaseDate?: string;
  warrantyExpiry?: string;
}

export interface AssetPayload {
  serialNumber: string;
  modelName: string;
  manufacturer: string;
  location: string;
  assignedUserId: number; // 0 unassigns user
  purchaseDate?: string | null;  // "YYYY-MM-DD" or null
  warrantyExpiry?: string | null; // "YYYY-MM-DD" or null
  currentStatus?: "Active" | "Stolen" | "Maintenance";
}

export interface UserSummary {
  userId: number;
  fullName: string;
  department?: string;
  location?: string;
}

function cleanAssetPayload(payload: AssetPayload): AssetPayload {
  return {
    ...payload,
    purchaseDate: payload.purchaseDate?.trim() ? payload.purchaseDate : null,
    warrantyExpiry: payload.warrantyExpiry?.trim() ? payload.warrantyExpiry : null,
  };
}

export async function fetchAssets(): Promise<BackendAsset[]> {
  const token = await ensureAuthenticated();

  const response = await fetch(`${API_BASE_URL}/assets?_ts=${Date.now()}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch assets: ${response.statusText}`);
  }

  return response.json();
}

export async function fetchAssetBySerial(serial: string): Promise<BackendAsset> {
  const token = await ensureAuthenticated();

  const response = await fetch(
    `${API_BASE_URL}/assets/by-serial/${encodeURIComponent(serial)}?_ts=${Date.now()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Asset not found (${response.status})`);
  }

  return response.json();
}

export async function fetchAssetById(id: number | string): Promise<BackendAsset> {
  const token = await ensureAuthenticated();

  const response = await fetch(`${API_BASE_URL}/assets/${id}?_ts=${Date.now()}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to load asset #${id} (${response.status})`);
  }

  return response.json();
}

export async function createAsset(payload: AssetPayload): Promise<BackendAsset> {
  const token = await ensureAuthenticated();
  const sanitizedPayload = cleanAssetPayload(payload);

  const response = await fetch(`${API_BASE_URL}/assets`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(sanitizedPayload),
  });

  if (response.status === 409) {
    throw new Error("An asset with this serial number already exists.");
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || `Failed to create asset (${response.status})`);
  }

  return response.json();
}

export async function updateAsset(id: number | string, payload: AssetPayload) {
  const token = await ensureAuthenticated();

  if (payload.currentStatus === "Stolen") {
    return await markAssetStolen(id);
  }

  const sanitizedPayload = cleanAssetPayload(payload);

  const response = await fetch(`${API_BASE_URL}/assets/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(sanitizedPayload),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || `Failed to update asset (${response.status})`);
  }

  return response.json().catch(() => true);
}

export async function markAssetStolen(id: number | string): Promise<boolean> {
  const token = await ensureAuthenticated();

  const response = await fetch(`${API_BASE_URL}/assets/${id}/mark-stolen`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || `Failed to report stolen (${response.status})`);
  }

  return true;
}

export async function deleteAsset(id: number | string): Promise<boolean> {
  const token = await ensureAuthenticated();

  const response = await fetch(`${API_BASE_URL}/assets/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (response.status === 403) {
    throw new Error("Only administrators have permission to delete assets.");
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(errorData?.message || `Failed to delete asset (${response.status})`);
  }

  return true;
}

let cachedUsers: UserSummary[] | null = null;
let lastUserFetchTime = 0;
const USER_CACHE_TTL = 60 * 1000; // 60 seconds

export async function fetchUsers(forceRefresh = false): Promise<UserSummary[]> {
  const now = Date.now();
  if (!forceRefresh && cachedUsers && now - lastUserFetchTime < USER_CACHE_TTL) {
    return cachedUsers;
  }

  const token = await ensureAuthenticated();

  const response = await fetch(`${API_BASE_URL}/users?_ts=${now}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "Cache-Control": "no-cache",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to load users (${response.status})`);
  }

  const users = await response.json();
  cachedUsers = users;
  lastUserFetchTime = now;
  return users;
}


export async function searchUsersByName(query: string): Promise<UserSummary[]> {
  if (!query || query.trim().length === 0) {
    return [];
  }

  const allUsers = await fetchUsers();
  const lowerQuery = query.toLowerCase().trim();

  return allUsers.filter((user) =>
    user.fullName?.toLowerCase().includes(lowerQuery)
  );
}