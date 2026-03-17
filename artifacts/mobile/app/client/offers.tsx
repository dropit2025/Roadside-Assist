import React, { useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useGetRequest, useListOffers, customFetch } from "@workspace/api-client-react";

export default function OffersScreen() {
  const { requestId } = useLocalSearchParams();
  
  const { data: request, isLoading: requestLoading } = useGetRequest(requestId as string, {
    query: { refetchInterval: 5000, enabled: !!requestId }
  });

  const { data: offers, isLoading: offersLoading } = useListOffers(requestId as string, {
    query: { refetchInterval: 5000, enabled: !!requestId }
  });

  const handleBack = () => {
    router.replace("/client");
  };

  const acceptOffer = async (offerId: string) => {
    try {
      // Endpoint is POST /api/requests/:requestId/offers/:offerId/accept
      const res = await customFetch(`/api/requests/${requestId}/offers/${offerId}/accept`, {
        method: "POST"
      });
      // Navigate to mission screen with the mission id that was just created
      if (res && typeof res === 'object' && 'id' in res) {
        router.replace(`/client/mission/${res.id}`);
      } else {
        router.replace("/client");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to accept offer");
    }
  };

  if (requestLoading || offersLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Received Offers</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.pulseContainer}>
          <View style={styles.pulseIcon}>
            <Feather name="radio" size={32} color={colors.secondary} />
          </View>
          <Text style={styles.pulseText}>Searching for nearby providers...</Text>
        </View>

        {!offers || offers.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="inbox" size={48} color={colors.textMuted} />
            <Text style={styles.emptyStateText}>No offers yet</Text>
            <Text style={styles.emptyStateSubtext}>Providers have been notified and are reviewing your request.</Text>
          </View>
        ) : (
          <View style={styles.offersList}>
            {offers.map(offer => (
              <View key={offer.id} style={styles.offerCard}>
                <View style={styles.offerHeader}>
                  <View style={styles.providerInfo}>
                    <View style={styles.avatar}>
                      <Feather name="truck" size={20} color={colors.text} />
                    </View>
                    <View>
                      <Text style={styles.providerName}>{offer.provider?.companyName || "Service Provider"}</Text>
                      <View style={styles.ratingRow}>
                        <Feather name="star" size={14} color="#FBBF24" />
                        <Text style={styles.ratingText}>{offer.provider?.rating?.toFixed(1) || "5.0"}</Text>
                        <Text style={styles.ratingCount}>({offer.provider?.totalMissions || 0} missions)</Text>
                      </View>
                    </View>
                  </View>
                  <Text style={styles.price}>${offer.price}</Text>
                </View>

                <View style={styles.offerDetails}>
                  <View style={styles.detailRow}>
                    <Feather name="clock" size={16} color={colors.textMuted} />
                    <Text style={styles.detailText}>{offer.estimatedArrivalMinutes} mins away</Text>
                  </View>
                  {offer.message && (
                    <View style={styles.messageRow}>
                      <Feather name="message-square" size={16} color={colors.textMuted} />
                      <Text style={styles.messageText}>{offer.message}</Text>
                    </View>
                  )}
                </View>

                <TouchableOpacity 
                  style={styles.acceptButton}
                  onPress={() => acceptOffer(offer.id)}
                >
                  <Text style={styles.acceptButtonText}>Accept Offer</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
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
  },
  pulseContainer: {
    alignItems: "center",
    marginBottom: 32,
    backgroundColor: "rgba(74, 158, 255, 0.05)",
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(74, 158, 255, 0.2)",
  },
  pulseIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(74, 158, 255, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  pulseText: {
    color: colors.secondary,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
  },
  emptyStateText: {
    color: colors.text,
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
    marginTop: 16,
  },
  emptyStateSubtext: {
    color: colors.textMuted,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 8,
    lineHeight: 20,
  },
  offersList: {
    gap: 16,
  },
  offerCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  offerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  providerInfo: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  providerName: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
    marginBottom: 4,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    color: "#FBBF24",
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  ratingCount: {
    color: colors.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  price: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    color: colors.primary,
  },
  offerDetails: {
    gap: 8,
    marginBottom: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailText: {
    color: colors.text,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  messageRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    padding: 12,
    borderRadius: 8,
  },
  messageText: {
    flex: 1,
    color: colors.textMuted,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 20,
  },
  acceptButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  acceptButtonText: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
