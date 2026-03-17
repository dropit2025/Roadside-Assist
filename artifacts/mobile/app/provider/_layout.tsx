import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLanguage } from "@/context/LanguageContext";

export default function ProviderLayout() {
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const { t } = useLanguage();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: isWeb ? 84 : 60 + insets.bottom,
          paddingBottom: isWeb ? 34 : insets.bottom,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t.provider.dashboard,
          tabBarIcon: ({ color }) => <Feather name="home" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="missions"
        options={{
          title: t.provider.missions,
          tabBarIcon: ({ color }) => <Feather name="map-pin" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: t.provider.earnings,
          tabBarIcon: ({ color }) => <Feather name="dollar-sign" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: t.provider.alerts,
          tabBarIcon: ({ color }) => <Feather name="bell" size={24} color={color} />,
        }}
      />

      <Tabs.Screen name="setup" options={{ href: null, tabBarStyle: { display: "none" } }} />
      <Tabs.Screen name="mission/[id]" options={{ href: null }} />
      <Tabs.Screen name="mission-report" options={{ href: null }} />
    </Tabs>
  );
}
