import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Animated, TouchableOpacity, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

type RequestStatus =
  | "submitted"
  | "dispatching"
  | "offer_selected"
  | "no_providers_found"
  | "cancelled"
  | "expired";

const STATUS_MESSAGES: Record<string, { title: string; subtitle: string; color: string }> = {
  submitted: {
    title: "Analyse de votre demande...",
    subtitle: "Nous évaluons les prestataires proches de vous.",
    color: colors.secondary,
  },
  dispatching: {
    title: "Recherche en cours...",
    subtitle: "Nous cherchons le dépanneur le plus proche et disponible.",
    color: colors.primary,
  },
  offer_selected: {
    title: "Dépanneur trouvé !",
    subtitle: "Un prestataire a accepté votre demande.",
    color: colors.status.completed,
  },
  no_providers_found: {
    title: "Aucun dépanneur disponible",
    subtitle: "Il n'y a pas de prestataire dans votre zone pour le moment.",
    color: colors.status.rejected,
  },
  cancelled: {
    title: "Demande annulée",
    subtitle: "Votre demande a été annulée.",
    color: colors.textMuted,
  },
};

export default function WaitingScreen() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringAnim = useRef(new Animated.Value(0)).current;
  const [cancelled, setCancelled] = useState(false);

  const { data: request } = useQuery<any>({
    queryKey: ["request", requestId],
    queryFn: () => customFetch(`/api/requests/${requestId}`),
    refetchInterval: 2000,
    enabled: !!requestId && !cancelled,
  });

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    const ring = Animated.loop(
      Animated.sequence([
        Animated.timing(ringAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(ringAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    pulse.start();
    ring.start();
    return () => { pulse.stop(); ring.stop(); };
  }, []);

  useEffect(() => {
    if (!request) return;
    if (request.status === "offer_selected" && request.missionId) {
      setTimeout(() => {
        router.replace(`/client/mission/${request.missionId}`);
      }, 1200);
    }
  }, [request]);

  const status: RequestStatus = request?.status ?? "submitted";
  const info = STATUS_MESSAGES[status] ?? STATUS_MESSAGES["submitted"]!;

  const ringScale = ringAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 2] });
  const ringOpacity = ringAnim.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.5, 0.1, 0] });

  const handleCancel = () => {
    Alert.alert("Annuler la demande ?", "Voulez-vous vraiment annuler cette demande d'assistance ?", [
      { text: "Non", style: "cancel" },
      {
        text: "Oui, annuler",
        style: "destructive",
        onPress: async () => {
          try {
            await customFetch(`/api/requests/${requestId}`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) });
            setCancelled(true);
            router.replace("/client");
          } catch {
            Alert.alert("Erreur", "Impossible d'annuler la demande.");
          }
        },
      },
    ]);
  };

  const handleRetry = async () => {
    try {
      await customFetch(`/api/requests/${requestId}/retry`, { method: "POST" });
    } catch {
      Alert.alert("Erreur", "Impossible de relancer la recherche.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Animated.View
            style={[styles.ring, { transform: [{ scale: ringScale }], opacity: ringOpacity, borderColor: info.color }]}
          />
          <Animated.View style={[styles.iconCircle, { transform: [{ scale: pulseAnim }], backgroundColor: `${info.color}18`, borderColor: info.color }]}>
            <Feather
              name={status === "offer_selected" ? "check-circle" : status === "no_providers_found" ? "alert-circle" : "radio"}
              size={52}
              color={info.color}
            />
          </Animated.View>
        </View>

        <Text style={[styles.title, { color: info.color }]}>{info.title}</Text>
        <Text style={styles.subtitle}>{info.subtitle}</Text>

        {(status === "submitted" || status === "dispatching") && (
          <View style={styles.stepsContainer}>
            {[
              { label: "Analyse de la panne", done: true },
              { label: "Localisation des prestataires", done: status === "dispatching" },
              { label: "Attribution automatique", done: false },
            ].map((step, i) => (
              <View key={i} style={styles.stepRow}>
                <View style={[styles.stepDot, step.done && styles.stepDotDone]}>
                  {step.done && <Feather name="check" size={10} color="#FFF" />}
                </View>
                <Text style={[styles.stepLabel, step.done && styles.stepLabelDone]}>{step.label}</Text>
              </View>
            ))}
          </View>
        )}

        {status === "no_providers_found" && (
          <TouchableOpacity style={styles.retryButton} onPress={handleRetry}>
            <Feather name="refresh-cw" size={18} color="#FFF" />
            <Text style={styles.retryButtonText}>Relancer la recherche</Text>
          </TouchableOpacity>
        )}
      </View>

      {(status === "submitted" || status === "dispatching") && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
            <Text style={styles.cancelButtonText}>Annuler la demande</Text>
          </TouchableOpacity>
        </View>
      )}

      {status !== "submitted" && status !== "dispatching" && status !== "offer_selected" && (
        <View style={styles.footer}>
          <TouchableOpacity style={styles.homeButton} onPress={() => router.replace("/client")}>
            <Text style={styles.homeButtonText}>Retour à l'accueil</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  iconContainer: { position: "relative", alignItems: "center", justifyContent: "center", marginBottom: 40, width: 160, height: 160 },
  ring: { position: "absolute", width: 140, height: 140, borderRadius: 70, borderWidth: 2 },
  iconCircle: { width: 120, height: 120, borderRadius: 60, alignItems: "center", justifyContent: "center", borderWidth: 2 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", textAlign: "center", marginBottom: 12 },
  subtitle: { fontSize: 16, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center", lineHeight: 26, marginBottom: 40, paddingHorizontal: 16 },
  stepsContainer: { width: "100%", backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border, gap: 16 },
  stepRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  stepDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  stepDotDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  stepLabel: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted },
  stepLabelDone: { color: colors.text, fontFamily: "Inter_500Medium" },
  retryButton: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.primary, paddingHorizontal: 28, paddingVertical: 14, borderRadius: 12, marginTop: 16 },
  retryButtonText: { color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 15 },
  footer: { padding: 24, paddingBottom: 32, borderTopWidth: 1, borderTopColor: colors.border },
  cancelButton: { height: 52, borderRadius: 12, borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  cancelButtonText: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.textMuted },
  homeButton: { height: 52, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  homeButtonText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: "#FFF" },
});
