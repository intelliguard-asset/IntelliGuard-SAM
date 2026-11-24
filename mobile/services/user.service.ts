import type { UserPayload, UserSummary } from "@/types/api";
import { apiFetch } from "./api.client";

/** In-memory cache store for employee directory summaries. */
let cachedUsers: UserSummary[] | null = null;
let lastUserFetchTimestamp = 0;

/** Time-to-live threshold (1 minute) for cached user profiles. */
const USER_CACHE_TTL_MS = 60 * 1000;

/**
 * Checks if the cached user list exists and is still within its TTL window.
 */
function isCacheValid(): boolean {
  if (!cachedUsers) return false;
  return Date.now() - lastUserFetchTimestamp < USER_CACHE_TTL_MS;
}

/**
 * Trims whitespace and normalizes blank optional fields (`undefined` on create, `null` on update
 * so cleared values overwrite existing backend fields).
 */
function cleanUserPayload(payload: UserPayload, emptyAsNull = false): UserPayload {
  const emptyValue = emptyAsNull ? null : undefined;
  return {
    fullName: payload.fullName.trim(),
    email: payload.email?.trim() || emptyValue,
    role: payload.role?.trim() || emptyValue,
    department: payload.department?.trim() || emptyValue,
    location: payload.location?.trim() || emptyValue,
  };
}

/**
 * Retrieves the organization's user directory.
 * Uses cached results if available and within TTL, unless `forceRefresh` is specified.
 */
export async function fetchUsers(forceRefresh = false): Promise<UserSummary[]> {
  if (!forceRefresh && isCacheValid()) {
    return cachedUsers as UserSummary[];
  }

  const users = await apiFetch<UserSummary[]>("/users");
  cachedUsers = users;
  lastUserFetchTimestamp = Date.now();
  return users;
}

/**
 * Retrieves a single employee record by their numeric ID.
 */
export async function fetchUserById(id: number | string): Promise<UserSummary> {
  return apiFetch<UserSummary>(`/users/${id}`);
}

/**
 * Creates a new employee record and invalidates the directory cache.
 */
export async function createUser(payload: UserPayload): Promise<UserSummary> {
  const created = await apiFetch<UserSummary>("/users", {
    method: "POST",
    body: JSON.stringify(cleanUserPayload(payload)),
  });
  clearUserCache();
  return created;
}

/**
 * Updates an existing employee record and invalidates the directory cache.
 */
export async function updateUser(
  id: number | string,
  payload: UserPayload
): Promise<UserSummary> {
  const updated = await apiFetch<UserSummary>(`/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(cleanUserPayload(payload, true)),
  });
  clearUserCache();
  return updated;
}

/**
 * Deletes an employee record and invalidates the directory cache.
 */
export async function deleteUser(id: number | string): Promise<boolean> {
  await apiFetch(`/users/${id}`, { method: "DELETE" });
  clearUserCache();
  return true;
}

/**
 * Filters the user directory by case-insensitive name substrings.
 * Returns an empty array if the search string is blank.
 */
export async function searchUsersByName(query: string): Promise<UserSummary[]> {
  const normalizedQuery = query?.trim().toLowerCase();
  if (!normalizedQuery) return [];

  const allUsers = await fetchUsers();

  return allUsers.filter((user) =>
    user.fullName?.toLowerCase().includes(normalizedQuery)
  );
}

/**
 * Manually invalidates the cached directory data (e.g., after logout or role update).
 */
export function clearUserCache(): void {
  cachedUsers = null;
  lastUserFetchTimestamp = 0;
}