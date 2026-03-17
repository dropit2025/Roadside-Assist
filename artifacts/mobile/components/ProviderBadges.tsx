import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import t from "@/lib/i18n";

type Badge = "verified" | "top_rated" | "fast_responder" | "expert_electric" | "expert_heavy" | "hundred_missions" | "new";

interface BadgeConfig {
  icon: string;
  color: string;
  bg: string;
}

const BADGE_CONFIG: Record<Badge, BadgeConfig> = {
  verified: { icon: "check-circle", color: "#4A9EFF", bg: "rgba(74,158,255,0.1)" },
  top_rated: { icon: "star", color: "#FBBF24", bg: "rgba(251,191,36,0.1)" },
  fast_responder: { icon: "zap", color: "#10B981", bg: "rgba(16,185,129,0.1)" },
  expert_electric: { icon: "battery-charging", color: "#8B5CF6", bg: "rgba(139,92,246,0.1)" },
  expert_heavy: { icon: "truck", color: "#F97316", bg: "rgba(249,115,22,0.1)" },
  hundred_missions: { icon: "award", color: "#EC4899", bg: "rgba(236,72,153,0.1)" },
  new: { icon: "user-plus", color: "#6B7280", bg: "rgba(107,114,128,0.1)" },
};

interface ProviderBadgesProps {
  badges: string[];
  compact?: boolean;
}

export default function ProviderBadges({ badges, compact = false }: ProviderBadgesProps) {
  if (!badges || badges.length === 0) return null;

  return (
    <View style={styles.container}>
      {badges.map(badge => {
        const config = BADGE_CONFIG[badge as Badge] || BADGE_CONFIG.new;
        const label = t.provider.badges[badge as Badge] || badge;
        if (compact) {
          return (
            <View key={badge} style={[styles.badgeCompact, { backgroundColor: config.bg }]}>
              <Feather name={config.icon as any} size={12} color={config.color} />
            </View>
          );
        }
        return (
          <View key={badge} style={[styles.badge, { backgroundColor: config.bg }]}>
            <Feather name={config.icon as any} size={14} color={config.color} />
            <Text style={[styles.badgeLabel, { color: config.color }]}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20 },
  badgeLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  badgeCompact: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
});
