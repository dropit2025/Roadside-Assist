import React from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

export default function AdminMissionsScreen() {
  const { data: missions, isLoading, refetch } = useQuery({
    queryKey: ["adminMissions"],
    queryFn: () => customFetch(`/api/missions`, { method: "GET" }),
  });

  const getStatusColor = (status: string) => {
    return colors.status[status as keyof typeof colors.status] || colors.status.pending;
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>Mission #{item.id.slice(0, 8)}</Text>
          <Text style={styles.cardDate}>{new Date(item.createdAt).toLocaleString()}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + "20" }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {formatStatus(item.status)}
          </Text>
        </View>
      </View>
      
      <View style={styles.detailsRow}>
        <View style={styles.detailCol}>
          <Text style={styles.detailLabel}>Client</Text>
          <Text style={styles.detailValue}>{item.client?.fullName || "Unknown"}</Text>
        </View>
        <View style={styles.detailCol}>
          <Text style={styles.detailLabel}>Provider</Text>
          <Text style={styles.detailValue}>{item.provider?.companyName || "Unknown"}</Text>
        </View>
        <View style={styles.detailColRight}>
          <Text style={styles.detailLabel}>Amount</Text>
          <Text style={styles.priceValue}>${item.price}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>All Missions</Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={missions as any[]}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshing={isLoading}
          onRefresh={refetch}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="list" size={48} color={colors.textMuted} />
              <Text style={styles.emptyStateText}>No missions found</Text>
            </View>
          }
        />
      )}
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
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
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
    gap: 16,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 60,
  },
  emptyStateText: {
    color: colors.text,
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    marginTop: 16,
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
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  cardInfo: {
    flex: 1,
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
  detailsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  detailCol: {
    flex: 1,
  },
  detailColRight: {
    alignItems: "flex-end",
  },
  detailLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: colors.text,
  },
  priceValue: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    color: colors.primary,
  }
});
