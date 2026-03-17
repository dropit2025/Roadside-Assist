import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  RefreshControl, Switch, Modal, Animated, Vibration, ActivityIndicator, Alert
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Location from "expo-location";
import { getAuthToken } from "@workspace/api-client-react";
import { useLanguage } from "@/context/LanguageContext";
import ProviderBadges from "@/components/ProviderBadges";
import LanguageSwitcher from "@/components/LanguageSwitcher";

interface DispatchRequest {
  requestId: string;
  request: {
    breakdownType: string;
    description?: string;
    address?: string;
    lat: number;
    lng: number;
  };
  priceHT: number;
  priceTTC: number;
  distanceKm: number;
  estimatedArrivalMinutes: number;
  timeoutSeconds: number;
}

const BREAKDOWN_ICONS: Record<string, string> = {
  towing: "truck",
  flat_tire: "alert-circle",
  battery: "zap",
  fuel: "droplet",
  lockout: "lock",
  other: "tool",
};

export default function ProviderDashboard() {
  const { t } = useLanguage();
  const [isOnline, setIsOnline] = useState(false);
  const [dispatchRequest, setDispatchRequest] = useState<DispatchRequest | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(10);
  const [responding, setResponding] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const countdownRef = useRef<NodeJS.Timeout | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const queryClient = useQueryClient();
  const locationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const { data: profile, isLoading: profileLoading } = useQuery<any>({
    queryKey: ["providerProfile"],
    queryFn: () => customFetch("/api/providers/profile"),
  });

  const { data: activeMissions, refetch: refetchMissions } = useQuery<any[]>({
    queryKey: ["providerMissions"],
    queryFn: () => customFetch("/api/missions"),
    refetchInterval: 10000,
    enabled: !!profile,
  });

  const { data: stats } = useQuery<any>({
    queryKey: ["providerStats"],
    queryFn: () => customFetch("/api/providers/stats"),
    enabled: !!profile,
  });

  useEffect(() => {
    if (!profileLoading && !profile) {
      router.replace("/provider/setup");
    } else if (profile?.isOnline !== undefined) {
      setIsOnline(profile.isOnline);
    }
  }, [profile, profileLoading]);

  useEffect(() => {
    if (!profile) return;
    const token = getAuthToken();
    if (!token) return;

    const apiBase = process.env["EXPO_PUBLIC_API_URL"] || "";
    const wsBase = apiBase.replace(/^http/, "ws").replace(/^https/, "wss");
    const wsUrl = `${wsBase}/ws?token=${token}`;

    const connect = () => {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.type === "dispatch_request") {
            handleIncomingDispatch(msg as DispatchRequest);
          } else if (msg.type === "dispatch_timeout") {
            clearDispatch();
          } else if (msg.type === "mission_created") {
            queryClient.invalidateQueries({ queryKey: ["providerMissions"] });
          }
        } catch {}
      };

      ws.onclose = () => {
        setTimeout(connect, 3000);
      };
    };

    connect();

    return () => {
      wsRef.current?.close();
      if (timerRef.current) clearTimeout(timerRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [profile]);

  useEffect(() => {
    if (!isOnline) {
      if (locationIntervalRef.current) clearInterval(locationIntervalRef.current);
      return;
    }
    const startLocationSharing = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const sendLocation = async () => {
        try {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          await customFetch("/api/providers/location", {
            method: "PATCH",
            body: JSON.stringify({ lat: loc.coords.latitude, lng: loc.coords.longitude }),
          });
        } catch {}
      };
      sendLocation();
      locationIntervalRef.current = setInterval(sendLocation, 10000);
    };
    startLocationSharing();
    return () => { if (locationIntervalRef.current) clearInterval(locationIntervalRef.current); };
  }, [isOnline]);

  const handleIncomingDispatch = useCallback((data: DispatchRequest) => {
    Vibration.vibrate([0, 400, 200, 400]);
    setDispatchRequest(data);
    setTimeRemaining(data.timeoutSeconds);
    setResponding(false);

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 400, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
      ])
    ).start();

    countdownRef.current = setInterval(() => {
      setTimeRemaining(t => {
        if (t <= 1) {
          clearDispatch();
          return 0;
        }
        return t - 1;
      });
    }, 1000);

    timerRef.current = setTimeout(clearDispatch, data.timeoutSeconds * 1000);
  }, []);

  const clearDispatch = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (countdownRef.current) clearInterval(countdownRef.current);
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
    setDispatchRequest(null);
    setTimeRemaining(10);
  }, []);

  const respondToDispatch = async (accept: boolean) => {
    if (!dispatchRequest || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    setResponding(true);
    wsRef.current.send(JSON.stringify({
      type: accept ? "dispatch_accept" : "dispatch_reject",
      requestId: dispatchRequest.requestId,
    }));
    clearDispatch();
    if (accept) {
      queryClient.invalidateQueries({ queryKey: ["providerMissions"] });
    }
  };

  const toggleOnline = async (value: boolean) => {
    setIsOnline(value);
    try {
      await customFetch("/api/providers/availability", {
        method: "PATCH",
        body: JSON.stringify({ isOnline: value }),
      });
    } catch {
      setIsOnline(!value);
    }
  };

  if (profileLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const activeMissionsList = (activeMissions ?? []).filter((m: any) =>
    ["awaiting_provider_acceptance", "accepted", "en_route", "on_site"].includes(m.status)
  );

  const timerColor = timeRemaining <= 4 ? colors.status.rejected : timeRemaining <= 7 ? colors.status.pending : colors.primary;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{t.provider.dashboard}</Text>
          <Text style={[styles.headerSubtitle, isOnline && { color: colors.status.completed }]}>
            {isOnline ? `● ${t.provider.online}` : `○ ${t.provider.offline}`}
          </Text>
        </View>
        <View style={styles.headerRight}>
          <LanguageSwitcher />
          <Switch
            value={isOnline}
            onValueChange={toggleOnline}
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFF"
          />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refetchMissions} tintColor={colors.primary} />}
      >
        {/* Stats row */}
        {stats && (
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalMissions}</Text>
              <Text style={styles.statLabel}>{t.provider.stats.missions}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.rating?.toFixed(1) ?? "–"}</Text>
              <Text style={styles.statLabel}>{t.provider.stats.rating}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{Math.round((stats.acceptanceRate ?? 1) * 100)}%</Text>
              <Text style={styles.statLabel}>{t.provider.stats.acceptance}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalEarnings?.toFixed(0)} €</Text>
              <Text style={styles.statLabel}>{t.provider.stats.earnings}</Text>
            </View>
          </View>
        )}

        {/* Provider badges */}
        {profile?.badges && profile.badges.length > 0 && (
          <View style={styles.badgesCard}>
            <Text style={styles.sectionTitle}>Badges</Text>
            <ProviderBadges badges={profile.badges} />
          </View>
        )}

        {/* Active missions */}
        {activeMissionsList.length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>{t.provider.missions}</Text>
            {activeMissionsList.map((m: any) => (
              <TouchableOpacity
                key={m.id}
                style={styles.missionCard}
                onPress={() => router.push(`/provider/mission/${m.id}`)}
              >
                <View style={[styles.missionStatus, { backgroundColor: (colors.status[m.status as keyof typeof colors.status] || colors.primary) + "20" }]}>
                  <Text style={[styles.missionStatusText, { color: colors.status[m.status as keyof typeof colors.status] || colors.primary }]}>
                    {t.mission.status[m.status as keyof typeof t.mission.status] || m.status}
                  </Text>
                </View>
                <View style={styles.missionInfo}>
                  <Text style={styles.missionAddress} numberOfLines={1}>{m.request?.address || "Adresse non disponible"}</Text>
                  <Text style={styles.missionPrice}>{m.priceHT?.toFixed(2)} € HT</Text>
                </View>
                <Feather name="chevron-right" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {!isOnline && (
          <View style={styles.offlineState}>
            <Feather name="moon" size={48} color={colors.textMuted} />
            <Text style={styles.offlineStateText}>{t.provider.offline}</Text>
            <Text style={styles.offlineStateSubtext}>{t.provider.noRequestsSubtitle}</Text>
          </View>
        )}

        {isOnline && activeMissionsList.length === 0 && (
          <View style={styles.waitingCard}>
            <Feather name="radio" size={32} color={colors.primary} />
            <Text style={styles.waitingTitle}>{t.provider.waitingMissions}</Text>
            <Text style={styles.waitingSubtitle}>{t.provider.noRequestsSubtitle}</Text>
          </View>
        )}
      </ScrollView>

      {/* Dispatch incoming modal */}
      <Modal visible={!!dispatchRequest} transparent animationType="slide">
        <View style={styles.dispatchOverlay}>
          <View style={styles.dispatchCard}>
            <Animated.View style={[styles.dispatchIconContainer, { transform: [{ scale: pulseAnim }] }]}>
              <Feather
                name={BREAKDOWN_ICONS[dispatchRequest?.request.breakdownType ?? "other"] as any}
                size={36}
                color={colors.primary}
              />
            </Animated.View>

            <Text style={styles.dispatchTitle}>{t.dispatch.newMission}</Text>

            <View style={[styles.timerBadge, { borderColor: timerColor }]}>
              <Text style={[styles.timerText, { color: timerColor }]}>{timeRemaining}s</Text>
            </View>

            <View style={styles.dispatchDetails}>
              <View style={styles.dispatchDetailRow}>
                <Feather name="map-pin" size={16} color={colors.textMuted} />
                <Text style={styles.dispatchDetailText} numberOfLines={2}>{dispatchRequest?.request.address || "Localisation en cours..."}</Text>
              </View>
              <View style={styles.dispatchDetailRow}>
                <Feather name="navigation" size={16} color={colors.textMuted} />
                <Text style={styles.dispatchDetailText}>{dispatchRequest?.distanceKm} km • {dispatchRequest?.estimatedArrivalMinutes} min</Text>
              </View>
              <View style={styles.dispatchDetailRow}>
                <Feather name={BREAKDOWN_ICONS[dispatchRequest?.request.breakdownType ?? "other"] as any} size={16} color={colors.textMuted} />
                <Text style={styles.dispatchDetailText}>{t.client.breakdown[dispatchRequest?.request.breakdownType as keyof typeof t.client.breakdown] || dispatchRequest?.request.breakdownType}</Text>
              </View>
            </View>

            <View style={styles.priceDisplay}>
              <View style={styles.priceItem}>
                <Text style={styles.priceLabel}>{t.dispatch.yourPriceHT}</Text>
                <Text style={styles.priceValue}>{dispatchRequest?.priceHT?.toFixed(2)} €</Text>
              </View>
              <View style={styles.priceDivider} />
              <View style={styles.priceItem}>
                <Text style={styles.priceLabel}>{t.dispatch.clientPriceTTC}</Text>
                <Text style={[styles.priceValue, { color: colors.textMuted, fontSize: 14 }]}>{dispatchRequest?.priceTTC?.toFixed(2)} €</Text>
              </View>
            </View>

            <View style={styles.dispatchActions}>
              <TouchableOpacity
                style={[styles.dispatchBtn, styles.rejectBtn]}
                onPress={() => respondToDispatch(false)}
                disabled={responding}
              >
                <Feather name="x" size={20} color={colors.status.rejected} />
                <Text style={[styles.dispatchBtnText, { color: colors.status.rejected }]}>{t.dispatch.reject}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.dispatchBtn, styles.acceptBtn, responding && { opacity: 0.6 }]}
                onPress={() => respondToDispatch(true)}
                disabled={responding}
              >
                <Feather name="check" size={20} color="#FFF" />
                <Text style={[styles.dispatchBtnText, { color: "#FFF" }]}>{t.dispatch.accept}</Text>
              </TouchableOpacity>
            </View>

            {dispatchRequest?.request.description && (
              <Text style={styles.dispatchNote} numberOfLines={2}>Note : {dispatchRequest.request.description}</Text>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 24, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 12 },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.text },
  headerSubtitle: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted, marginTop: 4 },
  content: { padding: 24, gap: 20 },
  statsRow: { flexDirection: "row", gap: 10 },
  statCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 12, padding: 14, alignItems: "center", borderWidth: 1, borderColor: colors.border },
  statValue: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 4 },
  statLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textMuted },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 12 },
  badgesCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  missionCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 10 },
  missionStatus: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, marginRight: 12 },
  missionStatusText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  missionInfo: { flex: 1 },
  missionAddress: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.text, marginBottom: 4 },
  missionPrice: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted },
  offlineState: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border },
  offlineStateText: { color: colors.text, fontSize: 18, fontFamily: "Inter_600SemiBold", marginTop: 16 },
  offlineStateSubtext: { color: colors.textMuted, fontSize: 14, fontFamily: "Inter_400Regular", marginTop: 8, textAlign: "center" },
  waitingCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 32, alignItems: "center", borderWidth: 1, borderColor: colors.border, gap: 12 },
  waitingTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text },
  waitingSubtitle: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center" },
  dispatchOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.75)", justifyContent: "flex-end" },
  dispatchCard: { backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 28, gap: 20, alignItems: "center" },
  dispatchIconContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(255,107,53,0.12)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.primary },
  dispatchTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.text },
  timerBadge: { paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20, borderWidth: 2 },
  timerText: { fontSize: 22, fontFamily: "Inter_700Bold" },
  dispatchDetails: { width: "100%", backgroundColor: colors.background, borderRadius: 16, padding: 16, gap: 12 },
  dispatchDetailRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  dispatchDetailText: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.text, flex: 1 },
  priceDisplay: { width: "100%", flexDirection: "row", backgroundColor: "rgba(255,107,53,0.06)", borderRadius: 14, padding: 16, borderWidth: 1, borderColor: "rgba(255,107,53,0.2)" },
  priceItem: { flex: 1, alignItems: "center" },
  priceLabel: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textMuted, marginBottom: 6 },
  priceValue: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.primary },
  priceDivider: { width: 1, backgroundColor: colors.border, marginHorizontal: 12 },
  dispatchActions: { flexDirection: "row", width: "100%", gap: 14 },
  dispatchBtn: { flex: 1, height: 56, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  rejectBtn: { borderWidth: 2, borderColor: colors.status.rejected, backgroundColor: "rgba(239,68,68,0.05)" },
  acceptBtn: { backgroundColor: colors.primary },
  dispatchBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
  dispatchNote: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center", paddingHorizontal: 8 },
});
