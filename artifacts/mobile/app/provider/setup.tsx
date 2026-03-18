import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity, ScrollView,
  Switch, KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";

const SERVICES = [
  { value: "towing", label: "Remorquage", icon: "truck" as const },
  { value: "flat_tire", label: "Crevaison", icon: "disc" as const },
  { value: "battery", label: "Batterie", icon: "zap" as const },
  { value: "fuel", label: "Carburant", icon: "droplet" as const },
  { value: "lockout", label: "Ouverture", icon: "key" as const },
  { value: "other", label: "Autre", icon: "tool" as const },
];

const STEPS = ["Entreprise", "Zone", "Services", "Résumé"];

export default function ProviderSetupScreen() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const [phone, setPhone] = useState("");
  const [siret, setSiret] = useState("");
  const [address, setAddress] = useState("");
  const [serviceRadius, setServiceRadius] = useState("50");
  const [alertRadius, setAlertRadius] = useState("20");
  const [geofenceEnabled, setGeofenceEnabled] = useState(true);
  const [selectedServices, setSelectedServices] = useState<string[]>([
    "towing", "flat_tire", "battery", "fuel", "lockout",
  ]);

  const toggleService = (val: string) => {
    setSelectedServices((prev) =>
      prev.includes(val) ? prev.filter((s) => s !== val) : [...prev, val],
    );
  };

  const canNext = () => {
    if (step === 0) return !!(companyName.trim() && phone.trim() && address.trim());
    if (step === 1) return Number(serviceRadius) > 0 && Number(alertRadius) > 0;
    if (step === 2) return selectedServices.length > 0;
    return true;
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = {
        companyName: companyName.trim(),
        phone: phone.trim(),
        siret: siret.trim() || undefined,
        address: address.trim(),
        serviceRadius: Number(serviceRadius),
        alertRadius: Number(alertRadius),
        geofenceEnabled,
        services: selectedServices,
      };
      try {
        await customFetch("/api/providers/profile", { method: "POST", body: JSON.stringify(payload) });
      } catch {
        await customFetch("/api/providers/profile", { method: "PATCH", body: JSON.stringify(payload) });
      }
      router.replace("/provider/documents");
    } catch (e: any) {
      Alert.alert("Erreur", e?.data?.error || "Impossible de sauvegarder le profil");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.progressBar}>
        {STEPS.map((s, i) => (
          <View key={s} style={styles.progressStep}>
            <View style={[styles.progressDot, i <= step && styles.progressDotActive]}>
              {i < step ? (
                <Feather name="check" size={12} color="#FFF" />
              ) : (
                <Text style={[styles.progressNum, i <= step && styles.progressNumActive]}>
                  {i + 1}
                </Text>
              )}
            </View>
            <Text style={[styles.progressLabel, i <= step && styles.progressLabelActive]}>
              {s}
            </Text>
            {i < STEPS.length - 1 && (
              <View style={[styles.progressLine, i < step && styles.progressLineActive]} />
            )}
          </View>
        ))}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

          {step === 0 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Identité de l'entreprise</Text>
              <Text style={styles.stepSubtitle}>Ces informations seront affichées aux clients.</Text>

              <View style={styles.field}>
                <Text style={styles.label}>Nom de l'entreprise *</Text>
                <TextInput
                  style={styles.input} placeholder="Dépannage Express 06"
                  placeholderTextColor={colors.textMuted} value={companyName} onChangeText={setCompanyName}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Téléphone professionnel *</Text>
                <TextInput
                  style={styles.input} placeholder="+33 6 12 34 56 78"
                  placeholderTextColor={colors.textMuted} keyboardType="phone-pad"
                  value={phone} onChangeText={setPhone}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Numéro SIRET</Text>
                <TextInput
                  style={styles.input} placeholder="12345678901234"
                  placeholderTextColor={colors.textMuted} keyboardType="numeric"
                  maxLength={14} value={siret} onChangeText={setSiret}
                />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Adresse du dépôt *</Text>
                <TextInput
                  style={styles.input} placeholder="12 rue des Lilas, 06100 Nice"
                  placeholderTextColor={colors.textMuted} value={address} onChangeText={setAddress}
                />
              </View>
            </View>
          )}

          {step === 1 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Zone d'intervention</Text>
              <Text style={styles.stepSubtitle}>Configurez votre rayon d'action et les alertes de proximité.</Text>

              <View style={styles.field}>
                <Text style={styles.label}>Rayon d'intervention (km) *</Text>
                <View style={styles.inputWithUnit}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]} placeholder="50"
                    placeholderTextColor={colors.textMuted} keyboardType="numeric"
                    value={serviceRadius} onChangeText={setServiceRadius}
                  />
                  <View style={styles.unitBadge}><Text style={styles.unitText}>km</Text></View>
                </View>
                <Text style={styles.hint}>Vous recevrez des demandes dans ce rayon autour de votre dépôt.</Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Rayon d'alerte patrouille (km) *</Text>
                <View style={styles.inputWithUnit}>
                  <TextInput
                    style={[styles.input, { flex: 1 }]} placeholder="20"
                    placeholderTextColor={colors.textMuted} keyboardType="numeric"
                    value={alertRadius} onChangeText={setAlertRadius}
                  />
                  <View style={styles.unitBadge}><Text style={styles.unitText}>km</Text></View>
                </View>
                <Text style={styles.hint}>Les chauffeurs en patrouille dans ce rayon reçoivent aussi les alertes.</Text>
              </View>

              <View style={styles.toggleCard}>
                <View style={styles.toggleInfo}>
                  <Feather name="map" size={20} color={colors.secondary} />
                  <View style={styles.toggleText}>
                    <Text style={styles.toggleTitle}>Géofence intelligente</Text>
                    <Text style={styles.toggleDesc}>N'alerte les chauffeurs en patrouille que s'ils sont dans la zone de la demande.</Text>
                  </View>
                </View>
                <Switch
                  value={geofenceEnabled} onValueChange={setGeofenceEnabled}
                  trackColor={{ false: colors.border, true: colors.secondary + "80" }}
                  thumbColor={geofenceEnabled ? colors.secondary : colors.textMuted}
                />
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Services proposés</Text>
              <Text style={styles.stepSubtitle}>Sélectionnez les prestations que vous pouvez effectuer.</Text>
              <View style={styles.servicesGrid}>
                {SERVICES.map((s) => {
                  const active = selectedServices.includes(s.value);
                  return (
                    <TouchableOpacity
                      key={s.value}
                      style={[styles.serviceCard, active && styles.serviceCardActive]}
                      onPress={() => toggleService(s.value)}
                    >
                      <Feather name={s.icon} size={24} color={active ? colors.primary : colors.textMuted} />
                      <Text style={[styles.serviceLabel, active && styles.serviceLabelActive]}>{s.label}</Text>
                      {active && (
                        <View style={styles.serviceCheck}>
                          <Feather name="check" size={10} color="#FFF" />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Récapitulatif</Text>
              <Text style={styles.stepSubtitle}>Vérifiez vos informations avant de finaliser.</Text>

              <View style={styles.summaryCard}>
                {[
                  { icon: "briefcase", label: "Entreprise", val: companyName },
                  siret ? { icon: "hash", label: "SIRET", val: siret } : null,
                  { icon: "phone", label: "Téléphone", val: phone },
                  { icon: "map-pin", label: "Adresse", val: address },
                  { icon: "circle", label: "Rayon", val: `${serviceRadius} km` },
                  { icon: "bell", label: "Alerte", val: `${alertRadius} km` },
                  { icon: "map", label: "Géofence", val: geofenceEnabled ? "Activée" : "Désactivée" },
                ].filter(Boolean).map((row: any) => (
                  <View key={row.label} style={styles.summaryRow}>
                    <Feather name={row.icon} size={16} color={colors.textMuted} />
                    <Text style={styles.summaryLabel}>{row.label}</Text>
                    <Text style={styles.summaryValue} numberOfLines={2}>{row.val}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.summaryCard}>
                <Text style={styles.summarySection}>Services ({selectedServices.length})</Text>
                <View style={styles.serviceTagsRow}>
                  {SERVICES.filter((s) => selectedServices.includes(s.value)).map((s) => (
                    <View key={s.value} style={styles.serviceTag}>
                      <Text style={styles.serviceTagText}>{s.label}</Text>
                    </View>
                  ))}
                </View>
              </View>

              <View style={styles.infoBox}>
                <Feather name="info" size={16} color={colors.secondary} />
                <Text style={styles.infoText}>
                  Votre compte sera en attente de validation. Ajoutez vos documents légaux depuis l'onglet Documents pour accélérer l'approbation.
                </Text>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={styles.footer}>
        {step > 0 && (
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep((s) => s - 1)}>
            <Feather name="arrow-left" size={20} color={colors.text} />
          </TouchableOpacity>
        )}
        {step < STEPS.length - 1 ? (
          <TouchableOpacity
            style={[styles.nextBtn, !canNext() && styles.btnDisabled]}
            onPress={() => setStep((s) => s + 1)}
            disabled={!canNext()}
          >
            <Text style={styles.nextBtnText}>Suivant</Text>
            <Feather name="arrow-right" size={18} color="#FFF" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.nextBtn, loading && styles.btnDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color="#FFF" /> : (
              <>
                <Text style={styles.nextBtnText}>Finaliser mon profil</Text>
                <Feather name="check" size={18} color="#FFF" />
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  progressBar: { flexDirection: "row", alignItems: "center", justifyContent: "center", padding: 20, paddingBottom: 24 },
  progressStep: { flexDirection: "row", alignItems: "center" },
  progressDot: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border,
    alignItems: "center", justifyContent: "center",
  },
  progressDotActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  progressNum: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: colors.textMuted },
  progressNumActive: { color: "#FFF" },
  progressLabel: {
    fontSize: 9, fontFamily: "Inter_500Medium", color: colors.textMuted,
    position: "absolute", top: 34, left: "50%", transform: [{ translateX: -20 }], width: 40, textAlign: "center",
  },
  progressLabelActive: { color: colors.primary },
  progressLine: { width: 36, height: 2, backgroundColor: colors.border },
  progressLineActive: { backgroundColor: colors.primary },
  content: { padding: 24, paddingTop: 8, paddingBottom: 120 },
  stepContent: { gap: 20 },
  stepTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.text },
  stepSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 20, marginTop: -12 },
  field: { gap: 6 },
  label: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted },
  input: {
    height: 50, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, paddingHorizontal: 16, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text,
  },
  inputWithUnit: { flexDirection: "row", gap: 8, alignItems: "center" },
  unitBadge: {
    backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 14,
  },
  unitText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.textMuted },
  hint: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 18 },
  toggleCard: {
    backgroundColor: colors.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: colors.border, flexDirection: "row", alignItems: "center", gap: 12,
  },
  toggleInfo: { flexDirection: "row", alignItems: "flex-start", gap: 12, flex: 1 },
  toggleText: { flex: 1 },
  toggleTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  toggleDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 18 },
  servicesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  serviceCard: {
    width: "47%", backgroundColor: colors.surface, borderRadius: 16, padding: 16,
    alignItems: "center", gap: 8, borderWidth: 1, borderColor: colors.border, position: "relative",
  },
  serviceCardActive: { borderColor: colors.primary, backgroundColor: "rgba(255,107,53,0.08)" },
  serviceLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted, textAlign: "center" },
  serviceLabelActive: { color: colors.primary },
  serviceCheck: {
    position: "absolute", top: 8, right: 8, width: 18, height: 18, borderRadius: 9,
    backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
  },
  summaryCard: {
    backgroundColor: colors.surface, borderRadius: 16, padding: 16,
    borderWidth: 1, borderColor: colors.border, gap: 12,
  },
  summaryRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  summaryLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted, width: 80 },
  summaryValue: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.text },
  summarySection: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  serviceTagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  serviceTag: {
    backgroundColor: "rgba(255,107,53,0.1)", borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: "rgba(255,107,53,0.3)",
  },
  serviceTagText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.primary },
  infoBox: {
    flexDirection: "row", gap: 10, backgroundColor: "rgba(74,158,255,0.1)",
    borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "rgba(74,158,255,0.3)", alignItems: "flex-start",
  },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: colors.secondary, lineHeight: 20 },
  footer: {
    flexDirection: "row", gap: 12, padding: 20, paddingBottom: 32,
    borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background, alignItems: "center",
  },
  backBtn: {
    width: 50, height: 50, borderRadius: 12, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center",
  },
  nextBtn: {
    flex: 1, height: 50, backgroundColor: colors.primary, borderRadius: 12,
    alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8,
  },
  nextBtnText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  btnDisabled: { opacity: 0.5 },
});
