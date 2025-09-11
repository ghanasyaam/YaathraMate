import { Stack } from "expo-router";

export default function Layout() {
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="login" options={{ title: "Login" }} />
      <Stack.Screen name="main" options={{ title: "YathraMate" }} />
      <Stack.Screen name="admin" options={{ title: "Admin Page" }} />
    </Stack>
  );
}