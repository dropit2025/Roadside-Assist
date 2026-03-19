import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, KeyboardAvoidingView, Platform, ActivityIndicator,
  Alert, Switch
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useMutation } from "@tanstack/react-query";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import t from "@/lib/i18n";

const STEPS = 5;

type Step1 = {
  accidentDate: string;
  accidentTime: string;
  accidentLocation: string;
  nbInjured: string;
  policeReport: boolean;
};

type PartyInfo = {
  fullName: string;
  address: string;
  phone: string;
  email: string;
  insuranceCompany: string;
  policyNumber: string;
  vehiclePlate: string;
  vehicleMake: string;
  vehicleModel: string;
  driverName: string;
};

const emptyParty = (): PartyInfo => ({
  fullName: "", address: "", phone: "", email: "",
  insuranceCompany: "", policyNumber: "",
  vehiclePlate: "", vehicleMake: "", vehicleModel: "",
  driverName: "",
});

type Step4 = {
  circumstances: string;
  aResponsible: boolean | null;
  damages: string;
  witnesses: string;
};

type SendInfo = {
  insurerEmail: string;
  otherPartyEmail: string;
};

export default function ConstatScreen() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const [step, setStep] = useState(1);
  const [sent, setSent] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);

  const [s1, setS1] = useState<Step1>({
    accidentDate: new Date().toLocaleDateString("fr-FR"),
    accidentTime: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
    accidentLocation: "",
    nbInjured: "0",
    policeReport: false,
  });

  const [partyA, setPartyA] = useState<PartyInfo>(emptyParty());
  const [partyB, setPartyB] = useState<PartyInfo>(emptyParty());
  const [s4, setS4] = useState<Step4>({ circumstances: "", aResponsible: null, damages: "", witnesses: "" });
  const [sendInfo, setSendInfo] = useState<SendInfo>({ insurerEmail: "", otherPartyEmail: "" });

  const saveMutation = useMutation({
    mutationFn: async (payload: any) => customFetch("/api/constats", { method: "POST", body: JSON.stringify(payload), headers: { "Content-Type": "application/json" } }),
  });

  const sendMutation = useMutation({
    mutationFn: async ({ constatId, emails }: { constatId: string; emails: string[] }) =>
      customFetch(`/api/constats/${requestId}/send`, { method: "POST", body: JSON.stringify({ recipientEmails: emails }), headers: { "Content-Type": "application/json" } }),
  });

  const buildPayload = () => ({
    requestId,
    accidentDate: s1.accidentDate,
    accidentTime: s1.accidentTime,
    accidentLocation: s1.accidentLocation,
    nbInjured: parseInt(s1.nbInjured) || 0,
    policeReport: s1.policeReport,
    aFullName: partyA.fullName,
    aAddress: partyA.address,
    aPhone: partyA.phone,
    aEmail: partyA.email,
    aInsuranceCompany: partyA.insuranceCompany,
    aPolicyNumber: partyA.policyNumber,
    aVehiclePlate: partyA.vehiclePlate,
    aVehicleMake: partyA.vehicleMake,
    aVehicleModel: partyA.vehicleModel,
    aDriverName: partyA.driverName,
    bFullName: partyB.fullName,
    bAddress: partyB.address,
    bPhone: partyB.phone,
    bEmail: partyB.email,
    bInsuranceCompany: partyB.insuranceCompany,
    bPolicyNumber: partyB.policyNumber,
    bVehiclePlate: partyB.vehiclePlate,
    bVehicleMake: partyB.vehicleMake,
    bVehicleModel: partyB.vehicleModel,
    bDriverName: partyB.driverName,
    circumstances: s4.circumstances,
    aResponsible: s4.aResponsible,
    damagesDescription: s4.damages,
    witnesses: s4.witnesses,
  });

  const handleSaveOnly = async () => {
    try {
      await saveMutation.mutateAsync(buildPayload());
      setSavedOnly(true);
    } catch {
      Alert.alert("Erreur", "Impossible de sauvegarder le constat.");
    }
  };

  const handleSend = async () => {
    const emails = [sendInfo.insurerEmail, sendInfo.otherPartyEmail].filter(e => e.trim().length > 0);
    if (emails.length === 0) {
      Alert.alert("Email requis", "Saisissez au moins un email destinataire.");
      return;
    }
    try {
      await saveMutation.mutateAsync(buildPayload());
      await sendMutation.mutateAsync({ constatId: requestId!, emails });
      setSent(true);
    } catch {
      Alert.alert("Erreur", "Impossible d'envoyer le constat.");
    }
  };

  const canProceed = () => {
    if (step === 1) return !!s1.accidentLocation.trim();
    if (step === 2) return !!partyA.fullName.trim() && !!partyA.vehiclePlate.trim() && !!partyA.insuranceCompany.trim();
    if (step === 3) return !!partyB.fullName.trim() && !!partyB.vehiclePlate.trim();
    if (step === 4) return !!s4.circumstances.trim();
    return true;
  };

  if (sent || savedOnly) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}>
            <Feather name={sent ? "send" : "check"} size={40} color={sent ? colors.secondary : colors.status.completed} />
          </View>
          <Text style={styles.successTitle}>
            {sent ? t.client.constat.sentSuccess : t.client.constat.savedSuccess}
          </Text>
          <Text style={styles.successSubtitle}>
            {sent ? t.client.constat.sentSuccessSubtitle : "Vous pourrez compléter l'envoi ultérieurement."}
          </Text>
          <TouchableOpacity style={styles.successButton} onPress={() => router.replace(`/client/waiting?requestId=${requestId}`)}>
            <Text style={styles.successButtonText}>{t.client.constat.backToMission}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => step > 1 ? setStep(step - 1) : router.back()} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color={colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={styles.headerTitle}>{t.client.constat.title}</Text>
            <View style={styles.progressContainer}>
              {Array.from({ length: STEPS }).map((_, i) => (
                <View key={i} style={[styles.progressDot, step > i && styles.progressDotActive]} />
              ))}
            </View>
          </View>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">

          {/* STEP 1: Infos accident */}
          {step === 1 && (
            <View>
              <View style={styles.stepBadge}>
                <Feather name="map-pin" size={18} color={colors.status.cancelled} />
                <Text style={styles.stepBadgeText}>{t.client.constat.sectionAccident}</Text>
              </View>
              <Text style={styles.stepTitle}>{t.client.constat.accidentDate}</Text>

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>{t.client.constat.accidentDate}</Text>
                  <TextInput
                    style={styles.input}
                    value={s1.accidentDate}
                    onChangeText={v => setS1(p => ({ ...p, accidentDate: v }))}
                    placeholder="JJ/MM/AAAA"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
                <View style={{ width: 12 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>{t.client.constat.accidentTime}</Text>
                  <TextInput
                    style={styles.input}
                    value={s1.accidentTime}
                    onChangeText={v => setS1(p => ({ ...p, accidentTime: v }))}
                    placeholder="HH:MM"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
              </View>

              <Text style={styles.label}>{t.client.constat.accidentLocation}</Text>
              <TextInput
                style={styles.input}
                value={s1.accidentLocation}
                onChangeText={v => setS1(p => ({ ...p, accidentLocation: v }))}
                placeholder="Rue, ville, lieu exact..."
                placeholderTextColor={colors.textMuted}
              />

              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>{t.client.constat.nbInjured}</Text>
                  <TextInput
                    style={styles.input}
                    value={s1.nbInjured}
                    onChangeText={v => setS1(p => ({ ...p, nbInjured: v.replace(/[^0-9]/g, "") }))}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={colors.textMuted}
                  />
                </View>
                <View style={{ width: 12 }} />
                <View style={{ flex: 1, justifyContent: "flex-end", paddingBottom: 2 }}>
                  <Text style={styles.label}>{t.client.constat.policeReport}</Text>
                  <View style={styles.switchRow}>
                    <Switch
                      value={s1.policeReport}
                      onValueChange={v => setS1(p => ({ ...p, policeReport: v }))}
                      trackColor={{ false: colors.border, true: colors.primary }}
                      thumbColor="#FFF"
                    />
                    <Text style={[styles.switchLabel, s1.policeReport && { color: colors.primary }]}>
                      {s1.policeReport ? "Oui" : "Non"}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.infoBox}>
                <Feather name="info" size={16} color={colors.secondary} />
                <Text style={styles.infoText}>
                  Les champs marqués sont obligatoires. Vous pourrez compléter le reste ultérieurement.
                </Text>
              </View>
            </View>
          )}

          {/* STEP 2: Partie A (moi) */}
          {step === 2 && (
            <View>
              <View style={styles.stepBadge}>
                <View style={[styles.partyDot, { backgroundColor: colors.secondary }]} />
                <Text style={styles.stepBadgeText}>{t.client.constat.sectionPartyA}</Text>
              </View>
              <PartyForm party={partyA} setParty={setPartyA} required />
            </View>
          )}

          {/* STEP 3: Partie B (autre) */}
          {step === 3 && (
            <View>
              <View style={[styles.stepBadge, { backgroundColor: "rgba(239,68,68,0.1)" }]}>
                <View style={[styles.partyDot, { backgroundColor: colors.status.cancelled }]} />
                <Text style={[styles.stepBadgeText, { color: colors.status.cancelled }]}>{t.client.constat.sectionPartyB}</Text>
              </View>
              <Text style={styles.stepHint}>Renseignez les informations du conducteur adverse si disponibles.</Text>
              <PartyForm party={partyB} setParty={setPartyB} />
            </View>
          )}

          {/* STEP 4: Circonstances */}
          {step === 4 && (
            <View>
              <View style={styles.stepBadge}>
                <Feather name="file-text" size={18} color={colors.primary} />
                <Text style={styles.stepBadgeText}>{t.client.constat.sectionCircumstances}</Text>
              </View>

              <Text style={styles.label}>{t.client.constat.circumstances} *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={s4.circumstances}
                onChangeText={v => setS4(p => ({ ...p, circumstances: v }))}
                placeholder={t.client.constat.circumstancesPlaceholder}
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={5}
                textAlignVertical="top"
              />

              <Text style={[styles.label, { marginTop: 16 }]}>{t.client.constat.responsible}</Text>
              <View style={styles.responsibilityRow}>
                {[
                  { val: true, label: t.client.constat.responsibleA, color: colors.secondary },
                  { val: false, label: t.client.constat.responsibleB, color: colors.status.cancelled },
                  { val: null, label: t.client.constat.responsibleShared, color: colors.textMuted },
                ].map(opt => (
                  <TouchableOpacity
                    key={String(opt.val)}
                    style={[styles.responsibilityOption, s4.aResponsible === opt.val && { borderColor: opt.color, backgroundColor: `${opt.color}18` }]}
                    onPress={() => setS4(p => ({ ...p, aResponsible: opt.val as boolean | null }))}
                  >
                    <Text style={[styles.responsibilityText, s4.aResponsible === opt.val && { color: opt.color }]}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[styles.label, { marginTop: 16 }]}>{t.client.constat.damages}</Text>
              <TextInput
                style={[styles.input, styles.textArea, { height: 80 }]}
                value={s4.damages}
                onChangeText={v => setS4(p => ({ ...p, damages: v }))}
                placeholder={t.client.constat.damagesPlaceholder}
                placeholderTextColor={colors.textMuted}
                multiline
                textAlignVertical="top"
              />

              <Text style={[styles.label, { marginTop: 16 }]}>{t.client.constat.witnesses}</Text>
              <TextInput
                style={[styles.input, styles.textArea, { height: 80 }]}
                value={s4.witnesses}
                onChangeText={v => setS4(p => ({ ...p, witnesses: v }))}
                placeholder={t.client.constat.witnessesPlaceholder}
                placeholderTextColor={colors.textMuted}
                multiline
                textAlignVertical="top"
              />
            </View>
          )}

          {/* STEP 5: Envoi */}
          {step === 5 && (
            <View>
              <View style={styles.stepBadge}>
                <Feather name="send" size={18} color={colors.primary} />
                <Text style={styles.stepBadgeText}>{t.client.constat.sendTitle}</Text>
              </View>
              <Text style={styles.stepHint}>{t.client.constat.sendSubtitle}</Text>

              <View style={styles.summaryBox}>
                <Text style={styles.summaryTitle}>Résumé du constat</Text>
                <SummaryRow label="Date" value={`${s1.accidentDate} à ${s1.accidentTime}`} />
                <SummaryRow label="Lieu" value={s1.accidentLocation} />
                <SummaryRow label="Partie A" value={partyA.fullName || "–"} />
                <SummaryRow label="Véhicule A" value={[partyA.vehicleMake, partyA.vehicleModel, partyA.vehiclePlate].filter(Boolean).join(" | ") || "–"} />
                <SummaryRow label="Assurance A" value={partyA.insuranceCompany || "–"} />
                <SummaryRow label="Partie B" value={partyB.fullName || "–"} />
                <SummaryRow label="Véhicule B" value={[partyB.vehicleMake, partyB.vehicleModel, partyB.vehiclePlate].filter(Boolean).join(" | ") || "–"} />
                <SummaryRow label="Blessés" value={String(s1.nbInjured || 0)} />
                <SummaryRow label="PV police" value={s1.policeReport ? "Oui" : "Non"} />
              </View>

              <Text style={[styles.label, { marginTop: 20 }]}>{t.client.constat.myInsurerEmail}</Text>
              <TextInput
                style={styles.input}
                value={sendInfo.insurerEmail}
                onChangeText={v => setSendInfo(p => ({ ...p, insurerEmail: v }))}
                placeholder="assureur@example.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={[styles.label, { marginTop: 12 }]}>{t.client.constat.otherPartyEmail}</Text>
              <TextInput
                style={styles.input}
                value={sendInfo.otherPartyEmail}
                onChangeText={v => setSendInfo(p => ({ ...p, otherPartyEmail: v }))}
                placeholder="autre.partie@example.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <View style={styles.infoBox}>
                <Feather name="mail" size={16} color={colors.secondary} />
                <Text style={styles.infoText}>
                  Un email HTML structuré sera envoyé à chaque destinataire avec le détail complet du constat.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={handleSaveOnly}
                disabled={saveMutation.isPending}
              >
                {saveMutation.isPending
                  ? <ActivityIndicator size="small" color={colors.textMuted} />
                  : <Text style={styles.secondaryButtonText}>{t.client.constat.saveOnly}</Text>}
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {step < STEPS ? (
            <TouchableOpacity
              style={[styles.button, !canProceed() && styles.buttonDisabled]}
              onPress={() => setStep(step + 1)}
              disabled={!canProceed()}
            >
              <Text style={styles.buttonText}>{t.common.next}</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.button, (saveMutation.isPending || sendMutation.isPending) && styles.buttonDisabled]}
              onPress={handleSend}
              disabled={saveMutation.isPending || sendMutation.isPending}
            >
              {(saveMutation.isPending || sendMutation.isPending)
                ? <ActivityIndicator color="#FFF" />
                : <Text style={styles.buttonText}>{t.client.constat.sendConstat}</Text>}
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PartyForm({ party, setParty, required }: { party: PartyInfo; setParty: React.Dispatch<React.SetStateAction<PartyInfo>>; required?: boolean }) {
  const req = required ? " *" : "";
  return (
    <View>
      <Text style={styles.label}>{t.client.constat.fullName}{req}</Text>
      <TextInput style={styles.input} value={party.fullName} onChangeText={v => setParty(p => ({ ...p, fullName: v }))} placeholder="Nom Prénom" placeholderTextColor={colors.textMuted} />

      <Text style={[styles.label, { marginTop: 12 }]}>{t.client.constat.address}</Text>
      <TextInput style={styles.input} value={party.address} onChangeText={v => setParty(p => ({ ...p, address: v }))} placeholder="Adresse complète" placeholderTextColor={colors.textMuted} />

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { marginTop: 12 }]}>{t.client.constat.phone}</Text>
          <TextInput style={styles.input} value={party.phone} onChangeText={v => setParty(p => ({ ...p, phone: v }))} placeholder="+33 6..." placeholderTextColor={colors.textMuted} keyboardType="phone-pad" />
        </View>
        <View style={{ width: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { marginTop: 12 }]}>{t.client.constat.email}</Text>
          <TextInput style={styles.input} value={party.email} onChangeText={v => setParty(p => ({ ...p, email: v }))} placeholder="email@..." placeholderTextColor={colors.textMuted} keyboardType="email-address" autoCapitalize="none" />
        </View>
      </View>

      <View style={styles.sectionDivider}>
        <Feather name="shield" size={14} color={colors.textMuted} />
        <Text style={styles.sectionDividerText}>Assurance</Text>
      </View>

      <Text style={styles.label}>{t.client.constat.insuranceCompany}{req}</Text>
      <TextInput style={styles.input} value={party.insuranceCompany} onChangeText={v => setParty(p => ({ ...p, insuranceCompany: v }))} placeholder="Ex: Axa, Maif, Groupama..." placeholderTextColor={colors.textMuted} />

      <Text style={[styles.label, { marginTop: 12 }]}>{t.client.constat.policyNumber}</Text>
      <TextInput style={styles.input} value={party.policyNumber} onChangeText={v => setParty(p => ({ ...p, policyNumber: v }))} placeholder="N° de police / contrat" placeholderTextColor={colors.textMuted} />

      <View style={styles.sectionDivider}>
        <Feather name="truck" size={14} color={colors.textMuted} />
        <Text style={styles.sectionDividerText}>Véhicule</Text>
      </View>

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{t.client.constat.vehicleMake}</Text>
          <TextInput style={styles.input} value={party.vehicleMake} onChangeText={v => setParty(p => ({ ...p, vehicleMake: v }))} placeholder="Renault" placeholderTextColor={colors.textMuted} />
        </View>
        <View style={{ width: 12 }} />
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{t.client.constat.vehicleModel}</Text>
          <TextInput style={styles.input} value={party.vehicleModel} onChangeText={v => setParty(p => ({ ...p, vehicleModel: v }))} placeholder="Clio" placeholderTextColor={colors.textMuted} />
        </View>
      </View>

      <Text style={[styles.label, { marginTop: 12 }]}>{t.client.constat.vehiclePlate}{req}</Text>
      <TextInput
        style={styles.input}
        value={party.vehiclePlate}
        onChangeText={v => setParty(p => ({ ...p, vehiclePlate: v }))}
        placeholder="AB-123-CD"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="characters"
      />

      <Text style={[styles.label, { marginTop: 12 }]}>{t.client.constat.driverName}</Text>
      <TextInput style={styles.input} value={party.driverName} onChangeText={v => setParty(p => ({ ...p, driverName: v }))} placeholder="Si différent du titulaire" placeholderTextColor={colors.textMuted} />
    </View>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value || "–"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 6 },
  backButton: { padding: 8 },
  progressContainer: { flexDirection: "row", gap: 6 },
  progressDot: { width: 28, height: 4, borderRadius: 2, backgroundColor: colors.border },
  progressDotActive: { backgroundColor: colors.primary },
  content: { padding: 24, paddingBottom: 40 },
  stepBadge: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "rgba(255,107,53,0.1)", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 20, alignSelf: "flex-start" },
  stepBadgeText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.primary },
  stepTitle: { fontSize: 22, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 20, textAlign: "center" },
  stepHint: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, marginBottom: 20, lineHeight: 20 },
  label: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted, marginBottom: 6 },
  input: { height: 50, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text },
  textArea: { height: 120, paddingTop: 14, textAlignVertical: "top" },
  row: { flexDirection: "row", alignItems: "flex-end" },
  switchRow: { flexDirection: "row", alignItems: "center", height: 50, gap: 10 },
  switchLabel: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.textMuted },
  infoBox: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "rgba(74,158,255,0.08)", borderRadius: 12, padding: 14, marginTop: 16, borderWidth: 1, borderColor: "rgba(74,158,255,0.2)" },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 18 },
  sectionDivider: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 20, marginBottom: 12 },
  sectionDividerText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 1 },
  partyDot: { width: 12, height: 12, borderRadius: 6 },
  responsibilityRow: { gap: 10, marginBottom: 4 },
  responsibilityOption: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border },
  responsibilityText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted, textAlign: "center" },
  summaryBox: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 8 },
  summaryTitle: { fontSize: 14, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 12, textAlign: "center" },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border },
  summaryLabel: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.textMuted },
  summaryValue: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.text, maxWidth: "60%", textAlign: "right" },
  secondaryButton: { marginTop: 16, height: 48, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  secondaryButtonText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted },
  footer: { padding: 24, paddingBottom: 32, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background },
  button: { height: 56, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  successContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  successIcon: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.surface, alignItems: "center", justifyContent: "center", marginBottom: 24, borderWidth: 2, borderColor: colors.border },
  successTitle: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.text, textAlign: "center", marginBottom: 12 },
  successSubtitle: { fontSize: 15, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center", lineHeight: 22, marginBottom: 32 },
  successButton: { height: 56, backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 32, alignItems: "center", justifyContent: "center" },
  successButtonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
