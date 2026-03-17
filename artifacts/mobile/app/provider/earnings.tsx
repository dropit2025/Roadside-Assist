import React from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

export default function EarningsScreen() {
  const { data: earnings, isLoading } = useQuery({
    queryKey: ["providerEarnings"],
    queryFn: () => customFetch(`/api/providers/earnings`, { method: "GET" }),
  });

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  // Dummy history if not provided from API
  const history = earnings?.history || [
    { id: "1", date: new Date().toISOString(), amount: 150, clientName: "Alice Smith", breakdownType: "towing" },
    { id: "2", date: new Date(Date.now() - 86400000).toISOString(), amount: 75, clientName: "Bob Johnson", breakdownType: "battery" },
  ];

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.historyCard}>
      <View style={styles.historyIcon}>
        <Feather name="check" size={20} color={colors.status.completed} />
      </View>
      <View style={styles.historyInfo}>
        <Text style={styles.historyTitle}>{item.clientName || "Client"}</Text>
        <Text style={styles.historyDate}>{new Date(item.date).toLocaleDateString()}</Text>
      </View>
      <Text style={styles.historyAmount}>+${item.amount}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Earnings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Earnings</Text>
          <Text style={styles.summaryAmount}>${earnings?.totalEarnings || "0.00"}</Text>
          
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{earnings?.completedMissions || 0}</Text>
              <Text style={styles.statLabel}>Missions</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>${earnings?.pendingPayout || "0.00"}</Text>
              <Text style={styles.statLabel}>Pending</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        
        <View style={styles.historyList}>
          {history.length > 0 ? (
            history.map((item: any) => renderItem({ item }))
          ) : (
            <View style={styles.emptyState}>
              <Feather name="dollar-sign" size={48} color={colors.textMuted} />
              <Text style={styles.emptyStateText}>No earnings yet</Text>
              <Text style={styles.emptyStateSubtext}>Complete missions to start earning.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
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
  scrollContent: {
    padding: 24,
    paddingTop: 0,
    gap: 24,
  },
  summaryCard: {
    backgroundColor: colors.primary,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
  },
  summaryLabel: {
    color: "rgba(255, 255, 255, 0.8)",
    fontFamily: "Inter_500Medium",
    fontSize: 16,
    marginBottom: 8,
  },
  summaryAmount: {
    color: "#FFF",
    fontFamily: "Inter_700Bold",
    fontSize: 48,
    marginBottom: 24,
  },
  statsRow: {
    flexDirection: "row",
    backgroundColor: "rgba(0, 0, 0, 0.1)",
    borderRadius: 16,
    padding: 16,
    width: "100%",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statDivider: {
    width: 1,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  statValue: {
    color: "#FFF",
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    marginBottom: 4,
  },
  statLabel: {
    color: "rgba(255, 255, 255, 0.8)",
    fontFamily: "Inter_400Regular",
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
  },
  historyList: {
    gap: 12,
  },
  historyCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  historyIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(34, 197, 94, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
    marginBottom: 4,
  },
  historyDate: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
  },
  historyAmount: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    color: colors.status.completed,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  emptyStateText: {
    color: colors.text,
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    marginTop: 16,
  },
  emptyStateSubtext: {
    color: colors.textMuted,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 8,
  },
});
