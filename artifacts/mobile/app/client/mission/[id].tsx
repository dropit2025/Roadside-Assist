import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Alert, Modal, TextInput
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import ProviderBadges from "@/components/ProviderBadges";
import t from "@/lib/i18n";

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

  const { data: missionReport } = useQuery<any>({
    queryKey: ["mission-report", id],
    queryFn: () => customFetch(`/api/missions/${id}/report`),
    enabled: !!id && mission?.status === "completed",
    retry: false,
  });

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/client");
  };

  const handlePayment = async () => {
    try {
      setPaying(true);
      await customFetch("/api/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ missionId: id }),
      });
      Alert.alert("Paiement effectué !", "Le chat est maintenant déverrouillé.", [
        { text: "Ouvrir le chat", onPress: () => router.push(`/chat/${id}`) },
        { text: "OK", style: "cancel" },
      ]);
      refetch();
    } catch (e: any) {
      Alert.alert("Erreur", e?.data?.error || "Impossible d'effectuer le paiement");
    } finally {
      setPaying(false);
    }
  };

  const handleSubmitRating = async () => {
    if (ratingScore === 0) {
      Alert.alert("Sélectionnez une note", "Veuillez appuyer sur une étoile pour noter.");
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
      Alert.alert("Merci !", t.mission.ratingSubmitted);
    } catch (e: any) {
      Alert.alert("Erreur", e?.data?.error || "Impossible d'envoyer votre avis");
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

  const getStatusLabel = (status: string) =>
    t.mission.status[status as keyof typeof t.mission.status] || status;

  const isPaid = mission.paymentStatus === "paid";
  const isCompleted = mission.status === "completed";
  const isCancelled = mission.status === "cancelled";
  const canPay = !isPaid && !isCompleted && !isCancelled;
  const canChat = isPaid;
  const canRate = isCompleted && isPaid && !existingRating;

  const getCancellationWarning = (status: string): string | null => {
    if (status === "accepted") return t.mission.cancellationWarningAccepted;
    if (status === "en_route") return t.mission.cancellationWarningEnRoute;
    if (status === "on_site" || status === "in_progress") return t.mission.cancellationWarningOnSite;
    return null;
  };
  const cancellationWarning = getCancellationWarning(mission.status);
  const showPaymentFeeWarning = canPay && ["en_route", "on_site", "in_progress"].includes(mission.status);

  const TIMELINE_STEPS = [
    { key: "accepted", label: "Dépanneur assigné", icon: "user-check" },
    { key: "en_route", label: "Dépanneur en route", icon: "navigation" },
    { key: "on_site", label: "Dépanneur arrivé", icon: "map-pin" },
    { key: "in_progress", label: "Intervention en cours", icon: "tool" },
    { key: "completed", label: "Mission terminée", icon: "check-circle" },
  ];

  const statusOrder = ["accepted", "en_route", "on_site", "in_progress", "completed"];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.mission.detail}</Text>
        {canChat ? (
          <TouchableOpacity style={styles.chatButton} onPress={() => router.push(`/chat/${id}`)}>
            <Feather name="message-circle" size={22} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <ScrollView contentContainerStyle={styles.content}>

        {/* Bandeau d'avertissement frais d'annulation */}
        {cancellationWarning && !isCompleted && !isCancelled && (
          <View style={styles.warningBanner}>
            <Feather name="alert-triangle" size={16} color="#F59E0B" />
            <Text style={styles.warningText}>{cancellationWarning}</Text>
          </View>
        )}

        <View style={styles.statusSection}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(mission.status) + "20" }]}>
            <Text style={[styles.statusText, { color: getStatusColor(mission.status) }]}>
              {getStatusLabel(mission.status)}
            </Text>
          </View>
          <Text style={styles.price}>{(mission.priceTTC ?? mission.price ?? 0).toFixed(2)} €</Text>
          {isPaid && (
            <View style={styles.paidBadge}>
              <Feather name="check-circle" size={14} color={colors.status.completed} />
              <Text style={styles.paidText}>{t.mission.paid}</Text>
            </View>
          )}
          {!isPaid && !isCompleted && !isCancelled && (
            <Text style={styles.priceNote}>{t.mission.payNote}</Text>
          )}
        </View>

        {/* Provider card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.mission.provider}</Text>
          <View style={styles.providerRow}>
            <View style={styles.avatar}>
              <Feather name="truck" size={24} color={colors.primary} />
            </View>
            <View style={styles.providerInfo}>
              <Text style={styles.providerName}>{mission.provider?.companyName}</Text>
              {mission.provider?.rating ? (
                <View style={styles.ratingRow}>
                  {[1,2,3,4,5].map(i => (
                    <Feather key={i} name="star" size={12} color={i <= Math.round(mission.provider.rating) ? "#F59E0B" : colors.border} />
                  ))}
                  <Text style={styles.ratingText}>{mission.provider.rating.toFixed(1)}</Text>
                </View>
              ) : null}
            </View>
          </View>
          {mission.provider?.badges && mission.provider.badges.length > 0 && (
            <View style={{ marginTop: 12 }}>
              <ProviderBadges badges={mission.provider.badges} />
            </View>
          )}
        </View>

        {/* Chat */}
        {canChat ? (
          <TouchableOpacity style={styles.chatCard} onPress={() => router.push(`/chat/${id}`)}>
            <View style={styles.chatIcon}><Feather name="message-circle" size={24} color={colors.primary} /></View>
            <View style={styles.chatInfo}>
              <Text style={styles.chatTitle}>{t.mission.chat}</Text>
              <Text style={styles.chatSubtitle}>{t.chat.secure}</Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View style={styles.chatLockedCard}>
            <Feather name="lock" size={20} color={colors.textMuted} />
            <Text style={styles.chatLockedText}>{t.mission.chatLocked}</Text>
          </View>
        )}

        {/* Timeline */}
        <View style={styles.timeline}>
          <Text style={styles.cardTitle}>{t.mission.progress}</Text>
          {TIMELINE_STEPS.map((step, idx) => {
            const currentIdx = statusOrder.indexOf(mission.status);
            const stepIdx = statusOrder.indexOf(step.key);
            const isStepActive = currentIdx >= stepIdx;
            const isCurrent = currentIdx === stepIdx;
            return (
              <View key={step.key} style={styles.timelineItem}>
                <View style={styles.timelineLeft}>
                  <View style={[styles.timelineDot, isStepActive && styles.timelineDotActive, isCurrent && styles.timelineDotCurrent]}>
                    <Feather name={(step as any).icon as any} size={8} color={isStepActive ? "#FFF" : colors.textMuted} />
                  </View>
                  {idx < TIMELINE_STEPS.length - 1 && (
                    <View style={[styles.timelineConnector, isStepActive && styles.timelineConnectorActive]} />
                  )}
                </View>
                <View style={styles.timelineContent}>
                  <Text style={[styles.timelineTitle, isStepActive && styles.timelineTitleActive]}>
                    {step.label}
                  </Text>
                  {isCurrent && (
                    <Text style={styles.timelineCurrent}>En cours...</Text>
                  )}
                </View>
              </View>
            );
          })}
        </View>

        {/* Mission report */}
        {missionReport && (
          <View style={styles.reportCard}>
            <View style={styles.reportHeader}>
              <View style={styles.reportIcon}>
                <Feather name="clipboard" size={20} color={colors.primary} />
              </View>
              <Text style={styles.cardTitle}>Rapport d'intervention</Text>
            </View>
            <Text style={styles.reportDesc}>{missionReport.serviceDescription}</Text>
            <View style={styles.reportCosts}>
              <View style={styles.reportCostRow}>
                <Text style={styles.reportCostLabel}>Main d'œuvre</Text>
                <Text style={styles.reportCostValue}>{Number(missionReport.laborCost).toFixed(2)} €</Text>
              </View>
              {Number(missionReport.partsCost) > 0 && (
                <View style={styles.reportCostRow}>
                  <Text style={styles.reportCostLabel}>Pièces</Text>
                  <Text style={styles.reportCostValue}>{Number(missionReport.partsCost).toFixed(2)} €</Text>
                </View>
              )}
              <View style={[styles.reportCostRow, styles.reportTotalRow]}>
                <Text style={styles.reportTotalLabel}>Total HT</Text>
                <Text style={styles.reportTotalValue}>
                  {(Number(missionReport.laborCost) + Number(missionReport.partsCost)).toFixed(2)} €
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Rate */}
        {canRate && (
          <TouchableOpacity style={styles.rateCard} onPress={() => setShowRating(true)}>
            <Feather name="star" size={24} color="#F59E0B" />
            <View style={styles.rateInfo}>
              <Text style={styles.rateTitle}>{t.mission.rateProvider}</Text>
              <Text style={styles.rateSubtitle}>{t.mission.rateSubtitle}</Text>
            </View>
            <Feather name="chevron-right" size={20} color="#F59E0B" />
          </TouchableOpacity>
        )}

        {existingRating && (
          <View style={styles.ratedCard}>
            <View style={styles.ratedStars}>
              {[1,2,3,4,5].map(i => <Feather key={i} name="star" size={20} color={i <= existingRating.score ? "#F59E0B" : colors.border} />)}
            </View>
            <Text style={styles.ratedText}>{t.mission.ratingSubmitted}</Text>
          </View>
        )}

        {/* Dispute button */}
        {isCompleted && (
          <TouchableOpacity
            style={styles.disputeCard}
            onPress={() => router.push({ pathname: "/client/dispute", params: { missionId: id } })}
          >
            <Feather name="alert-triangle" size={20} color={colors.status.rejected} />
            <Text style={styles.disputeText}>{t.client.dispute.title}</Text>
            <Feather name="chevron-right" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </ScrollView>

      {canPay && (
        <View style={styles.footer}>
          {showPaymentFeeWarning && (
            <View style={styles.footerWarning}>
              <Feather name="info" size={14} color="#F59E0B" />
              <Text style={styles.footerWarningText}>{t.mission.cancellationWarningBeforePayment}</Text>
            </View>
          )}
          <TouchableOpacity
            style={[styles.button, paying && styles.buttonDisabled]}
            onPress={handlePayment}
            disabled={paying}
          >
            {paying
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.buttonText}>{t.mission.pay} — {(mission.priceTTC ?? mission.price ?? 0).toFixed(2)} €</Text>}
          </TouchableOpacity>
          <Text style={styles.payNote}>{t.mission.payNote}</Text>
        </View>
      )}

      <Modal visible={showRating} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.mission.rateProvider}</Text>
              <TouchableOpacity onPress={() => setShowRating(false)}>
                <Feather name="x" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <Text style={styles.providerRateName}>{mission.provider?.companyName}</Text>
            <View style={styles.starsRow}>
              {[1,2,3,4,5].map(i => (
                <TouchableOpacity key={i} onPress={() => setRatingScore(i)}>
                  <Feather name="star" size={40} color={i <= ratingScore ? "#F59E0B" : colors.border} style={{ marginHorizontal: 6 }} />
                </TouchableOpacity>
              ))}
            </View>
            <Text style={styles.ratingLabel}>
              {ratingScore > 0 ? t.mission.ratingLabels[ratingScore] : "Appuyez pour noter"}
            </Text>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Commentaire (optionnel)</Text>
              <TextInput
                style={styles.commentInput}
                value={ratingComment}
                onChangeText={setRatingComment}
                placeholder="Votre avis..."
                placeholderTextColor={colors.textMuted}
                multiline numberOfLines={3}
              />
            </View>
            <TouchableOpacity
              style={[styles.submitButton, submittingRating && styles.buttonDisabled]}
              onPress={handleSubmitRating}
              disabled={submittingRating}
            >
              {submittingRating ? <ActivityIndicator color="#000" /> : <Text style={styles.submitButtonText}>{t.mission.submitRating}</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  backButton: { padding: 8, width: 40 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text },
  chatButton: { padding: 8, width: 40, alignItems: "flex-end" },
  content: { padding: 24, gap: 16 },
  statusSection: { alignItems: "center", paddingVertical: 24 },
  statusBadge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16, marginBottom: 16 },
  statusText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  price: { fontSize: 48, fontFamily: "Inter_700Bold", color: colors.text },
  paidBadge: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8 },
  paidText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.status.completed },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 16 },
  providerRow: { flexDirection: "row", alignItems: "center" },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center", marginRight: 16 },
  providerInfo: { flex: 1 },
  providerName: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 2 },
  ratingText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.textMuted, marginLeft: 4 },
  chatCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.primary + "40", flexDirection: "row", alignItems: "center", gap: 16 },
  chatIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center" },
  chatInfo: { flex: 1 },
  chatTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  chatSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  chatLockedCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", gap: 12, opacity: 0.6 },
  chatLockedText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted },
  timeline: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border },
  timelineItem: { flexDirection: "row", gap: 12 },
  timelineLeft: { alignItems: "center", width: 20 },
  timelineDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.border, alignItems: "center", justifyContent: "center" },
  timelineDotActive: { backgroundColor: colors.primary },
  timelineDotCurrent: { backgroundColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 0.5, shadowRadius: 6, elevation: 4 },
  timelineConnector: { width: 2, flex: 1, backgroundColor: colors.border, minHeight: 20 },
  timelineConnectorActive: { backgroundColor: colors.primary },
  timelineContent: { flex: 1, paddingBottom: 20 },
  timelineTitle: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.textMuted, paddingTop: 1 },
  timelineTitleActive: { color: colors.text, fontFamily: "Inter_600SemiBold" },
  timelineCurrent: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.primary, marginTop: 2 },
  rateCard: { backgroundColor: "rgba(245,158,11,0.08)", borderRadius: 16, padding: 20, borderWidth: 1, borderColor: "rgba(245,158,11,0.3)", flexDirection: "row", alignItems: "center", gap: 16 },
  rateInfo: { flex: 1 },
  rateTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  rateSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  ratedCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border, alignItems: "center", gap: 8 },
  ratedStars: { flexDirection: "row", gap: 4 },
  ratedText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted },
  disputeCard: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(239,68,68,0.05)", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "rgba(239,68,68,0.2)" },
  disputeText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", color: colors.status.rejected },
  reportCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border },
  reportHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  reportIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center" },
  reportDesc: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.text, lineHeight: 22, marginBottom: 16 },
  reportCosts: { backgroundColor: colors.background, borderRadius: 10, padding: 14, gap: 10 },
  reportCostRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  reportCostLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted },
  reportCostValue: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.text },
  reportTotalRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, marginTop: 2 },
  reportTotalLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.text },
  reportTotalValue: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.primary },
  warningBanner: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "rgba(245,158,11,0.08)", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "rgba(245,158,11,0.3)" },
  warningText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: "#F59E0B", lineHeight: 20 },
  priceNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, marginTop: 6, textAlign: "center" },
  footer: { padding: 24, paddingBottom: 32, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background, gap: 10 },
  footerWarning: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: "rgba(245,158,11,0.06)", borderRadius: 10, padding: 10, borderWidth: 1, borderColor: "rgba(245,158,11,0.25)" },
  footerWarningText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: "#F59E0B", lineHeight: 18 },
  button: { height: 56, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  payNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, gap: 16 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.text },
  providerRateName: { fontSize: 16, fontFamily: "Inter_500Medium", color: colors.textMuted, textAlign: "center" },
  starsRow: { flexDirection: "row", justifyContent: "center", paddingVertical: 8 },
  ratingLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#F59E0B", textAlign: "center", height: 24 },
  inputGroup: { gap: 8 },
  inputLabel: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted },
  commentInput: { minHeight: 80, backgroundColor: colors.background, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16, fontSize: 14, fontFamily: "Inter_400Regular", color: colors.text },
  submitButton: { height: 56, backgroundColor: "#F59E0B", borderRadius: 12, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  submitButtonText: { color: "#000", fontSize: 16, fontFamily: "Inter_700Bold" },
});
