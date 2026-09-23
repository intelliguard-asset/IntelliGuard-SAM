import { Redirect } from "expo-router";

export default function Index() {
  // Replace with real auth check (e.g. from context/token storage)
  const isAuthenticated = false;

  if (!isAuthenticated) {
    return <Redirect href={"/(auth)/login" as any} />;
  }

  return <Redirect href={"/(tabs)" as any} />;
}
