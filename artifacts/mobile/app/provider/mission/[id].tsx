import React, { useState, useEffect, useRef } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  ActivityIndicator, Alert
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Location from "expo-location";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import MissionTimer from "@/components/MissionTimer";
import ProviderBadges from "@/components/ProviderBadges";
import t from "@/lib/i18n";

export default function ProviderMissionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [updating, setUpdating] = useState(false);
  const locationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: mission, isLoading, refetch } = useQuery<any>({
    queryKey: ["providerMission", id],
    queryFn: () => customFetch(`/api/missions/${id}`),
    refetchInterval: 5000,
    enabled: !!id,
  });

  useEffect(() => {
    if (!mission) return;
    const activeStatuses = ["accepted", "en_route", "on_site"];
    if (!activeStatuses.includes(mission.status)) {
      if (locationIntervalRef.current) clearInterval(locationIntervalRef.current);
      return;
    }

    const startTracking = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      const sendLocation = async () => {
        try {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
          await customFetch(`/api/missions/${id}/location`, {
            method: "PATCH",
            body: JSON.stringify({ lat: loc.coords.latitude, lng: loc.coords.longitude }),
          });
        } catch {}
      };

      sendLocation();
      locationIntervalRef.current = setInterval(sendLocation, 15000);
    };

    startTracking();
    return () => {
      if (locationIntervalRef.current) clearInterval(locationIntervalRef.current);
    };
  }, [mission?.status, id]);

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/provider");
  };

  const updateStatus = async (newStatus: string) => {
    try {
      setUpdating(true);
      await customFetch(`/api/missions/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      refetch();
    } catch (e: any) {
      Alert.alert("Erreur", e?.data?.error || "Impossible de mettre à jour le statut");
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

  const getStatusColor = (status: string) =>
    colors.status[status as keyof typeof colors.status] || colors.status.pending;

  const getStatusLabel = (status: string) =>
    t.mission.status[status as keyof typeof t.mission.status] || status;

  const isPaid = mission.paymentStatus === "paid";
  const isActive = ["accepted", "en_route", "on_site", "in_progress"].includes(mission.status);
  const isCompleted = mission.status === "completed";

  const renderActionButton = () => {
    if (mission.status === "awaiting_provider_acceptance") {
      return (
        <TouchableOpacity
          style={[styles.actionButton, updating && styles.actionButtonDisabled]}
          onPress={() => updateStatus("accepted")}
          disabled={updating}
        >
          {updating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.actionButtonText}>{t.mission.acceptMission}</Text>}
        </TouchableOpacity>
      );
    }
    if (mission.status === "accepted") {
      return (
        <TouchableOpacity
          style={[styles.actionButton, updating && styles.actionButtonDisabled]}
          onPress={() => updateStatus("en_route")}
          disabled={updating}
        >
          <Feather name="navigation" size={18} color="#FFF" style={{ marginRight: 8 }} />
          {updating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.actionButtonText}>{t.mission.onMyWay}</Text>}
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
          {updating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.actionButtonText}>{t.mission.onSite}</Text>}
        </TouchableOpacity>
      );
    }
    if (mission.status === "on_site") {
      return (
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: "#8B5CF6" }, updating && styles.actionButtonDisabled]}
          onPress={() => updateStatus("in_progress")}
          disabled={updating}
        >
          <Feather name="tool" size={18} color="#FFF" style={{ marginRight: 8 }} />
          {updating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.actionButtonText}>Démarrer l'intervention</Text>}
        </TouchableOpacity>
      );
    }
    if (mission.status === "in_progress") {
      return (
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.status.completed }, updating && styles.actionButtonDisabled]}
          onPress={() => updateStatus("completed")}
          disabled={updating}
        >
          <Feather name="check-circle" size={18} color="#FFF" style={{ marginRight: 8 }} />
          {updating ? <ActivityIndicator color="#FFF" /> : <Text style={styles.actionButtonText}>{t.mission.completeMission}</Text>}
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
        <Text style={styles.headerTitle}>{t.mission.detail}</Text>
        {isPaid ? (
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
              {getStatusLabel(mission.status)}
            </Text>
          </View>
          <Text style={styles.price}>{mission.price} €</Text>
        </View>

        {isActive && (
          <View style={styles.trackingBanner}>
            <View style={styles.trackingDot} />
            <Text style={styles.trackingText}>{t.mission.locationSharing}</Text>
          </View>
        )}

        {/* Mission Timer */}
        {isActive && (
          <View>
            <Text style={styles.sectionTitle}>{t.provider.missionTimer.title}</Text>
            <MissionTimer />
          </View>
        )}

        {/* Client info */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.mission.client}</Text>
          <View style={styles.clientRow}>
            <View style={styles.avatar}>
              <Feather name="user" size={24} color={colors.primary} />
            </View>
            <View style={styles.clientInfo}>
              <Text style={styles.clientName}>{mission.client?.fullName}</Text>
              <Text style={styles.clientSub}>{t.mission.client}</Text>
            </View>
          </View>
        </View>

        {/* Chat */}
        {isPaid ? (
          <TouchableOpacity
            style={styles.chatCard}
            onPress={() => router.push(`/chat/${id}`)}
          >
            <View style={styles.chatIcon}>
              <Feather name="message-circle" size={24} color={colors.primary} />
            </View>
            <View style={styles.chatInfo}>
              <Text style={styles.chatTitle}>{t.chat.title}</Text>
              <Text style={styles.chatSubtitle}>{t.chat.secure}</Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View style={styles.chatLockedCard}>
            <Feather name="lock" size={18} color={colors.textMuted} />
            <Text style={styles.chatLockedText}>{t.mission.chatLocked}</Text>
          </View>
        )}

        {/* Location */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.mission.location}</Text>
          <View style={styles.locationRow}>
            <Feather name="map-pin" size={20} color={colors.secondary} style={{ marginRight: 12 }} />
            <Text style={styles.locationText}>{mission.request?.address || "Adresse non disponible"}</Text>
          </View>
        </View>

        {/* Issue Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t.mission.issue}</Text>
          <View style={styles.issueRow}>
            <Feather name="tool" size={20} color={colors.textMuted} style={{ marginRight: 12 }} />
            <Text style={styles.issueText}>
              {t.client.breakdown[mission.request?.breakdownType as keyof typeof t.client.breakdown] || mission.request?.breakdownType}
            </Text>
          </View>
          {mission.request?.description && (
            <Text style={styles.descriptionText}>{mission.request.description}</Text>
          )}
          {mission.request?.insuranceInfo && (
            <Text style={[styles.descriptionText, { color: colors.primary, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 }]}>
              {mission.request.insuranceInfo}
            </Text>
          )}
        </View>

        {/* Mission Report (when completed) */}
        {isCompleted && (
          <TouchableOpacity
            style={styles.reportCard}
            onPress={() => router.push({ pathname: "/provider/mission-report", params: { missionId: id } })}
          >
            <View style={styles.reportIcon}>
              <Feather name="file-text" size={22} color={colors.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.reportTitle}>{t.provider.report.title}</Text>
              <Text style={styles.reportSubtitle}>Soumettre un rapport de mission</Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.secondary} />
          </TouchableOpacity>
        )}

        {/* Provider badges */}
        {mission.provider?.badges && mission.provider.badges.length > 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Badges</Text>
            <ProviderBadges badges={mission.provider.badges} />
          </View>
        )}
      </ScrollView>

      {renderActionButton() && (
        <View style={styles.footer}>
          <View style={styles.footerActions}>
            {renderActionButton()}
          </View>
        </View>
      )}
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
  statusSection: { alignItems: "center", paddingVertical: 16 },
  statusBadge: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 16, marginBottom: 16 },
  statusText: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  price: { fontSize: 48, fontFamily: "Inter_700Bold", color: colors.text },
  trackingBanner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(74,158,255,0.1)", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "rgba(74,158,255,0.3)" },
  trackingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.secondary },
  trackingText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.secondary, flex: 1 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 10 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border },
  cardTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 16 },
  clientRow: { flexDirection: "row", alignItems: "center" },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center", marginRight: 16 },
  clientInfo: { flex: 1 },
  clientName: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  clientSub: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted },
  chatCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.primary + "40", flexDirection: "row", alignItems: "center", gap: 16 },
  chatIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center" },
  chatInfo: { flex: 1 },
  chatTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  chatSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  chatLockedCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", gap: 12, opacity: 0.6 },
  chatLockedText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted },
  locationRow: { flexDirection: "row", alignItems: "center" },
  locationText: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular", color: colors.text, lineHeight: 24 },
  issueRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  issueText: { fontSize: 16, fontFamily: "Inter_500Medium", color: colors.text },
  descriptionText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 22, marginTop: 8 },
  reportCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.secondary + "40", flexDirection: "row", alignItems: "center", gap: 16 },
  reportIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(74,158,255,0.1)", alignItems: "center", justifyContent: "center" },
  reportTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  reportSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  footer: { padding: 24, paddingBottom: 32, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background },
  footerActions: { gap: 12 },
  actionButton: { height: 56, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center", flexDirection: "row" },
  actionButtonDisabled: { opacity: 0.5 },
  actionButtonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
