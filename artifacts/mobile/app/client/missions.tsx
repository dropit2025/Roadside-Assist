import React from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import colors from "@/constants/colors";
import { useListMissions } from "@workspace/api-client-react";
import { useLanguage } from "@/context/LanguageContext";

export default function MissionsScreen() {
  const { t, lang } = useLanguage();
  const { data: missions, isLoading, refetch } = useListMissions();

  const getStatusColor = (status: string) =>
    colors.status[status as keyof typeof colors.status] || colors.status.pending;

  const getStatusLabel = (status: string) =>
    t.mission.status[status as keyof typeof t.mission.status] || status;

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/client/mission/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardIconContainer}>
          <Feather name={getBreakdownIcon(item.request?.breakdownType)} size={22} color={colors.primary} />
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>
            {item.provider?.companyName || (lang === "fr" ? "Prestataire" : "Provider")}
          </Text>
          <Text style={styles.cardDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + "20" }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {getStatusLabel(item.status)}
          </Text>
        </View>
      </View>
      <View style={styles.cardFooter}>
        <Text style={styles.priceText}>{item.priceTTC?.toFixed(2)} € TTC</Text>
        <Feather name="chevron-right" size={20} color={colors.textMuted} />
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.client.missions}</Text>
      </View>

      <FlatList
        data={missions as any[]}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={(missions?.length ?? 0) === 0 ? styles.emptyContainer : styles.listContent}
        refreshing={isLoading}
        onRefresh={refetch}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="list" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>{t.client.noMissions}</Text>
            <Text style={styles.emptySubtext}>{t.client.noMissionsSubtitle}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function getBreakdownIcon(type: string): any {
  const icons: Record<string, string> = { towing: "truck", flat_tire: "alert-circle", battery: "zap", fuel: "droplet", lockout: "lock", other: "tool" };
  return icons[type] || "tool";
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 24, paddingBottom: 16 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.text },
  listContent: { padding: 24, paddingTop: 0, gap: 12 },
  emptyContainer: { flex: 1 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 60 },
  emptyText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginTop: 16 },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, marginTop: 8, textAlign: "center" },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  cardIconContainer: { width: 44, height: 44, borderRadius: 12, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center", marginRight: 12 },
  cardInfo: { flex: 1 },
  cardTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 2 },
  cardDate: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.border },
  priceText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.secondary },
});
