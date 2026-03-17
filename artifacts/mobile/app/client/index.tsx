import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/context/AuthContext";
import colors from "@/constants/colors";
import { useListRequests, useGetMe, RequestStatus } from "@workspace/api-client-react";

export default function ClientDashboard() {
  const { user } = useAuth();
  const { data: requests, isLoading, refetch } = useListRequests(
    { status: "offers_open" }, // We might want to see all our requests, or active ones
    { query: { refetchInterval: 5000 } }
  );

  // Let's filter active requests (not completed or cancelled)
  const activeRequests = requests?.filter(
    (req) => req.status !== "cancelled" && req.status !== "expired" 
  ) || [];

  const handleRequestAssistance = () => {
    router.push("/client/request");
  };

  const navigateToOffers = (requestId: string) => {
    router.push(`/client/offers?requestId=${requestId}`);
  };

  const getStatusColor = (status: string) => {
    return colors.status[status as keyof typeof colors.status] || colors.status.pending;
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isLoading && !activeRequests.length} onRefresh={refetch} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>Hello, {user?.fullName?.split(" ")[0] || "Driver"}</Text>
          <Text style={styles.subtitle}>Need roadside assistance?</Text>
        </View>

        <TouchableOpacity style={styles.requestButton} onPress={handleRequestAssistance}>
          <View style={styles.requestButtonIcon}>
            <Feather name="alert-triangle" size={32} color="#FFF" />
          </View>
          <Text style={styles.requestButtonText}>Request Assistance</Text>
        </TouchableOpacity>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Active Requests</Text>
          
          {activeRequests.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="check-circle" size={48} color={colors.textMuted} />
              <Text style={styles.emptyStateText}>No active requests.</Text>
              <Text style={styles.emptyStateSubtext}>You're all set! Drive safely.</Text>
            </View>
          ) : (
            activeRequests.map((req) => (
              <TouchableOpacity 
                key={req.id} 
                style={styles.card}
                onPress={() => navigateToOffers(req.id)}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardIconContainer}>
                    <Feather name={getBreakdownIcon(req.breakdownType)} size={24} color={colors.primary} />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle}>{formatBreakdownType(req.breakdownType)}</Text>
                    <Text style={styles.cardDate}>{new Date(req.createdAt).toLocaleDateString()}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(req.status) + "20" }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(req.status) }]}>
                      {formatStatus(req.status)}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardFooter}>
                  <Text style={styles.offersText}>
                    {req.offersCount} {req.offersCount === 1 ? "Offer" : "Offers"} received
                  </Text>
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
    towing: "truck",
    flat_tire: "alert-circle",
    battery: "zap",
    fuel: "droplet",
    lockout: "lock",
    other: "tool",
  };
  return icons[type] || "tool";
}

function formatBreakdownType(type: string): string {
  return type.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

function formatStatus(status: string): string {
  return status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 32,
  },
  greeting: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: colors.text,
  },
  subtitle: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
    marginTop: 4,
  },
  requestButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 32,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  requestButtonIcon: {
    marginBottom: 12,
  },
  requestButtonText: {
    color: "#FFF",
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  section: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
    marginBottom: 16,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  cardIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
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
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  offersText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: colors.secondary,
  }
});
