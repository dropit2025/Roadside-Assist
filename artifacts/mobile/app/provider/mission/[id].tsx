import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

export default function ProviderMissionDetailScreen() {
  const { id } = useLocalSearchParams();
  const [updating, setUpdating] = useState(false);

  const { data: mission, isLoading, refetch } = useQuery({
    queryKey: ["providerMission", id],
    queryFn: () => customFetch(`/api/missions/${id}`, { method: "GET" }),
    refetchInterval: 5000,
    enabled: !!id,
  });

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/provider");
    }
  };

  const updateStatus = async (newStatus: string) => {
    try {
      setUpdating(true);
      await customFetch(`/api/missions/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      refetch();
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Failed to update mission status");
    } finally {
      setUpdating(false);
    }
  };

  if (isLoading || !mission) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const getStatusColor = (status: string) => {
    return colors.status[status as keyof typeof colors.status] || colors.status.pending;
  };

  const formatStatus = (status: string) => {
    return status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  };

  const renderActionButton = () => {
    if (mission.status === "accepted") {
      return (
        <TouchableOpacity 
          style={[styles.actionButton, updating && styles.actionButtonDisabled]}
          onPress={() => updateStatus("en_route")}
          disabled={updating}
        >
          <Text style={styles.actionButtonText}>I'm On My Way</Text>
        </TouchableOpacity>
      );
    }
    if (mission.status === "en_route") {
      return (
        <TouchableOpacity 
          style={[styles.actionButton, updating && styles.actionButtonDisabled]}
          onPress={() => updateStatus("on_site")}
          disabled={updating}
        >
          <Text style={styles.actionButtonText}>On Site</Text>
        </TouchableOpacity>
      );
    }
    if (mission.status === "on_site") {
      return (
        <TouchableOpacity 
          style={[styles.actionButton, { backgroundColor: colors.status.completed }, updating && styles.actionButtonDisabled]}
          onPress={() => updateStatus("completed")}
          disabled={updating}
        >
          <Text style={styles.actionButtonText}>Complete Mission</Text>
        </TouchableOpacity>
      );
    }
    return null;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mission Details</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(mission.status) + "20" }]}>
            <Text style={[styles.statusText, { color: getStatusColor(mission.status) }]}>
              {formatStatus(mission.status)}
            </Text>
          </View>
          <Text style={styles.price}>${mission.price}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Client</Text>
          <View style={styles.clientRow}>
            <View style={styles.avatar}>
              <Feather name="user" size={24} color={colors.primary} />
            </View>
            <View style={styles.clientInfo}>
              <Text style={styles.clientName}>{mission.client?.fullName}</Text>
              <Text style={styles.clientPhone}>{mission.client?.phone || "No phone provided"}</Text>
            </View>
            <TouchableOpacity style={styles.callButton}>
              <Feather name="phone" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Location</Text>
          <View style={styles.locationRow}>
            <Feather name="map-pin" size={20} color={colors.secondary} style={{ marginRight: 12 }} />
            <Text style={styles.locationText}>{mission.request?.address || "Address not available"}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Issue Details</Text>
          <View style={styles.issueRow}>
            <Feather name="tool" size={20} color={colors.textMuted} style={{ marginRight: 12 }} />
            <Text style={styles.issueText}>{formatStatus(mission.request?.breakdownType || "Unknown")}</Text>
          </View>
          {mission.request?.description && (
            <Text style={styles.descriptionText}>{mission.request.description}</Text>
          )}
        </View>
      </ScrollView>

      {renderActionButton() && (
        <View style={styles.footer}>
          {renderActionButton()}
        </View>
      )}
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
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
  },
  content: {
    padding: 24,
    gap: 16,
  },
  statusSection: {
    alignItems: "center",
    paddingVertical: 16,
  },
  statusBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    marginBottom: 16,
  },
  statusText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  price: {
    fontSize: 48,
    fontFamily: "Inter_700Bold",
    color: colors.text,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
    marginBottom: 16,
  },
  clientRow: {
    flexDirection: "row",
    alignItems: "center",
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
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
    marginBottom: 4,
  },
  clientPhone: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
  },
  callButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  locationText: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: colors.text,
    lineHeight: 24,
  },
  issueRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  issueText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: colors.text,
  },
  descriptionText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
    lineHeight: 22,
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footer: {
    padding: 24,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  actionButton: {
    height: 56,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  actionButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
