import { UserSummary } from "@/types/api";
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