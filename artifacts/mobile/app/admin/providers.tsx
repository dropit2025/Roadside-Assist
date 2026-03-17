import React, { useState } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

export default function AdminProvidersScreen() {
  const [filter, setFilter] = useState("pending");

  const { data: providers, isLoading, refetch } = useQuery({
    queryKey: ["adminProviders", filter],
    queryFn: () => customFetch(`/api/admin/providers?status=${filter}`, { method: "GET" }),
  });

  const handleApprove = async (id: string) => {
    try {
      await customFetch(`/api/admin/providers/${id}/approve`, { method: "POST" });
      refetch();
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Failed to approve provider");
    }
  };

  const handleReject = async (id: string) => {
    try {
      await customFetch(`/api/admin/providers/${id}/reject`, { 
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Admin rejected" })
      });
      refetch();
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Failed to reject provider");
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Feather name="truck" size={24} color={colors.primary} />
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle}>{item.companyName}</Text>
          <Text style={styles.cardSubtitle}>{item.user?.fullName}</Text>
          <Text style={styles.cardSubtitle}>{item.phone}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) + "20" }]}>
          <Text style={[styles.statusText, { color: getStatusColor(item.status) }]}>
            {item.status.toUpperCase()}
          </Text>
        </View>
      </View>
      
      {item.status === "pending" && (
        <View style={styles.cardFooter}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.rejectButton]}
            onPress={() => handleReject(item.id)}
          >
            <Text style={styles.rejectText}>Reject</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionButton, styles.approveButton]}
            onPress={() => handleApprove(item.id)}
          >
            <Text style={styles.approveText}>Approve</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Providers</Text>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity 
          style={[styles.tab, filter === "pending" && styles.tabActive]}
          onPress={() => setFilter("pending")}
        >
          <Text style={[styles.tabText, filter === "pending" && styles.tabTextActive]}>Pending</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, filter === "approved" && styles.tabActive]}
          onPress={() => setFilter("approved")}
        >
          <Text style={[styles.tabText, filter === "approved" && styles.tabTextActive]}>Approved</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, filter === "rejected" && styles.tabActive]}
          onPress={() => setFilter("rejected")}
        >
          <Text style={[styles.tabText, filter === "rejected" && styles.tabTextActive]}>Rejected</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={providers as any[]}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          refreshing={isLoading}
          onRefresh={refetch}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="users" size={48} color={colors.textMuted} />
              <Text style={styles.emptyStateText}>No providers found</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

function getStatusColor(status: string) {
  if (status === "approved") return colors.status.completed;
  if (status === "pending") return colors.status.pending;
  return colors.status.rejected;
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
  tabs: {
    flexDirection: "row",
    paddingHorizontal: 24,
    marginBottom: 16,
    gap: 12,
  },
  tab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: colors.textMuted,
  },
  tabTextActive: {
    color: "#FFF",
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
    alignItems: "flex-start",
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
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
  cardSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
    marginBottom: 2,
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
    gap: 12,
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    borderWidth: 1,
  },
  rejectButton: {
    borderColor: colors.status.rejected,
    backgroundColor: "rgba(239, 68, 68, 0.1)",
  },
  rejectText: {
    color: colors.status.rejected,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  approveButton: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  approveText: {
    color: "#FFF",
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
});
