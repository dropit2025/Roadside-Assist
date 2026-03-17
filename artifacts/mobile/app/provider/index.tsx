import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl, Switch, Modal, TextInput, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useListRequests, useCreateOffer, customFetch } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";

export default function ProviderDashboard() {
  const [isOnline, setIsOnline] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<string | null>(null);
  const [offerPrice, setOfferPrice] = useState("");
  const [offerEta, setOfferEta] = useState("");
  const [offerMessage, setOfferMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Check if provider profile exists, if not redirect to setup
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ["providerProfile"],
    queryFn: () => customFetch(`/api/providers/profile`, { method: "GET" }),
  });

  useEffect(() => {
    if (!profileLoading && !profile) {
      router.replace("/provider/setup");
    } else if (profile && (profile as any).isOnline !== undefined) {
      setIsOnline((profile as any).isOnline);
    }
  }, [profile, profileLoading]);

  const { data: requests, isLoading, refetch } = useListRequests(
    { status: "offers_open" },
    { query: { refetchInterval: 5000, enabled: !!profile } }
  );

  const toggleOnline = async (value: boolean) => {
    setIsOnline(value);
    try {
      await customFetch(`/api/providers/availability`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOnline: value })
      });
    } catch (e) {
      console.error(e);
      setIsOnline(!value);
    }
  };

  const createOffer = useCreateOffer();

  const handleSendOffer = async () => {
    if (!selectedRequest || !offerPrice || !offerEta) return;
    setSubmitting(true);
    try {
      // POST /api/requests/:requestId/offers
      await customFetch(`/api/requests/${selectedRequest}/offers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          price: Number(offerPrice),
          estimatedArrivalMinutes: Number(offerEta),
          message: offerMessage || undefined,
        })
      });
      setSelectedRequest(null);
      setOfferPrice("");
      setOfferEta("");
      setOfferMessage("");
      refetch();
    } catch (e) {
      console.error(e);
      alert("Failed to send offer");
    } finally {
      setSubmitting(false);
    }
  };

  if (profileLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const activeRequests = requests || [];

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Dashboard</Text>
          <Text style={styles.headerSubtitle}>Find nearby requests</Text>
        </View>
        <View style={styles.onlineToggle}>
          <Text style={[styles.onlineText, isOnline ? styles.onlineTextActive : null]}>
            {isOnline ? "Online" : "Offline"}
          </Text>
          <Switch 
            value={isOnline} 
            onValueChange={toggleOnline} 
            trackColor={{ false: colors.border, true: colors.primary }}
            thumbColor="#FFF"
          />
        </View>
      </View>

      {!isOnline ? (
        <View style={styles.offlineState}>
          <Feather name="moon" size={48} color={colors.textMuted} />
          <Text style={styles.offlineStateText}>You are offline</Text>
          <Text style={styles.offlineStateSubtext}>Go online to start receiving requests.</Text>
        </View>
      ) : (
        <ScrollView 
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} tintColor={colors.primary} />}
        >
          {activeRequests.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="map" size={48} color={colors.textMuted} />
              <Text style={styles.emptyStateText}>No requests nearby</Text>
              <Text style={styles.emptyStateSubtext}>We'll notify you when a request is made in your area.</Text>
            </View>
          ) : (
            activeRequests.map(req => (
              <View key={req.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={styles.cardIconContainer}>
                    <Feather name={getBreakdownIcon(req.breakdownType)} size={24} color={colors.primary} />
                  </View>
                  <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle}>{formatBreakdownType(req.breakdownType)}</Text>
                    <Text style={styles.cardLocation}>{req.address || "Location not provided"}</Text>
                  </View>
                  <Text style={styles.cardTime}>{getTimeAgo(req.createdAt)}</Text>
                </View>
                {req.description && (
                  <Text style={styles.cardDescription} numberOfLines={2}>{req.description}</Text>
                )}
                <View style={styles.cardFooter}>
                  <Text style={styles.offersText}>{req.offersCount} offers sent</Text>
                  <TouchableOpacity 
                    style={styles.sendOfferBtn}
                    onPress={() => setSelectedRequest(req.id)}
                  >
                    <Text style={styles.sendOfferBtnText}>Send Offer</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}

      {/* Offer Modal */}
      <Modal visible={!!selectedRequest} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Send Offer</Text>
              <TouchableOpacity onPress={() => setSelectedRequest(null)}>
                <Feather name="x" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Price ($)</Text>
              <TextInput
                style={styles.input}
                placeholder="150"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={offerPrice}
                onChangeText={setOfferPrice}
              />
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>ETA (Minutes)</Text>
              <TextInput
                style={styles.input}
                placeholder="25"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={offerEta}
                onChangeText={setOfferEta}
              />
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Message (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="I can be there fast..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
                value={offerMessage}
                onChangeText={setOfferMessage}
              />
            </View>
            
            <TouchableOpacity 
              style={[styles.button, (!offerPrice || !offerEta || submitting) ? styles.buttonDisabled : null]}
              onPress={handleSendOffer}
              disabled={!offerPrice || !offerEta || submitting}
            >
              <Text style={styles.buttonText}>{submitting ? "Sending..." : "Send Offer"}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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

function getTimeAgo(dateString: string) {
  const seconds = Math.floor((new Date().getTime() - new Date(dateString).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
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
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
    marginTop: 4,
  },
  onlineToggle: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  onlineText: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: colors.textMuted,
  },
  onlineTextActive: {
    color: colors.primary,
  },
  offlineState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  offlineStateText: {
    color: colors.text,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    marginTop: 16,
  },
  offlineStateSubtext: {
    color: colors.textMuted,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginTop: 8,
    textAlign: "center",
  },
  content: {
    padding: 24,
    gap: 16,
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
    textAlign: "center",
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
    marginBottom: 12,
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
  cardLocation: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
  },
  cardTime: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    color: colors.textMuted,
  },
  cardDescription: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: colors.text,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  offersText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    color: colors.textMuted,
  },
  sendOfferBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  sendOfferBtnText: {
    color: "#FFF",
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    color: colors.text,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    color: colors.textMuted,
  },
  input: {
    height: 56,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: colors.text,
  },
  textArea: {
    height: 100,
    paddingTop: 16,
    textAlignVertical: "top",
  },
  button: {
    height: 56,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    marginBottom: 16,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
