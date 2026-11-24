import type { UserSummary } from "@/types/api";
import { apiFetch, setAuthToken, setCurrentUser } from "./api.client";
import { clearUserCache } from "./user.service";

interface LoginResponse {
  token?: string;
  accessToken?: string;
  user?: UserSummary;
}

/**
 * Normalizes different backend authentication payload formats
 * (plain token string vs. wrapped object containing `token` or `accessToken`).
 */
function extractTokenFromResponse(data: LoginResponse | string): string | null {
  if (typeof data === "string") {
    return data.trim() || null;
  }
  return data?.token || data?.accessToken || null;
}

/**
 * Authenticates user credentials with the backend, stores the returned session token,
 * and returns the raw token string on success.
 */
export async function login(username: string, password: string): Promise<string> {
  const trimmedUsername = username.trim();

  if (!trimmedUsername || !password) {
    throw new Error("Username and password are required.");
  }

  const data = await apiFetch<LoginResponse | string>("/auth/login", {
    method: "POST",
    requiresAuth: false,
    body: JSON.stringify({ username: trimmedUsername, password }),
  });

  const token = extractTokenFromResponse(data);
  if (!token) {
    throw new Error("Invalid response format: auth token missing.");
  }

  setAuthToken(token);
  setCurrentUser(typeof data === "object" && data?.user ? data.user : null);
  return token;
}

/**
 * Destroys the active session by clearing in-memory authentication tokens and cached user data.
 */
export async function logout(): Promise<void> {
  setAuthToken(null);
  clearUserCache();
}