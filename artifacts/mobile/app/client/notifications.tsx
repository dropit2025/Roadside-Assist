import React from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useLanguage } from "@/context/LanguageContext";
import { useQuery } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";

export default function NotificationsScreen() {
  const { t } = useLanguage();

  const { data: notifications = [] } = useQuery<any[]>({
    queryKey: ["notifications"],
    queryFn: () => customFetch("/api/notifications"),
    refetchInterval: 15000,
  });

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.card, !item.isRead && styles.cardUnread]}>
      <View style={styles.iconContainer}>
        <Feather name="bell" size={24} color={item.isRead ? colors.textMuted : colors.primary} />
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.body}>{item.body}</Text>
        <Text style={styles.time}>{new Date(item.createdAt).toLocaleDateString()}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{t.notifications.title}</Text>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={notifications.length === 0 ? styles.emptyContainer : styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="bell-off" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>{t.notifications.empty}</Text>
            <Text style={styles.emptySubtext}>{t.notifications.emptySubtitle}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: 24, paddingBottom: 16 },
  headerTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.text },
  list: { padding: 24, paddingTop: 0, gap: 12 },
  emptyContainer: { flex: 1 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 60 },
  emptyText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginTop: 16 },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, marginTop: 8, textAlign: "center" },
  card: { flexDirection: "row", backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  cardUnread: { borderColor: "rgba(74,158,255,0.5)", backgroundColor: "rgba(74,158,255,0.05)" },
  iconContainer: { width: 48, height: 48, borderRadius: 24, backgroundColor: "rgba(255,255,255,0.05)", alignItems: "center", justifyContent: "center", marginRight: 16 },
  cardContent: { flex: 1 },
  title: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  body: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, marginBottom: 8, lineHeight: 20 },
  time: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted },
});
