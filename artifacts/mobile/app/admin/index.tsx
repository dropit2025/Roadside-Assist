import React from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { router } from "expo-router";

export default function AdminDashboardScreen() {
  const { logout } = useAuth();
  const { data: stats, isLoading } = useQuery({
    queryKey: ["adminStats"],
    queryFn: () => customFetch(`/api/admin/stats`, { method: "GET" }),
  });

  const handleLogout = async () => {
    await logout();
    router.replace("/auth/login");
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const defaultStats = {
    totalUsers: 0,
    totalProviders: 0,
    pendingProviders: 0,
    totalRequests: 0,
    activeRequests: 0,
    totalMissions: 0,
    completedMissions: 0,
    totalRevenue: 0,
    revenueThisMonth: 0,
  };

  const currentStats = stats || defaultStats;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Admin Dashboard</Text>
        <Feather name="log-out" size={24} color={colors.textMuted} onPress={handleLogout} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.revenueCard}>
          <Text style={styles.revenueLabel}>Total Revenue</Text>
          <Text style={styles.revenueAmount}>${(currentStats as any).totalRevenue || 0}</Text>
          <Text style={styles.revenueSubtext}>${(currentStats as any).revenueThisMonth || 0} this month</Text>
        </View>

        <Text style={styles.sectionTitle}>Platform Overview</Text>

        <View style={styles.grid}>
          <View style={styles.statCard}>
            <Feather name="users" size={24} color={colors.secondary} />
            <Text style={styles.statValue}>{(currentStats as any).totalUsers || 0}</Text>
            <Text style={styles.statLabel}>Total Users</Text>
          </View>
          
          <View style={styles.statCard}>
            <Feather name="truck" size={24} color={colors.primary} />
            <Text style={styles.statValue}>{(currentStats as any).totalProviders || 0}</Text>
            <Text style={styles.statLabel}>Providers</Text>
          </View>

          <View style={styles.statCard}>
            <Feather name="alert-triangle" size={24} color={colors.status.pending} />
            <Text style={styles.statValue}>{(currentStats as any).activeRequests || 0}</Text>
            <Text style={styles.statLabel}>Active Requests</Text>
          </View>

          <View style={styles.statCard}>
            <Feather name="check-circle" size={24} color={colors.status.completed} />
            <Text style={styles.statValue}>{(currentStats as any).completedMissions || 0}</Text>
            <Text style={styles.statLabel}>Missions Done</Text>
          </View>
        </View>

        {((currentStats as any).pendingProviders || 0) > 0 && (
          <View style={styles.alertCard}>
            <View style={styles.alertIcon}>
              <Feather name="alert-circle" size={20} color={colors.status.pending} />
            </View>
            <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>{(currentStats as any).pendingProviders} Pending Providers</Text>
              <Text style={styles.alertText}>Require review and approval.</Text>
            </View>
          </View>
        )}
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
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 24,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: colors.text,
  },
  content: {
    padding: 24,
    paddingTop: 0,
    gap: 24,
  },
  revenueCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  revenueLabel: {
    color: colors.textMuted,
    fontFamily: "Inter_500Medium",
    fontSize: 16,
    marginBottom: 8,
  },
  revenueAmount: {
    color: colors.text,
    fontFamily: "Inter_700Bold",
    fontSize: 48,
    marginBottom: 8,
  },
  revenueSubtext: {
    color: colors.status.completed,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  sectionTitle: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  statCard: {
    width: "47%",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: colors.text,
    marginTop: 12,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
  },
  alertCard: {
    flexDirection: "row",
    backgroundColor: "rgba(245, 158, 11, 0.1)",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(245, 158, 11, 0.3)",
    alignItems: "center",
  },
  alertIcon: {
    marginRight: 16,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: colors.status.pending,
    marginBottom: 4,
  },
  alertText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
  }
});
