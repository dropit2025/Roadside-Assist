import { useEffect } from "react";
import { View, ActivityIndicator, StyleSheet, Image, Text } from "react-native";
import { useAuth } from "@/context/AuthContext";
import { router } from "expo-router";
import colors from "@/constants/colors";

export default function IndexScreen() {
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        // Wait a small delay for aesthetic reasons on splash if needed, but immediately router.replace is better
        setTimeout(() => {
          router.replace("/auth/login");
        }, 1000);
      } else {
        if (user.role === "client") {
          router.replace("/client");
        } else if (user.role === "provider") {
          router.replace("/provider");
        } else if (user.role === "admin") {
          router.replace("/admin");
        }
      }
    }
  }, [user, isLoading]);

  return (
    <View style={styles.container}>
      <Image 
        source={require("@/assets/images/splash-icon.png")} 
        style={{ width: 120, height: 120, marginBottom: 24, borderRadius: 24 }} 
        resizeMode="contain"
      />
      <Text style={styles.title}>TOW&GO</Text>
      <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 24 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: "800",
    fontFamily: "Inter_700Bold",
  }
});
