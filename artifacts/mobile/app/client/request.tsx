import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  TextInput, KeyboardAvoidingView, Platform, ActivityIndicator, Alert, Linking, Switch
} from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Location from "expo-location";
import colors from "@/constants/colors";
import { customFetch, useCreateRequest, BreakdownType } from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import t from "@/lib/i18n";

const STEPS = 4;

const BREAKDOWN_TYPES = [
  { id: "towing",     label: t.client.breakdown.towing,    icon: "truck" },
  { id: "flat_tire",  label: t.client.breakdown.flat_tire, icon: "alert-circle" },
  { id: "battery",    label: t.client.breakdown.battery,   icon: "zap" },
  { id: "fuel",       label: t.client.breakdown.fuel,      icon: "droplet" },
  { id: "lockout",    label: t.client.breakdown.lockout,   icon: "lock" },
  { id: "accident",   label: t.client.breakdown.accident,  icon: "alert-triangle" },
  { id: "other",      label: t.client.breakdown.other,     icon: "tool" },
];

const SAFETY_ITEMS = [
  { id: "hazard_lights",   label: t.client.safety.hazard_lights,   desc: t.client.safety.hazard_lights_desc },
  { id: "safety_vest",     label: t.client.safety.safety_vest,     desc: t.client.safety.safety_vest_desc },
  { id: "warning_triangle",label: t.client.safety.warning_triangle,desc: t.client.safety.warning_triangle_desc },
  { id: "behind_barrier",  label: t.client.safety.behind_barrier,  desc: t.client.safety.behind_barrier_desc },
  { id: "exit_right",      label: t.client.safety.exit_right,      desc: t.client.safety.exit_right_desc },
  { id: "stay_visible",    label: t.client.safety.stay_visible,    desc: t.client.safety.stay_visible_desc },
];

type Vehicle = { id: string; brand: string; model: string; licensePlate: string };

const BORNE_NUMBER = "0800007070";

