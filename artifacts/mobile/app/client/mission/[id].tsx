import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Alert, Modal
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

export default function MissionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [paying, setPaying] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [ratingScore, setRatingScore] = useState(0);
  const [ratingComment, setRatingComment] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);
  const queryClient = useQueryClient();

  const { data: mission, isLoading, refetch } = useQuery<any>({
    queryKey: ["mission", id],
    queryFn: () => customFetch(`/api/missions/${id}`),
    refetchInterval: 5000,
    enabled: !!id,
  });

  const { data: existingRating } = useQuery<any>({
    queryKey: ["rating", id],
    queryFn: () => customFetch(`/api/missions/${id}/rating`),
    enabled: !!id && mission?.status === "completed" && mission?.paymentStatus === "paid",
    retry: false,
  });

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/client");
  };

  const handlePayment = async () => {
    try {
      setPaying(true);
      await customFetch(`/api/payments/checkout`, {
        method: "POST",
        body: JSON.stringify({ missionId: id }),
      });
      Alert.alert("Payment successful!", "Chat is now unlocked.", [
        { text: "Open Chat", onPress: () => router.push(`/chat/${id}`) },
        { text: "OK", style: "cancel" },
      ]);
      refetch();
    } catch (e: any) {
      Alert.alert("Error", e?.data?.error || "Failed to process payment");
    } finally {
      setPaying(false);
    }
  };

  const handleSubmitRating = async () => {
    if (ratingScore === 0) {
      Alert.alert("Select a rating", "Please tap a star to rate the provider.");
      return;
    }
    setSubmittingRating(true);
    try {
      await customFetch(`/api/missions/${id}/rating`, {
        method: "POST",
        body: JSON.stringify({ score: ratingScore, comment: ratingComment || undefined }),
      });
      queryClient.invalidateQueries({ queryKey: ["rating", id] });
      setShowRating(false);
      Alert.alert("Thank you!", "Your review has been submitted.");
    } catch (e: any) {
      Alert.alert("Error", e?.data?.error || "Failed to submit rating");
    } finally {
      setSubmittingRating(false);
    }
  };

  if (isLoading || !mission) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const getStatusColor = (status: string) =>
    colors.status[status as keyof typeof colors.status] || colors.status.pending;

  const formatStatus = (status: string) =>
    status.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

  const isPaid = mission.paymentStatus === "paid";
  const isCompleted = mission.status === "completed";
  const canPay = !isPaid;
  const canChat = isPaid;
  const canRate = isCompleted && isPaid && !existingRating;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mission Details</Text>
        {canChat ? (
          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => router.push(`/chat/${id}`)}
          >
            <Feather name="message-circle" size={22} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(mission.status) + "20" }]}>
            <Text style={[styles.statusText, { color: getStatusColor(mission.status) }]}>
              {formatStatus(mission.status)}
            </Text>
          </View>
          <Text style={styles.price}>${mission.price}</Text>
          {isPaid && (
            <View style={styles.paidBadge}>
              <Feather name="check-circle" size={14} color={colors.status.completed} />
              <Text style={styles.paidText}>Paid</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Provider</Text>
          <View style={styles.providerRow}>
            <View style={styles.avatar}>
              <Feather name="truck" size={24} color={colors.primary} />
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>{mission.provider?.companyName}</Text>
              {mission.provider?.rating ? (
                <View style={styles.ratingRow}>
                  {[1,2,3,4,5].map(i => (
                    <Feather
                      key={i}
                      name="star"
                      size={12}
                      color={i <= Math.round(mission.provider.rating) ? "#F59E0B" : colors.border}
                    />
                  ))}
                  <Text style={styles.ratingText}>{mission.provider.rating.toFixed(1)}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        {canChat && (
          <TouchableOpacity
            style={styles.chatCard}
            onPress={() => router.push(`/chat/${id}`)}
          >
            <View style={styles.chatIcon}>
              <Feather name="message-circle" size={24} color={colors.primary} />
            </View>
            <View style={styles.chatInfo}>
              <Text style={styles.chatTitle}>Chat with Provider</Text>
              <Text style={styles.chatSubtitle}>Send messages or breakdown photos</Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.primary} />
          </TouchableOpacity>
        )}

        {!canChat && (
          <View style={styles.chatLockedCard}>
            <Feather name="lock" size={20} color={colors.textMuted} />
            <Text style={styles.chatLockedText}>Chat unlocks after payment</Text>
          </View>
        )}

        <View style={styles.timeline}>
          <Text style={styles.cardTitle}>Progress</Text>
          {[
            { key: "accepted", label: "Provider Accepted" },
            { key: "en_route", label: "Provider En Route" },
            { key: "on_site", label: "Provider On Site" },
            { key: "completed", label: "Mission Completed" },
          ].map((step, idx) => {
            const statuses = ["accepted", "en_route", "on_site", "completed"];
            const currentIdx = statuses.indexOf(mission.status);
            const stepIdx = statuses.indexOf(step.key);
            const isActive = currentIdx >= stepIdx;
            return (
              <View key={step.key} style={styles.timelineItem}>
                <View style={[styles.timelineDot, isActive && styles.timelineDotActive]} />
                <View style={styles.timelineContent}>
                  <Text style={[styles.timelineTitle, isActive && styles.timelineTitleActive]}>
                    {step.label}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {canRate && (
          <TouchableOpacity style={styles.rateCard} onPress={() => setShowRating(true)}>
            <Feather name="star" size={24} color="#F59E0B" />
            <View style={styles.rateInfo}>
              <Text style={styles.rateTitle}>Rate your provider</Text>
              <Text style={styles.rateSubtitle}>Help others choose the best provider</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#F59E0B" />
          </TouchableOpacity>
        )}

        {existingRating && (
          <View style={styles.ratedCard}>
            <View style={styles.ratedStars}>
              {[1,2,3,4,5].map(i => (
                <Feather key={i} name="star" size={20} color={i <= existingRating.score ? "#F59E0B" : colors.border} />
              ))}
            </View>
            <Text style={styles.ratedText}>Your review has been submitted</Text>
          </View>
        )}
      </ScrollView>

      {canPay && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.button, paying && styles.buttonDisabled]}
            onPress={handlePayment}
            disabled={paying}
          >
            <Text style={styles.buttonText}>
              {paying ? "Processing..." : `Pay $${mission.price}`}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal visible={showRating} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Rate your provider</Text>
              <TouchableOpacity onPress={() => setShowRating(false)}>
                <Feather name="x" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.providerRateName}>{mission.provider?.companyName}</Text>

            <View style={styles.starsRow}>
              {[1,2,3,4,5].map(i => (
                <TouchableOpacity key={i} onPress={() => setRatingScore(i)}>
                  <Feather
                    name="star"
                    size={40}
                    color={i <= ratingScore ? "#F59E0B" : colors.border}
                    style={{ marginHorizontal: 6 }}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.ratingLabel}>
              {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][ratingScore] || "Tap to rate"}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Comment (optional)</Text>
              <View style={styles.commentInput}>
                <Text
                  style={[styles.commentText, !ratingComment && { color: colors.textMuted }]}
                  onPress={() => {}}
                >
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.submitButton, submittingRating && styles.buttonDisabled]}
              onPress={handleSubmitRating}
              disabled={submittingRating}
            >
              <Text style={styles.submitButtonText}>
                {submittingRating ? "Submitting..." : "Submit Review"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: {
    flex: 1, backgroundColor: colors.background,
    alignItems: "center", justifyContent: "center",
  },
  header: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between",
    padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  backButton: { padding: 8, width: 40 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text },
  chatButton: { padding: 8, width: 40, alignItems: "flex-end" },
  content: { padding: 24, gap: 16 },
  statusSection: { alignItems: "center", paddingVertical: 24 },
  statusBadge: {
    paddingHorizontal: 16, paddingVertical: 8,
    borderRadius: 16, marginBottom: 16,
  },
  statusText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  price: { fontSize: 48, fontFamily: "Inter_700Bold", color: colors.text },
  paidBadge: {
    flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8,
  },
  paidText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.status.completed },
  card: {
    backgroundColor: colors.surface, borderRadius: 16,
    padding: 20, borderWidth: 1, borderColor: colors.border,
  },
  cardTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 16 },
  providerRow: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center", justifyContent: "center", marginRight: 16,
  },
  providerInfo: { flex: 1 },
  providerName: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  ratingText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.textMuted, marginLeft: 4 },
  chatCard: {
    backgroundColor: colors.surface, borderRadius: 16,
    padding: 20, borderWidth: 1, borderColor: colors.primary + "40",
    flexDirection: "row", alignItems: "center", gap: 16,
  },
  chatIcon: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
    alignItems: "center", justifyContent: "center",
  },
  chatInfo: { flex: 1 },
  chatTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  chatSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  chatLockedCard: {
    backgroundColor: colors.surface, borderRadius: 16,
    padding: 20, borderWidth: 1, borderColor: colors.border,
    flexDirection: "row", alignItems: "center", gap: 12,
    opacity: 0.6,
  },
  chatLockedText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted },
  timeline: {
    backgroundColor: colors.surface, borderRadius: 16,
    padding: 20, borderWidth: 1, borderColor: colors.border,
  },
  timelineItem: { flexDirection: "row", marginBottom: 20 },
  timelineDot: {
    width: 16, height: 16, borderRadius: 8,
    backgroundColor: colors.border, marginRight: 16, marginTop: 4,
  },
  timelineDotActive: { backgroundColor: colors.primary },
  timelineContent: { flex: 1 },
  timelineTitle: {
    fontSize: 16, fontFamily: "Inter_500Medium", color: colors.textMuted,
  },
  timelineTitleActive: { color: colors.text },
  rateCard: {
    backgroundColor: "rgba(245, 158, 11, 0.08)", borderRadius: 16,
    padding: 20, borderWidth: 1, borderColor: "rgba(245, 158, 11, 0.3)",
    flexDirection: "row", alignItems: "center", gap: 16,
  },
  rateInfo: { flex: 1 },
  rateTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  rateSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  ratedCard: {
    backgroundColor: colors.surface, borderRadius: 16,
    padding: 20, borderWidth: 1, borderColor: colors.border,
    alignItems: "center", gap: 8,
  },
  ratedStars: { flexDirection: "row", gap: 4 },
  ratedText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted },
  footer: {
    padding: 24, paddingBottom: 32,
    borderTopWidth: 1, borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  button: {
    height: 56, backgroundColor: colors.primary, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: colors.surface, borderTopLeftRadius: 24,
    borderTopRightRadius: 24, padding: 24, gap: 16,
  },
  modalHeader: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
  },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.text },
  providerRateName: { fontSize: 16, fontFamily: "Inter_500Medium", color: colors.textMuted, textAlign: "center" },
  starsRow: { flexDirection: "row", justifyContent: "center", paddingVertical: 8 },
  ratingLabel: {
    fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#F59E0B",
    textAlign: "center", height: 24,
  },
  inputGroup: { gap: 8 },
  inputLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted },
  commentInput: {
    height: 80, backgroundColor: colors.background, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border, padding: 16,
  },
  commentText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.text },
  submitButton: {
    height: 56, backgroundColor: "#F59E0B", borderRadius: 12,
    alignItems: "center", justifyContent: "center", marginBottom: 8,
  },
  submitButtonText: { color: "#000", fontSize: 16, fontFamily: "Inter_700Bold" },
});
