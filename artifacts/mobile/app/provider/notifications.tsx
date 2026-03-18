import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  RefreshControl, ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@workspace/api-client-react";
import { useLanguage } from "@/context/LanguageContext";

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  data?: any;
  createdAt: string;
}

const NOTIF_ICONS: Record<string, string> = {
  dispatch_request: "alert-circle",
  mission_assigned: "check-circle",
  mission_completed: "award",
  mission_cancelled: "x-circle",
  account_approved: "user-check",
  account_rejected: "user-x",
  payment: "dollar-sign",
  no_providers: "wifi-off",
  default: "bell",
};

function timeAgo(dateStr: string, lang: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const min = Math.floor(diff / 60000);
  const hr = Math.floor(diff / 3600000);
  const day = Math.floor(diff / 86400000);
  if (lang === "fr") {
    if (min < 1) return "À l'instant";
    if (min < 60) return `Il y a ${min} min`;
    if (hr < 24) return `Il y a ${hr}h`;
    return `Il y a ${day}j`;
  }
  if (min < 1) return "Just now";
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  return `${day}d ago`;
}

export default function ProviderNotificationsScreen() {
  const { token } = useAuth();
  const { lang } = useLanguage();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch(`${getApiUrl()}/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data) ? data : data.notifications ?? []);
      }
    } catch {}
  }, [token]);

  useEffect(() => {
    fetchNotifications().finally(() => setLoading(false));
  }, [fetchNotifications]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  };

  const markRead = async (id: string) => {
    try {
      await fetch(`${getApiUrl()}/notifications/${id}/read`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch {}
  };

  const handlePress = (notif: Notification) => {
    markRead(notif.id);
    if (notif.data?.missionId) {
      router.push(`/provider/mission/${notif.data.missionId}`);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {lang === "fr" ? "Notifications" : "Notifications"}
        </Text>
        {unreadCount > 0 && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount}</Text>
          </View>
        )}
      </View>

      <FlatList
        data={notifications}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        contentContainerStyle={notifications.length === 0 ? styles.emptyContainer : styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="bell-off" size={48} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>
              {lang === "fr" ? "Aucune notification" : "No notifications"}
            </Text>
            <Text style={styles.emptyDesc}>
              {lang === "fr"
                ? "Vos alertes de missions et mises à jour apparaîtront ici."
                : "Your mission alerts and updates will appear here."}
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const icon = NOTIF_ICONS[item.type] ?? NOTIF_ICONS.default;
          return (
            <TouchableOpacity
              style={[styles.card, !item.isRead && styles.cardUnread]}
              onPress={() => handlePress(item)}
              activeOpacity={0.75}
            >
              <View style={[styles.iconWrap, !item.isRead && styles.iconWrapActive]}>
                <Feather name={icon as any} size={20} color={item.isRead ? colors.textMuted : colors.primary} />
              </View>
              <View style={styles.cardContent}>
                <View style={styles.cardRow}>
                  <Text style={[styles.cardTitle, !item.isRead && styles.cardTitleUnread]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.cardTime}>{timeAgo(item.createdAt, lang)}</Text>
                </View>
                <Text style={styles.cardBody} numberOfLines={2}>{item.body}</Text>
                {!item.isRead && <View style={styles.unreadDot} />}
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10, backgroundColor: colors.surface,
    alignItems: "center", justifyContent: "center",
  },
  headerTitle: { flex: 1, fontSize: 22, fontFamily: "Inter_700Bold", color: colors.text },
  badge: {
    backgroundColor: colors.primary, borderRadius: 12,
    paddingHorizontal: 8, paddingVertical: 3, minWidth: 24, alignItems: "center",
  },
  badgeText: { fontSize: 12, fontFamily: "Inter_700Bold", color: "#FFF" },
  list: { padding: 16, gap: 10, paddingBottom: 40 },
  emptyContainer: { flex: 1 },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40, gap: 12 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center", lineHeight: 20 },
  card: {
    flexDirection: "row", alignItems: "flex-start", gap: 12,
    backgroundColor: colors.surface, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  cardUnread: { borderColor: "rgba(255,107,53,0.4)", backgroundColor: "rgba(255,107,53,0.04)" },
  iconWrap: {
    width: 42, height: 42, borderRadius: 12,
    backgroundColor: colors.background, alignItems: "center", justifyContent: "center",
  },
  iconWrapActive: { backgroundColor: "rgba(255,107,53,0.12)" },
  cardContent: { flex: 1 },
  cardRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  cardTitle: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.textMuted, marginRight: 8 },
  cardTitleUnread: { color: colors.text },
  cardTime: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textMuted },
  cardBody: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 18 },
  unreadDot: {
    position: "absolute", top: 0, right: 0,
    width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary,
  },
});
