import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { useRouter } from "expo-router";

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();

  const menuItems = [
    { icon: "settings", label: t.profile.settings, onPress: undefined },
    { icon: "shield", label: t.profile.privacy, onPress: () => router.push("/legal/privacy" as any) },
    { icon: "bell", label: t.profile.notifications, onPress: undefined },
    { icon: "help-circle", label: t.profile.helpSupport, onPress: undefined },
    { icon: "file-text", label: "Documents légaux", onPress: () => router.push("/legal" as any) },
  ];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.profile.title}</Text>
        <LanguageSwitcher />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.fullName?.charAt(0).toUpperCase() || "U"}
            </Text>
          </View>
          <Text style={styles.name}>{user?.fullName}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{user?.role}</Text>
          </View>
        </View>

        <View style={styles.langSection}>
          <Text style={styles.sectionLabel}>{t.profile.language}</Text>
          <LanguageSwitcher />
        </View>

        <View style={styles.menu}>
          {menuItems.map((item, i) => (
            <TouchableOpacity key={i} style={[styles.menuItem, i === menuItems.length - 1 && styles.menuItemLast]} onPress={item.onPress}>
              <Feather name={item.icon as any} size={20} color={colors.text} style={styles.menuIcon} />
              <Text style={styles.menuText}>{item.label}</Text>
              <Feather name="chevron-right" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.logoutButton} onPress={logout}>
          <Feather name="log-out" size={20} color={colors.status.rejected} style={styles.menuIcon} />
          <Text style={styles.logoutText}>{t.profile.logout}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 24, paddingBottom: 16 },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.text },
  content: { padding: 24, gap: 20 },
  profileCard: {
    alignItems: "center", backgroundColor: colors.surface, borderRadius: 16, padding: 32,
    borderWidth: 1, borderColor: colors.border,
  },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginBottom: 16 },
  avatarText: { fontSize: 32, fontFamily: "Inter_700Bold", color: "#FFF" },
  name: { fontSize: 20, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  email: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, marginBottom: 12 },
  roleBadge: { backgroundColor: "rgba(255,255,255,0.1)", paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  roleText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.text, textTransform: "capitalize" },
  langSection: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.border },
  sectionLabel: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.text },
  menu: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  menuItem: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  menuItemLast: { borderBottomWidth: 0 },
  menuIcon: { marginRight: 16 },
  menuText: { flex: 1, fontSize: 16, fontFamily: "Inter_500Medium", color: colors.text },
  logoutButton: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  logoutText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.status.rejected },
});
