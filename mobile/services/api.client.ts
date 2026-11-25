import { ENV } from "@/config/env";
import type { UserSummary } from "@/types/api";

/**
 * In-memory bearer token & current user storage for authenticated API communication.
 */
let authToken: string | null = null;
let currentUser: UserSummary | null = null;
let unauthorizedHandler: (() => void) | null = null;

export const setAuthToken = (token: string | null): void => {
  authToken = token;
  if (!token) {
    currentUser = null;
  }
};

export const getAuthToken = (): string | null => authToken;

export const setCurrentUser = (user: UserSummary | null): void => {
  currentUser = user;
};

export const getCurrentUser = (): UserSummary | null => currentUser;

export const registerUnauthorizedHandler = (handler: (() => void) | null): void => {
  unauthorizedHandler = handler;
};

export const notifyUnauthorized = (): void => {
  setAuthToken(null);
  unauthorizedHandler?.();
};

/**
 * Standardized HTTP error class encapsulating server status codes and payload messages.
 */
export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
  cacheBust?: boolean;
}

/**
 * Appends a cache-busting timestamp parameter to prevent stale mobile network responses.
 */
function buildCacheBustedUrl(endpoint: string): string {
  const delimiter = endpoint.includes("?") ? "&" : "?";
  return `${ENV.API_BASE_URL}${endpoint}${delimiter}_ts=${Date.now()}`;
}

/**
 * Checks whether the body is a FormData payload in React Native/Hermes.
 */
function checkIsFormData(body: BodyInit | null | undefined): boolean {
  if (!body) return false;
  return (
    (typeof FormData !== "undefined" && body instanceof FormData) ||
    Boolean((body as any)._parts) ||
    typeof (body as any).getParts === "function"
  );
}

/**
 * Assembles HTTP headers, resolving JSON vs FormData content types and auth headers.
 */
function buildRequestHeaders(
  customHeaders: HeadersInit | undefined,
  body: BodyInit | null | undefined,
  requiresAuth: boolean
): Record<string, string> {
  const isFormData = checkIsFormData(body);

  const headers: Record<string, string> = {
    // DO NOT set Content-Type if FormData; React Native sets multipart boundary automatically
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...((customHeaders as Record<string, string>) || {}),
  };

  if (requiresAuth) {
    if (!authToken) {
      throw new ApiError("No active session. Please log in.", 401);
    }
    headers["Authorization"] = `Bearer ${authToken}`;
  }

  return headers;
}

/**
 * Safely parses the error message from an unsuccessful HTTP response.
 */
async function extractErrorMessage(response: Response): Promise<string> {
  const errorBody = await response.json().catch(() => null);
  return (
    errorBody?.message ||
    `Request failed with status ${response.status}: ${response.statusText}`
  );
}

/**
 * Parses response body into the expected generic type T based on Content-Type and HTTP status.
 */
async function parseResponseBody<T>(response: Response): Promise<T> {
  // HTTP 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    return response.json();
  }

  const textData = await response.text();
  return (textData ? textData : {}) as T;
}

/**
 * Centralized fetch client handling authentication, base URL resolution,
 * network failure abstraction, and response JSON parsing.
 */
export async function apiFetch<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { requiresAuth = true, cacheBust = true, headers, body, ...rest } = options;

  const requestHeaders = buildRequestHeaders(headers, body, requiresAuth);
  const targetUrl = cacheBust
    ? buildCacheBustedUrl(endpoint)
    : `${ENV.API_BASE_URL}${endpoint}`;

  let response: Response;
  try {
    response = await fetch(targetUrl, {
      ...rest,
      body,
      headers: requestHeaders,
    });
  } catch (err: unknown) {
    // Logs the actual native error reason to Metro / VS Code console
    console.error("DEBUG [apiFetch network failure]:", err);
    throw new ApiError(
      `Cannot connect to server at ${ENV.API_BASE_URL}. Check network connection.`,
      0
    );
  }

  if (!response.ok) {
    if (response.status === 401 && requiresAuth) {
      notifyUnauthorized();
    }
    const message = await extractErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  return parseResponseBody<T>(response);
}