import { Platform } from "react-native";

const LOCAL_DEV_IP = "10.0.0.149";
const PORT = "5236";

function resolveApiBaseUrl(): string {

  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  if (Platform.OS === "android") {
    return `http://10.0.2.2:${PORT}/api`;
  }

  if (Platform.OS === "web") {
    return `http://127.0.0.1:${PORT}/api`;
  }

  return `http://${LOCAL_DEV_IP}:${PORT}/api`;
}

export const ENV = {
  API_BASE_URL: resolveApiBaseUrl(),
  IS_DEV: __DEV__,
} as const;