import { Stack } from "expo-router";

export default function LegalLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: "#08080C" },
        headerTintColor: "#F0EDE8",
        headerTitleStyle: { fontFamily: "Inter_600SemiBold", fontSize: 17 },
        headerBackTitle: "",
        contentStyle: { backgroundColor: "#08080C" },
      }}
    />
  );
}