export default function RequestWizard() {
  const [step, setStep]               = useState(1);
  const [breakdownType, setBreakdownType] = useState<BreakdownType | null>(null);
  const [description, setDescription] = useState("");
  const [address, setAddress]         = useState("");
  const [gettingLocation, setGettingLocation] = useState(false);
  const [safetyChecked, setSafetyChecked]     = useState<Record<string, boolean>>({});
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [manualBrand, setManualBrand] = useState("");
  const [manualModel, setManualModel] = useState("");
  const [manualPlate, setManualPlate] = useState("");

  const [isAutoroute, setIsAutoroute]           = useState(false);
  const [autorouteMarker, setAutorouteMarker]   = useState("");

  const createRequest = useCreateRequest();

  const { data: vehicles = [] } = useQuery<Vehicle[]>({
    queryKey: ["vehicles"],
    queryFn: () => customFetch("/api/vehicles"),
  });

  const isAccident = breakdownType === "accident";
  const allSafetyChecked = SAFETY_ITEMS.every(i => safetyChecked[i.id]);
  const safetyCheckedCount = SAFETY_ITEMS.filter(i => safetyChecked[i.id]).length;

  const handleGetLocation = async () => {
    setGettingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission refusée", "Autorisez l'accès à la localisation dans les paramètres.");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const reverse = await Location.reverseGeocodeAsync({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      if (reverse[0]) {
        const r = reverse[0];
        setAddress([r.streetNumber, r.street, r.city].filter(Boolean).join(" "));
      }
    } catch {
      Alert.alert("Erreur", "Impossible d'obtenir votre position.");
    } finally {
      setGettingLocation(false);
    }
  };

  const callBorne = () => {
    Alert.alert(
      "📞 Borne d'appel orange",
      `Les bornes d'appel d'urgence sont placées tous les 2 km sur autoroute.\n\nEn les utilisant, vous êtes localisé automatiquement.\n\nVous pouvez aussi appeler le ${BORNE_NUMBER} (numéro d'assistance autoroutes).`,
      [
        { text: "Annuler", style: "cancel" },
        { text: `Appeler ${BORNE_NUMBER}`, onPress: () => Linking.openURL(`tel:${BORNE_NUMBER}`) },
      ]
    );
  };

  const canProceed = () => {
    if (step === 1) return !!breakdownType;
    if (step === 2) return !!address.trim();
    if (step === 3) return selectedVehicleId ? true : (!!manualBrand && !!manualModel && !!manualPlate);
    if (step === 4) return allSafetyChecked;
    return true;
  };

  const handleNext = () => {
    if (step < STEPS) setStep(step + 1);
    else handleSubmit();
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
    else router.back();
  };

  const handleSubmit = async () => {
    try {
      const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId);
      const brand = selectedVehicle?.brand || manualBrand;
      const model = selectedVehicle?.model || manualModel;
      const plate = selectedVehicle?.licensePlate || manualPlate;

      const res = await createRequest.mutateAsync({
        data: {
          breakdownType: breakdownType as BreakdownType,
          description: description || undefined,
          address,
          lat: 48.8566,
          lng: 2.3522,
          insuranceInfo: plate ? `${brand} ${model} - ${plate}` : undefined,
          isAutoroute,
          autorouteMarker: isAutoroute && autorouteMarker ? autorouteMarker : undefined,
        }
      });

      if (isAccident) {
        router.replace(`/client/constat/${res.id}`);
      } else {
        router.replace(`/client/waiting?requestId=${res.id}`);
      }
    } catch (e) {
      console.error(e);
      Alert.alert("Erreur", "Impossible d'envoyer la demande.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.progressContainer}>
            {Array.from({ length: STEPS }).map((_, i) => (
              <View key={i} style={[styles.progressDot, step > i && styles.progressDotActive]} />
            ))}
          </View>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {/* STEP 1: Type de panne */}
          {step === 1 && (
            <View>
              <Text style={styles.stepTitle}>{t.client.request.whatIssue}</Text>
              <Text style={styles.stepSubtitle}>{t.client.request.selectType}</Text>
              <View style={styles.grid}>
                {BREAKDOWN_TYPES.map(type => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.typeCard,
                      breakdownType === type.id && styles.typeCardSelected,
                      type.id === "accident" && styles.typeCardAccident,
                      type.id === "accident" && breakdownType === "accident" && styles.typeCardAccidentSelected,
                    ]}
                    onPress={() => setBreakdownType(type.id as BreakdownType)}
                  >
                    <Feather
                      name={type.icon as any}
                      size={32}
                      color={
                        breakdownType === type.id
                          ? (type.id === "accident" ? colors.status.cancelled : colors.primary)
                          : colors.textMuted
                      }
                    />
                    <Text style={[
                      styles.typeCardText,
                      breakdownType === type.id && styles.typeCardTextSelected,
                      type.id === "accident" && breakdownType === "accident" && styles.typeCardTextAccident,
                    ]}>{type.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {isAccident && (
                <View style={styles.accidentBanner}>
                  <Feather name="alert-triangle" size={20} color={colors.status.cancelled} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.accidentBannerTitle}>{t.client.constat.accidentBanner}</Text>
                    <Text style={styles.accidentBannerDesc}>{t.client.constat.accidentBannerDesc}</Text>
                  </View>
                </View>
              )}

              <View style={{ marginTop: 8 }}>
                <Text style={styles.label}>{t.client.request.description}</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={description} onChangeText={setDescription}
                  placeholder={t.client.request.descriptionPlaceholder}
                  placeholderTextColor={colors.textMuted} multiline numberOfLines={4}
                />
              </View>
            </View>
          )}

          {/* STEP 2: Localisation */}
          {step === 2 && (
            <View>
              <Text style={styles.stepTitle}>{t.client.request.yourLocation}</Text>
              <Text style={styles.stepSubtitle}>{t.client.request.enterAddress}</Text>
              <TextInput
                style={styles.input} value={address} onChangeText={setAddress}
                placeholder="Ex: 12 Rue de Rivoli, Paris"
                placeholderTextColor={colors.textMuted}
              />
              <TouchableOpacity style={styles.gpsButton} onPress={handleGetLocation} disabled={gettingLocation}>
                {gettingLocation
                  ? <ActivityIndicator size="small" color={colors.secondary} />
                  : <Feather name="navigation" size={20} color={colors.secondary} />}
                <Text style={styles.gpsButtonText}>{gettingLocation ? "Localisation..." : t.client.request.useGPS}</Text>
              </TouchableOpacity>

              {/* ── Autoroute toggle ── */}
              <View style={styles.autorouteToggleRow}>
                <View style={styles.autorouteToggleLeft}>
                  <View style={styles.autorouteToggleIcon}>
                    <Text style={{ fontSize: 18 }}>🛣️</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.autorouteToggleLabel}>Je suis sur autoroute</Text>
                    <Text style={styles.autorouteToggleDesc}>Flow spécial — prise en charge assurance</Text>
                  </View>
                </View>
                <Switch
                  value={isAutoroute}
                  onValueChange={setIsAutoroute}
                  trackColor={{ false: colors.border, true: `${colors.primary}60` }}
                  thumbColor={isAutoroute ? colors.primary : colors.textMuted}
                />
              </View>

              {/* ── Autoroute expanded panel ── */}
              {isAutoroute && (
                <View style={styles.autoroutePanel}>
                  {/* Orange borne call button */}
                  <TouchableOpacity style={styles.borneButton} onPress={callBorne}>
                    <View style={styles.borneIcon}>
                      <Text style={{ fontSize: 20 }}>📞</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.borneTitle}>Borne d'appel orange</Text>
                      <Text style={styles.borneDesc}>Tous les 2 km — localisation automatique</Text>
                    </View>
                    <Feather name="chevron-right" size={18} color="#FF8C00" />
                  </TouchableOpacity>

                  {/* PR marker input */}
                  <View style={{ marginTop: 14 }}>
                    <Text style={styles.autorouteLabel}>Point de repère (PR) — optionnel</Text>
                    <TextInput
                      style={[styles.input, { marginTop: 4 }]}
                      value={autorouteMarker}
                      onChangeText={setAutorouteMarker}
                      placeholder="Ex: A1 PR 47 — entre Paris et Lille"
                      placeholderTextColor={colors.textMuted}
                    />
                  </View>

                  {/* Insurance info card */}
                  <View style={styles.autorouteInfoCard}>
                    <View style={styles.autorouteInfoRow}>
                      <Feather name="shield" size={16} color="#22C55E" />
                      <Text style={styles.autorouteInfoText}>
                        <Text style={styles.autorouteInfoBold}>Prise en charge par votre assurance </Text>
                        — vous ne payez rien via l'app.
                      </Text>
                    </View>
                    <View style={styles.autorouteInfoRow}>
                      <Feather name="star" size={16} color="#FF6B35" />
                      <Text style={styles.autorouteInfoText}>
                        <Text style={styles.autorouteInfoBold}>Prestataire agréé autoroute </Text>
                        dispatché en priorité.
                      </Text>
                    </View>
                    <View style={styles.autorouteInfoRow}>
                      <Feather name="phone-call" size={16} color="#4A9EFF" />
                      <Text style={styles.autorouteInfoText}>
                        Indiquez aussi votre position à votre assureur et à la borne orange.
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* STEP 3: Véhicule */}
          {step === 3 && (
            <View>
              <Text style={styles.stepTitle}>{t.client.request.vehicleInfo}</Text>
              {vehicles.length > 0 && (
                <View style={{ marginBottom: 20 }}>
                  <Text style={styles.label}>{t.client.request.selectVehicle}</Text>
                  {vehicles.map(v => (
                    <TouchableOpacity
                      key={v.id}
                      style={[styles.vehicleOption, selectedVehicleId === v.id && styles.vehicleOptionSelected]}
                      onPress={() => setSelectedVehicleId(selectedVehicleId === v.id ? null : v.id)}
                    >
                      <Feather name="truck" size={20} color={selectedVehicleId === v.id ? colors.primary : colors.textMuted} />
                      <View style={styles.vehicleOptionInfo}>
                        <Text style={[styles.vehicleOptionName, selectedVehicleId === v.id && { color: colors.primary }]}>
                          {v.brand} {v.model}
                        </Text>
                        <Text style={styles.vehicleOptionPlate}>{v.licensePlate}</Text>
                      </View>
                      {selectedVehicleId === v.id && <Feather name="check-circle" size={20} color={colors.primary} />}
                    </TouchableOpacity>
                  ))}
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>ou saisir manuellement</Text>
                    <View style={styles.dividerLine} />
                  </View>
                </View>
              )}
              <Text style={styles.label}>{t.client.request.addVehicle}</Text>
              <TextInput style={styles.input} value={manualBrand} onChangeText={setManualBrand} placeholder="Marque (ex: Renault)" placeholderTextColor={colors.textMuted} editable={!selectedVehicleId} />
              <TextInput style={[styles.input, { marginTop: 12 }]} value={manualModel} onChangeText={setManualModel} placeholder="Modèle (ex: Clio)" placeholderTextColor={colors.textMuted} editable={!selectedVehicleId} />
              <TextInput style={[styles.input, { marginTop: 12 }]} value={manualPlate} onChangeText={setManualPlate} placeholder="Immatriculation (ex: AB-123-CD)" placeholderTextColor={colors.textMuted} autoCapitalize="characters" editable={!selectedVehicleId} />
            </View>
          )}

          {/* STEP 4: Sécurité */}
          {step === 4 && (
            <View>
              <View style={styles.safetyHeader}>
                <View style={styles.safetyIconContainer}>
                  <Feather name="shield" size={32} color={colors.primary} />
                </View>
                <Text style={styles.stepTitle}>{t.client.request.safetyTitle}</Text>
                <Text style={styles.stepSubtitle}>{t.client.request.safetySubtitle}</Text>
                <Text style={styles.safetyProgress}>{safetyCheckedCount}/{SAFETY_ITEMS.length} validés</Text>
              </View>

              {isAutoroute && (
                <View style={[styles.accidentBanner, { borderColor: "#FF8C0050", backgroundColor: "rgba(255,140,0,0.08)", marginBottom: 16 }]}>
                  <Text style={{ fontSize: 20 }}>🛣️</Text>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.accidentBannerTitle, { color: "#FF8C00" }]}>Panne autoroute — restez hors de la chaussée</Text>
                    <Text style={styles.accidentBannerDesc}>Franchissez la glissière de sécurité et attendez derrière. N'attendez jamais sur la bande d'arrêt d'urgence.</Text>
                  </View>
                </View>
              )}

              {SAFETY_ITEMS.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.safetyItem, safetyChecked[item.id] && styles.safetyItemChecked]}
                  onPress={() => setSafetyChecked(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                >
                  <View style={[styles.safetyCheckbox, safetyChecked[item.id] && styles.safetyCheckboxChecked]}>
                    {safetyChecked[item.id] && <Feather name="check" size={14} color="#FFF" />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.safetyItemLabel, safetyChecked[item.id] && styles.safetyItemLabelChecked]}>
                      {item.label}
                    </Text>
                    <Text style={styles.safetyItemDesc}>{item.desc}</Text>
                  </View>
                </TouchableOpacity>
              ))}

              {isAccident && (
                <View style={[styles.accidentBanner, { marginTop: 16 }]}>
                  <Feather name="file-text" size={20} color={colors.status.cancelled} />
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.accidentBannerTitle}>{t.client.constat.fillConstat}</Text>
                    <Text style={styles.accidentBannerDesc}>Après envoi, vous serez redirigé vers le constat amiable.</Text>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {isAutoroute && step === 4 && (
            <View style={styles.autorouteFooterNote}>
              <Feather name="info" size={13} color="#FF8C00" />
              <Text style={styles.autorouteFooterNoteText}>
                Prise en charge assurance — aucun paiement via l'app
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={[styles.button, !canProceed() && styles.buttonDisabled]}
            onPress={handleNext}
            disabled={!canProceed() || createRequest.isPending}
          >
            {createRequest.isPending
              ? <ActivityIndicator color="#FFF" />
              : <Text style={styles.buttonText}>
                  {step === STEPS
                    ? (isAccident ? t.client.constat.fillConstat : t.client.request.submitRequest)
                    : t.common.next}
                </Text>}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container:           { flex: 1, backgroundColor: colors.background },
  header:              { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  backButton:          { padding: 8 },
  progressContainer:   { flexDirection: "row", gap: 8 },
  progressDot:         { width: 32, height: 4, borderRadius: 2, backgroundColor: colors.border },
  progressDotActive:   { backgroundColor: colors.primary },
  content:             { padding: 24 },
  stepTitle:           { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 8, textAlign: "center" },
  stepSubtitle:        { fontSize: 15, fontFamily: "Inter_400Regular", color: colors.textMuted, marginBottom: 24, textAlign: "center" },
  grid:                { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 16 },
  typeCard:            { width: "47%", backgroundColor: colors.surface, borderRadius: 16, padding: 20, alignItems: "center", borderWidth: 2, borderColor: colors.border },
  typeCardSelected:    { borderColor: colors.primary, backgroundColor: "rgba(255,107,53,0.08)" },
  typeCardAccident:    { borderColor: "rgba(239,68,68,0.3)", backgroundColor: "rgba(239,68,68,0.04)" },
  typeCardAccidentSelected: { borderColor: colors.status.cancelled, backgroundColor: "rgba(239,68,68,0.12)" },
  typeCardText:        { marginTop: 12, fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted, textAlign: "center" },
  typeCardTextSelected: { color: colors.primary },
  typeCardTextAccident: { color: colors.status.cancelled },
  accidentBanner:      { flexDirection: "row", alignItems: "flex-start", backgroundColor: "rgba(239,68,68,0.08)", borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: "rgba(239,68,68,0.3)" },
  accidentBannerTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.status.cancelled, marginBottom: 4 },
  accidentBannerDesc:  { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 18 },
  label:               { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted, marginBottom: 8 },
  input:               { height: 50, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text },
  textArea:            { height: 100, paddingTop: 14, textAlignVertical: "top" },
  gpsButton:           { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 16, padding: 16, borderRadius: 12, backgroundColor: "rgba(74,158,255,0.1)" },
  gpsButtonText:       { color: colors.secondary, fontFamily: "Inter_600SemiBold", fontSize: 15 },

  autorouteToggleRow:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.surface, borderRadius: 14, padding: 16, marginTop: 16, borderWidth: 1, borderColor: colors.border },
  autorouteToggleLeft: { flexDirection: "row", alignItems: "center", flex: 1, gap: 12, marginRight: 12 },
  autorouteToggleIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(255,140,0,0.12)", alignItems: "center", justifyContent: "center" },
  autorouteToggleLabel:{ fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.text },
  autorouteToggleDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, marginTop: 2 },

  autoroutePanel:      { backgroundColor: "rgba(255,140,0,0.05)", borderRadius: 14, borderWidth: 1, borderColor: "rgba(255,140,0,0.2)", padding: 16, marginTop: 12 },
  borneButton:         { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(255,140,0,0.12)", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "rgba(255,140,0,0.3)" },
  borneIcon:           { width: 40, height: 40, borderRadius: 20, backgroundColor: "rgba(255,140,0,0.15)", alignItems: "center", justifyContent: "center" },
  borneTitle:          { fontSize: 15, fontFamily: "Inter_700Bold", color: "#FF8C00" },
  borneDesc:           { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, marginTop: 2 },
  autorouteLabel:      { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted },
  autorouteInfoCard:   { marginTop: 14, gap: 10 },
  autorouteInfoRow:    { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  autorouteInfoText:   { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 20 },
  autorouteInfoBold:   { fontFamily: "Inter_600SemiBold", color: colors.text },

  vehicleOption:       { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 12, padding: 16, borderWidth: 2, borderColor: colors.border, marginBottom: 10 },
  vehicleOptionSelected:{ borderColor: colors.primary },
  vehicleOptionInfo:   { flex: 1, marginLeft: 12 },
  vehicleOptionName:   { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.text },
  vehicleOptionPlate:  { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, marginTop: 2 },
  dividerRow:          { flexDirection: "row", alignItems: "center", marginVertical: 12 },
  dividerLine:         { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText:         { color: colors.textMuted, fontFamily: "Inter_400Regular", fontSize: 13, marginHorizontal: 12 },

  safetyHeader:        { alignItems: "center", marginBottom: 24 },
  safetyIconContainer: { width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center", marginBottom: 16 },
  safetyProgress:      { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.primary, marginTop: 8 },
  safetyItem:          { flexDirection: "row", alignItems: "flex-start", backgroundColor: colors.surface, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 2, borderColor: colors.border },
  safetyItemChecked:   { borderColor: colors.status.completed, backgroundColor: "rgba(34,197,94,0.05)" },
  safetyCheckbox:      { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.border, alignItems: "center", justifyContent: "center", marginRight: 16, marginTop: 2, flexShrink: 0 },
  safetyCheckboxChecked:{ backgroundColor: colors.status.completed, borderColor: colors.status.completed },
  safetyItemLabel:     { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  safetyItemLabelChecked:{ color: colors.status.completed },
  safetyItemDesc:      { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 20 },

  footer:              { padding: 24, paddingBottom: 32, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.background },
  autorouteFooterNote: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10, justifyContent: "center" },
  autorouteFooterNoteText: { fontSize: 12, fontFamily: "Inter_500Medium", color: "#FF8C00" },
  button:              { height: 56, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  buttonDisabled:      { opacity: 0.4 },
  buttonText:          { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
