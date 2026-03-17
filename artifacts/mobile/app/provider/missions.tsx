import React from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

export default function ProviderMissionsScreen() {
  const { data: missions, isLoading, refetch } = useQuery({
    queryKey: ["providerMissions"],
    queryFn: () => customFetch(`/api/missions`, { method: "GET" }),
  });

  const getStatusColor = (status: string) => {
    return colors.status[status as keyof typeof colors.status] || colors.status.pending;
  };

  const activeMissions = missions?.filter((m: any) => 
    ["awaiting_provider_acceptance", "accepted", "en_route", "on_site"].includes(m.status)
  ) || [];

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.card}
      onPress={() => router.push(`/provider/mission/${item.id}`)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{item.client?.fullName || "Client"}</Text>
          <Text style={styles.cardDate}>{item.request?.address || "Location hidden"}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + "20" }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {formatStatus(item.status)}
          </Text>
        </View>
      </View>
      <View style={styles.cardFooter}>
        <Text style={styles.priceText}>${item.price}</Text>
        <View style={styles.actionRow}>
          <Text style={styles.actionText}>Update Status</Text>
          <Feather name="chevron-right" size={20} color={colors.primary} />
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Active Missions</Text>
      </View>

      <FlatList
        data={activeMissions}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshing={isLoading}
        onRefresh={refetch}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="check-circle" size={48} color={colors.textMuted} />
            <Text style={styles.emptyStateText}>No active missions</Text>
            <Text style={styles.emptyStateSubtext}>You are all caught up.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function formatStatus(status: string): string {
  return status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: colors.text,
  },
  listContent: {
    padding: 24,
    paddingTop: 0,
    gap: 12,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 60,
  },
  emptyStateText: {
    color: colors.text,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    marginTop: 16,
  },
  emptyStateSubtext: {
    color: colors.textMuted,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 8,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  cardInfo: {
    flex: 1,
    paddingRight: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
    marginBottom: 4,
  },
  cardDate: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  priceText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actionText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: colors.primary,
  }
});
