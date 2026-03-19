import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import colors from "@/constants/colors";
import { useListMissions, RequestStatus } from "@workspace/api-client-react";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function ClientDashboard() {
  const { user } = useAuth();
  const { t, lang } = useLanguage();

  const { data: missions, isLoading, refetch } = useListMissions(
    {},
    { query: { refetchInterval: 10000 } }
  );

  const activeMissions = (missions ?? []).filter(
    (m: any) => m.status !== "cancelled" && m.status !== "completed"
  );

  const getStatusColor = (status: string) =>
    colors.status[status as keyof typeof colors.status] || colors.status.pending;

  const getStatusLabel = (status: string) =>
    t.mission.status[status as keyof typeof t.mission.status] || status;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={isLoading && !activeMissions.length} onRefresh={refetch} tintColor={colors.primary} />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>
              {lang === "fr" ? "Bonjour" : "Hello"},{" "}
              {user?.fullName?.split(" ")[0] || (lang === "fr" ? "Conducteur" : "Driver")} 👋
            </Text>
            <Text style={styles.subtitle}>{t.client.homeSubtitle}</Text>
          </View>
          <LanguageSwitcher />
        </View>

        <TouchableOpacity style={styles.requestButton} onPress={() => router.push("/client/request")}>
          <View style={styles.requestButtonIcon}>
            <Feather name="alert-triangle" size={32} color="#FFF" />
          </View>
          <Text style={styles.requestButtonText}>{t.client.callAssistance}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.adminDevButton} onPress={() => {
          const { Linking } = require("react-native");
          Linking.openURL("https://5d5dc4b6-c931-4a04-b94b-c6a9c6694cd5-00-lnqx8gci0s9k.picard.replit.dev/admin/");
        }}>
          <Feather name="shield" size={14} color="#A78BFA" />
          <Text style={styles.adminDevButtonText}>⚙ Admin Panel (dev)</Text>
        </TouchableOpacity>

        <View style={styles.quickActions}>
          <TouchableOpacity style={styles.quickAction} onPress={() => router.push("/client/vehicles")}>
            <Feather name="truck" size={22} color={colors.primary} />
            <Text style={styles.quickActionText}>{t.client.vehicles}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickAction} onPress={() => router.push("/client/emergency")}>
            <Feather name="phone" size={22} color={colors.secondary} />
            <Text style={styles.quickActionText}>{t.client.emergency}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickAction} onPress={() => router.push("/client/missions")}>
            <Feather name="list" size={22} color={colors.primary} />
            <Text style={styles.quickActionText}>{t.client.missions}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t.client.myMissionsTitle}</Text>

          {activeMissions.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="check-circle" size={48} color={colors.textMuted} />
              <Text style={styles.emptyStateText}>{t.client.noMissions}</Text>
              <Text style={styles.emptyStateSubtext}>{t.client.noMissionsSubtitle}</Text>
            </View>
          ) : (
            activeMissions.map((m: any) => (
              <TouchableOpacity
                key={m.id}
                style={styles.card}
                onPress={() => router.push(`/client/mission/${m.id}`)}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardIconContainer}>
                    <Feather name={getBreakdownIcon(m.request?.breakdownType)} size={24} color={colors.primary} />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle}>
                      {t.client.breakdown[m.request?.breakdownType as keyof typeof t.client.breakdown] || m.request?.breakdownType}
                    </Text>
                    <Text style={styles.cardDate}>{new Date(m.createdAt).toLocaleDateString()}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(m.status) + "20" }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(m.status) }]}>
                      {getStatusLabel(m.status)}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardFooter}>
                  <Text style={styles.priceText}>{m.priceTTC?.toFixed(2)} € TTC</Text>
                  <Feather name="chevron-right" size={20} color={colors.textMuted} />
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function getBreakdownIcon(type: string): any {
  const icons: Record<string, string> = {
    towing: "truck", flat_tire: "alert-circle", battery: "zap",
    fuel: "droplet", lockout: "lock", other: "tool",
  };
  return icons[type] || "tool";
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: { padding: 24, paddingBottom: 40 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 },
  greeting: { fontSize: 26, fontFamily: "Inter_700Bold", color: colors.text },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, marginTop: 4 },
  requestButton: {
    backgroundColor: colors.primary, borderRadius: 20, padding: 28,
    alignItems: "center", justifyContent: "center", marginBottom: 20,
    shadowColor: colors.primary, shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35, shadowRadius: 16, elevation: 10,
  },
  requestButtonIcon: { marginBottom: 12 },
  requestButtonText: { color: "#FFF", fontSize: 20, fontFamily: "Inter_700Bold" },
  quickActions: { flexDirection: "row", gap: 12, marginBottom: 28 },
  quickAction: {
    flex: 1, backgroundColor: colors.surface, borderRadius: 14, padding: 14,
    alignItems: "center", gap: 8, borderWidth: 1, borderColor: colors.border,
  },
  quickActionText: { fontSize: 11, fontFamily: "Inter_500Medium", color: colors.text, textAlign: "center" },
  section: { flex: 1 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 16 },
  emptyState: {
    alignItems: "center", justifyContent: "center", padding: 40,
    backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1,
    borderColor: colors.border, borderStyle: "dashed",
  },
  emptyStateText: { color: colors.text, fontSize: 16, fontFamily: "Inter_600SemiBold", marginTop: 16 },
  emptyStateSubtext: { color: colors.textMuted, fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 8, textAlign: "center" },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: "row", alignItems: "flex-start", marginBottom: 16 },
  cardIconContainer: { width: 48, height: 48, borderRadius: 12, backgroundColor: "rgba(255, 107, 53, 0.1)", alignItems: "center", justifyContent: "center", marginRight: 12 },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  cardDate: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  priceText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.secondary },
  adminDevButton: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    backgroundColor: "rgba(167,139,250,0.08)", borderWidth: 1, borderColor: "rgba(167,139,250,0.2)",
    borderRadius: 10, paddingVertical: 8, paddingHorizontal: 16, marginBottom: 16, alignSelf: "flex-start",
  },
  adminDevButtonText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#A78BFA" },
});
