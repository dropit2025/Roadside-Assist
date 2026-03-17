import React from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";

export default function ProviderNotificationsScreen() {
  const notifications = [
    { id: "1", title: "New Request Nearby", body: "A driver needs towing in Downtown area.", isRead: false, time: "5m ago" },
    { id: "2", title: "Offer Accepted", body: "Your offer for $150 was accepted. Time to roll!", isRead: false, time: "1h ago" },
  ];

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.card, !item.isRead && styles.cardUnread]}>
      <View style={styles.iconContainer}>
        <Feather name="bell" size={24} color={item.isRead ? colors.textMuted : colors.primary} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.body}>{item.body}</Text>
        <Text style={styles.time}>{item.time}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Alerts</Text>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    padding: 24,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: colors.text,
  },
  list: {
    padding: 24,
    paddingTop: 0,
    gap: 12,
  },
  card: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardUnread: {
    borderColor: "rgba(255, 107, 53, 0.5)",
    backgroundColor: "rgba(255, 107, 53, 0.05)",
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: colors.text,
    marginBottom: 4,
  },
  body: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
    marginBottom: 8,
    lineHeight: 20,
  },
  time: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
  },
});
