import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Alert } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

export default function MissionDetailScreen() {
  const { id } = useLocalSearchParams();
  const [paying, setPaying] = useState(false);

  const { data: mission, isLoading, refetch } = useQuery({
    queryKey: ["mission", id],
    queryFn: () => customFetch(`/api/missions/${id}`, { method: "GET" }),
    refetchInterval: 5000,
    enabled: !!id,
  });

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/client");
    }
  };

  const handlePayment = async () => {
    try {
      setPaying(true);
      await customFetch(`/api/payments/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ missionId: id })
      });
      Alert.alert("Success", "Payment processed successfully!");
      refetch();
    } catch (e) {
      console.error(e);
      Alert.alert("Error", "Failed to process payment");
    } finally {
      setPaying(false);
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

  const isAwaitingPayment = mission.status === "awaiting_provider_acceptance" || mission.paymentStatus === "unpaid";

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
          <Text style={styles.cardTitle}>Provider</Text>
          <View style={styles.providerRow}>
            <View style={styles.avatar}>
              <Feather name="truck" size={24} color={colors.primary} />
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>{mission.provider?.companyName}</Text>
              <Text style={styles.providerPhone}>{mission.provider?.phone}</Text>
            </View>
            <TouchableOpacity style={styles.callButton}>
              <Feather name="phone" size={20} color="#FFF" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.timeline}>
          <Text style={styles.cardTitle}>Status Updates</Text>
          
          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, styles.timelineDotActive]} />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineTitle}>Request Accepted</Text>
              <Text style={styles.timelineTime}>{new Date(mission.createdAt).toLocaleTimeString()}</Text>
            </View>
          </View>
          
          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, mission.status === 'en_route' || mission.status === 'on_site' || mission.status === 'completed' ? styles.timelineDotActive : null]} />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineTitle}>Provider En Route</Text>
            </View>
          </View>

          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, mission.status === 'on_site' || mission.status === 'completed' ? styles.timelineDotActive : null]} />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineTitle}>Provider On Site</Text>
            </View>
          </View>

          <View style={styles.timelineItem}>
            <View style={[styles.timelineDot, mission.status === 'completed' ? styles.timelineDotActive : null]} />
            <View style={styles.timelineContent}>
              <Text style={styles.timelineTitle}>Mission Completed</Text>
            </View>
          </View>
        </View>

      </ScrollView>

      {isAwaitingPayment && (
        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.button, paying && styles.buttonDisabled]}
            onPress={handlePayment}
            disabled={paying}
          >
            <Text style={styles.buttonText}>{paying ? "Processing..." : `Pay $${mission.price}`}</Text>
          </TouchableOpacity>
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
    gap: 24,
  },
  statusSection: {
    alignItems: "center",
    paddingVertical: 24,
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
  providerRow: {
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
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
    marginBottom: 4,
  },
  providerPhone: {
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
  timeline: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timelineItem: {
    flexDirection: "row",
    marginBottom: 24,
  },
  timelineDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.border,
    marginRight: 16,
    marginTop: 4,
  },
  timelineDotActive: {
    backgroundColor: colors.primary,
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
    color: colors.text,
    marginBottom: 4,
  },
  timelineTime: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
  },
  footer: {
    padding: 24,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  button: {
    height: 56,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
