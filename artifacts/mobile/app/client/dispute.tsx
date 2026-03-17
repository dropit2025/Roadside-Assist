import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import t from "@/lib/i18n";

const DISPUTE_TYPES = [
  { id: "quality_issue", label: t.client.dispute.quality_issue, icon: "thumbs-down" },
  { id: "pricing_issue", label: t.client.dispute.pricing_issue, icon: "dollar-sign" },
  { id: "damage", label: t.client.dispute.damage, icon: "alert-octagon" },
  { id: "no_show", label: t.client.dispute.no_show, icon: "user-x" },
  { id: "other", label: t.client.dispute.other, icon: "more-horizontal" },
];

export default function DisputeScreen() {
  const { missionId } = useLocalSearchParams<{ missionId: string }>();
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!type || !description.trim()) { Alert.alert("Champs requis", "Veuillez sélectionner un type et décrire le problème."); return; }
    setSubmitting(true);
    try {
      await customFetch("/api/disputes", { method: "POST", body: JSON.stringify({ missionId, type, description: description.trim() }) });
      Alert.alert("Litige enregistré", t.client.dispute.success, [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert("Erreur", e?.data?.error || "Impossible d'envoyer le litige");
    } finally { setSubmitting(false); }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{t.client.dispute.title}</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.warningBanner}>
          <Feather name="alert-triangle" size={16} color={colors.status.pending} />
          <Text style={styles.warningText}>Merci de signaler tout problème. Notre équipe examinera votre litige sous 24h.</Text>
        </View>

        <Text style={styles.label}>{t.client.dispute.type}</Text>
        <View style={styles.typesGrid}>
          {DISPUTE_TYPES.map(dt => (
            <TouchableOpacity
              key={dt.id}
              style={[styles.typeCard, type === dt.id && styles.typeCardSelected]}
              onPress={() => setType(dt.id)}
            >
              <Feather name={dt.icon as any} size={22} color={type === dt.id ? colors.primary : colors.textMuted} />
              <Text style={[styles.typeCardLabel, type === dt.id && styles.typeCardLabelSelected]}>{dt.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>{t.client.dispute.description}</Text>
        <TextInput
          style={styles.textArea}
          value={description}
          onChangeText={setDescription}
          placeholder={t.client.dispute.descriptionPlaceholder}
          placeholderTextColor={colors.textMuted}
          multiline numberOfLines={6}
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[styles.submitButton, (!type || !description.trim() || submitting) && { opacity: 0.5 }]}
          onPress={handleSubmit}
          disabled={!type || !description.trim() || submitting}
        >
          {submitting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitButtonText}>{t.client.dispute.submit}</Text>}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn: { padding: 8 },
  title: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.text },
  content: { padding: 24 },
  warningBanner: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "rgba(251,191,36,0.08)", borderRadius: 12, padding: 14, marginBottom: 24, borderWidth: 1, borderColor: "rgba(251,191,36,0.2)" },
  warningText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: colors.status.pending, lineHeight: 20 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted, marginBottom: 12 },
  typesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 24 },
  typeCard: { flexBasis: "47%", backgroundColor: colors.surface, borderRadius: 12, padding: 16, alignItems: "center", borderWidth: 2, borderColor: colors.border, gap: 8 },
  typeCardSelected: { borderColor: colors.primary, backgroundColor: "rgba(255,107,53,0.08)" },
  typeCardLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted, textAlign: "center" },
  typeCardLabelSelected: { color: colors.primary },
  textArea: { backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text, minHeight: 130, marginBottom: 24 },
  submitButton: { height: 56, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  submitButtonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
