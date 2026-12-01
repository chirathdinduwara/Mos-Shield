import { Stack } from "expo-router";

const COLORS = {
  green: "#0c2517",
  background: "#f2f7f3",
};

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.green },
        headerTintColor: "#fff", // back arrow and title colour
        headerTitleStyle: { fontWeight: "700" },
        headerShadowVisible: false, // removes the thin line under the header
        headerBackButtonDisplayMode: "minimal", // arrow only, no "Home" label next to it
        statusBarStyle: "light", // white clock and battery icons on the green bar
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />

      <Stack.Screen name="Timer" options={{ title: "Timer" }} />

      <Stack.Screen name="guides" options={{ title: "Guides" }} />
      <Stack.Screen name="scan" options={{ title: "Scan" }} />
      <Stack.Screen name="forecast" options={{ title: "Forecast" }} />
      <Stack.Screen name="usage" options={{ title: "Usage" }} />
    </Stack>
  );
}
