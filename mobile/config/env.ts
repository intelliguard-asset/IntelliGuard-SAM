const DEFAULT_API_URL = "https://demo.intelli-guard.me/api";

function resolveApiBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  return DEFAULT_API_URL;
}

export const ENV = {
  API_BASE_URL: resolveApiBaseUrl(),
  IS_DEV: __DEV__,
} as const;