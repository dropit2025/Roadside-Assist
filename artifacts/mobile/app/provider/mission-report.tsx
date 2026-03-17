import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import t from "@/lib/i18n";

export default function MissionReportScreen() {
  const { missionId } = useLocalSearchParams<{ missionId: string }>();
  const [serviceDescription, setServiceDescription] = useState("");
  const [laborCost, setLaborCost] = useState("");
  const [partsCost, setPartsCost] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const total = (parseFloat(laborCost || "0") + parseFloat(partsCost || "0")).toFixed(2);

  const handleSubmit = async () => {
    if (!serviceDescription.trim()) { Alert.alert("Requis", "Veuillez décrire les travaux effectués."); return; }
    setSubmitting(true);
    try {
      await customFetch(`/api/missions/${missionId}/report`, {
        method: "POST",
        body: JSON.stringify({
          serviceDescription: serviceDescription.trim(),
          laborCost: parseFloat(laborCost || "0"),
          partsCost: parseFloat(partsCost || "0"),
        }),
      });
      Alert.alert("Rapport envoyé", t.provider.report.success, [{ text: "OK", onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert("Erreur", e?.data?.error || "Impossible d'envoyer le rapport");
    } finally { setSubmitting(false); }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>{t.provider.report.title}</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.label}>{t.provider.report.serviceDesc}</Text>
          <TextInput
            style={styles.textArea}
            value={serviceDescription}
            onChangeText={setServiceDescription}
            placeholder={t.provider.report.serviceDescPlaceholder}
            placeholderTextColor={colors.textMuted}
            multiline numberOfLines={5}
            textAlignVertical="top"
          />
        </View>

        <View style={styles.costsSection}>
          <Text style={styles.sectionTitle}>Coûts</Text>
          <View style={styles.costRow}>
            <View style={styles.costInput}>
              <Text style={styles.label}>{t.provider.report.laborCost}</Text>
              <TextInput
                style={styles.input}
                value={laborCost}
                onChangeText={setLaborCost}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
              />
            </View>
            <View style={styles.costInput}>
              <Text style={styles.label}>{t.provider.report.partsCost}</Text>
              <TextInput
                style={styles.input}
                value={partsCost}
                onChangeText={setPartsCost}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
              />
            </View>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>{t.provider.report.total}</Text>
            <Text style={styles.totalValue}>{total} €</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, (!serviceDescription.trim() || submitting) && { opacity: 0.5 }]}
          onPress={handleSubmit}
          disabled={!serviceDescription.trim() || submitting}
        >
          {submitting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitButtonText}>{t.provider.report.submit}</Text>}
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
  content: { padding: 24, gap: 24 },
  section: {},
  label: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted, marginBottom: 8 },
  textArea: { backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 16, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text, minHeight: 120 },
  costsSection: { backgroundColor: colors.surface, borderRadius: 16, padding: 20, borderWidth: 1, borderColor: colors.border },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 16 },
  costRow: { flexDirection: "row", gap: 12 },
  costInput: { flex: 1 },
  input: { height: 50, backgroundColor: colors.background, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.border },
  totalLabel: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text },
  totalValue: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.primary },
  submitButton: { height: 56, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  submitButtonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
