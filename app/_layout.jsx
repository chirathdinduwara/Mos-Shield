import { Stack } from "expo-router";

export default function RootLayout() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ title: "Home" }} />

      <Stack.Screen name="Timer" options={{ title: "Timer" }} />

      <Stack.Screen name="guides" options={{ title: "Guides" }} />

      <Stack.Screen name="scan" options={{ title: "Scan" }} />

      <Stack.Screen name="forecast" options={{ title: "Forecast" }} />
    </Stack>
  );
}
