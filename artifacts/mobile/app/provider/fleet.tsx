import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Modal, ActivityIndicator, Alert, RefreshControl, Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@workspace/api-client-react";

const TRUCK_TYPES = [
  { value: "plateau", label: "Plateau standard", icon: "truck" },
  { value: "plateau_leger", label: "Plateau léger (< 3.5t)", icon: "truck" },
  { value: "plateau_lourd", label: "Plateau lourd (> 3.5t)", icon: "truck" },
  { value: "grue", label: "Grue de dépannage", icon: "anchor" },
  { value: "plateau_grue", label: "Plateau + Grue", icon: "truck" },
  { value: "benne", label: "Benne", icon: "box" },
  { value: "camion_atelier", label: "Camion atelier", icon: "tool" },
];

interface TowTruck {
  id: string;
  name: string;
  type: string;
  brand: string;
  model: string;
  licensePlate: string;
  year?: number;
  color?: string;
  maxTonnage: number;
  maxVehicleLength?: number;
  maxVehicleWidth?: number;
  maxVehicleWeight?: number;
  plateformLength?: number;
  plateformWidth?: number;
  hasWinch: boolean;
  hasFourWheelDrive: boolean;
  hasLowLoader: boolean;
  isPatrolling: boolean;
  isAvailable: boolean;
  lat?: number;
  lng?: number;
  lastLocationAt?: string;
  services: string[];
  notes?: string;
}

const EMPTY_FORM = {
  name: "", type: "plateau", brand: "", model: "", licensePlate: "",
  year: "", color: "", maxTonnage: "", maxVehicleLength: "",
  maxVehicleWidth: "", maxVehicleWeight: "", plateformLength: "",
  plateformWidth: "", hasWinch: false, hasFourWheelDrive: false,
  hasLowLoader: false, notes: "",
};

export default function FleetScreen() {
  const { lang } = useLanguage();
  const { token } = useAuth();
  const [trucks, setTrucks] = useState<TowTruck[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingTruck, setEditingTruck] = useState<TowTruck | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  const t = {
    title: lang === "fr" ? "Ma flotte" : "My Fleet",
    addTruck: lang === "fr" ? "Ajouter une dépanneuse" : "Add Tow Truck",
    empty: lang === "fr" ? "Aucune dépanneuse enregistrée" : "No tow trucks registered",
    emptyDesc: lang === "fr" ? "Ajoutez vos véhicules de dépannage pour recevoir des missions." : "Add your tow trucks to receive missions.",
    patrol: lang === "fr" ? "En patrouille" : "On Patrol",
    available: lang === "fr" ? "Disponible" : "Available",
    tonnage: lang === "fr" ? "Tonnage max" : "Max Tonnage",
    editTruck: lang === "fr" ? "Modifier la dépanneuse" : "Edit Tow Truck",
    deleteTruck: lang === "fr" ? "Supprimer" : "Delete",
    confirmDelete: lang === "fr" ? "Supprimer cette dépanneuse ?" : "Delete this tow truck?",
    yes: lang === "fr" ? "Oui, supprimer" : "Yes, delete",
    cancel: lang === "fr" ? "Annuler" : "Cancel",
  };

  const fetchTrucks = useCallback(async () => {
    try {
      const res = await fetch(`${getApiUrl()}/tow-trucks`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setTrucks(await res.json());
    } catch {}
  }, [token]);

  useEffect(() => { fetchTrucks().finally(() => setLoading(false)); }, [fetchTrucks]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTrucks();
    setRefreshing(false);
  };

  const openAdd = () => {
    setEditingTruck(null);
    setForm(EMPTY_FORM);
    setActiveStep(0);
    setShowModal(true);
  };

  const openEdit = (truck: TowTruck) => {
    setEditingTruck(truck);
    setForm({
      name: truck.name, type: truck.type, brand: truck.brand, model: truck.model,
      licensePlate: truck.licensePlate, year: truck.year?.toString() ?? "",
      color: truck.color ?? "", maxTonnage: truck.maxTonnage.toString(),
      maxVehicleLength: truck.maxVehicleLength?.toString() ?? "",
      maxVehicleWidth: truck.maxVehicleWidth?.toString() ?? "",
      maxVehicleWeight: truck.maxVehicleWeight?.toString() ?? "",
      plateformLength: truck.plateformLength?.toString() ?? "",
      plateformWidth: truck.plateformWidth?.toString() ?? "",
      hasWinch: truck.hasWinch, hasFourWheelDrive: truck.hasFourWheelDrive,
      hasLowLoader: truck.hasLowLoader, notes: truck.notes ?? "",
    });
    setActiveStep(0);
    setShowModal(true);
  };

  const saveTruck = async () => {
    if (!form.name || !form.brand || !form.model || !form.licensePlate || !form.maxTonnage) {
      Alert.alert(lang === "fr" ? "Champs manquants" : "Missing fields", lang === "fr" ? "Veuillez remplir tous les champs obligatoires." : "Please fill all required fields.");
      return;
    }
    setSaving(true);
    try {
      const body = {
        name: form.name, type: form.type, brand: form.brand, model: form.model,
        licensePlate: form.licensePlate.toUpperCase(),
        year: form.year ? parseInt(form.year) : undefined,
        color: form.color || undefined,
        maxTonnage: parseFloat(form.maxTonnage),
        maxVehicleLength: form.maxVehicleLength ? parseFloat(form.maxVehicleLength) : undefined,
        maxVehicleWidth: form.maxVehicleWidth ? parseFloat(form.maxVehicleWidth) : undefined,
        maxVehicleWeight: form.maxVehicleWeight ? parseFloat(form.maxVehicleWeight) : undefined,
        plateformLength: form.plateformLength ? parseFloat(form.plateformLength) : undefined,
        plateformWidth: form.plateformWidth ? parseFloat(form.plateformWidth) : undefined,
        hasWinch: form.hasWinch, hasFourWheelDrive: form.hasFourWheelDrive,
        hasLowLoader: form.hasLowLoader, notes: form.notes || undefined,
      };
      const url = editingTruck
        ? `${getApiUrl()}/tow-trucks/${editingTruck.id}`
        : `${getApiUrl()}/tow-trucks`;
      const method = editingTruck ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setShowModal(false);
        await fetchTrucks();
      } else {
        const err = await res.json();
        Alert.alert("Erreur", err.error || "Failed to save");
      }
    } catch {
      Alert.alert("Erreur", lang === "fr" ? "Impossible de sauvegarder" : "Failed to save");
    }
    setSaving(false);
  };

  const deleteTruck = (truck: TowTruck) => {
    Alert.alert(t.confirmDelete, truck.name, [
      { text: t.cancel, style: "cancel" },
      {
        text: t.yes, style: "destructive", onPress: async () => {
          try {
            await fetch(`${getApiUrl()}/tow-trucks/${truck.id}`, {
              method: "DELETE",
              headers: { Authorization: `Bearer ${token}` },
            });
            await fetchTrucks();
          } catch {}
        },
      },
    ]);
  };

  const togglePatrol = async (truck: TowTruck) => {
    try {
      await fetch(`${getApiUrl()}/tow-trucks/${truck.id}/patrol`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ isPatrolling: !truck.isPatrolling }),
      });
      await fetchTrucks();
    } catch {}
  };

  const getTypeLabel = (type: string) => TRUCK_TYPES.find(t => t.value === type)?.label ?? type;

  if (loading) return (
    <SafeAreaView style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} />
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.title}</Text>
        <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
          <Feather name="plus" size={20} color="#FFF" />
          <Text style={styles.addBtnText}>{lang === "fr" ? "Ajouter" : "Add"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {trucks.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="truck" size={48} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>{t.empty}</Text>
            <Text style={styles.emptyDesc}>{t.emptyDesc}</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={openAdd}>
              <Text style={styles.emptyBtnText}>{t.addTruck}</Text>
            </TouchableOpacity>
          </View>
        ) : trucks.map(truck => (
          <View key={truck.id} style={styles.truckCard}>
            <View style={styles.truckHeader}>
              <View style={styles.truckIcon}>
                <Feather name="truck" size={24} color={colors.primary} />
              </View>
              <View style={styles.truckInfo}>
                <Text style={styles.truckName}>{truck.name}</Text>
                <Text style={styles.truckSub}>{getTypeLabel(truck.type)}</Text>
                <Text style={styles.truckPlate}>{truck.licensePlate}</Text>
              </View>
              <View style={styles.truckActions}>
                <TouchableOpacity onPress={() => openEdit(truck)} style={styles.iconBtn}>
                  <Feather name="edit-2" size={16} color={colors.textMuted} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => deleteTruck(truck)} style={styles.iconBtn}>
                  <Feather name="trash-2" size={16} color={colors.status.rejected} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.truckStats}>
              <View style={styles.statItem}>
                <Feather name="weight" size={14} color={colors.textMuted} />
                <Text style={styles.statText}>{truck.maxTonnage}t max</Text>
              </View>
              {truck.hasWinch && <View style={styles.badge}><Text style={styles.badgeText}>{lang === "fr" ? "Treuil" : "Winch"}</Text></View>}
              {truck.hasFourWheelDrive && <View style={styles.badge}><Text style={styles.badgeText}>4x4</Text></View>}
              {truck.hasLowLoader && <View style={styles.badge}><Text style={styles.badgeText}>{lang === "fr" ? "Bas chargeur" : "Low loader"}</Text></View>}
            </View>

            <View style={styles.patrolRow}>
              <View style={[styles.patrolDot, { backgroundColor: truck.isPatrolling ? colors.status.accepted : colors.textMuted }]} />
              <Text style={styles.patrolText}>{truck.isPatrolling ? t.patrol : (lang === "fr" ? "Stationnée" : "Stationary")}</Text>
              <Switch
                value={truck.isPatrolling}
                onValueChange={() => togglePatrol(truck)}
                thumbColor={truck.isPatrolling ? colors.primary : "#888"}
                trackColor={{ false: colors.border, true: "rgba(255,107,53,0.4)" }}
              />
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{editingTruck ? t.editTruck : t.addTruck}</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Feather name="x" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.stepNav}>
            {["Identification", "Dimensions", "Équipements"].map((step, i) => (
              <TouchableOpacity key={i} onPress={() => setActiveStep(i)} style={[styles.stepBtn, activeStep === i && styles.stepBtnActive]}>
                <Text style={[styles.stepBtnText, activeStep === i && styles.stepBtnTextActive]}>{step}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            {activeStep === 0 && <>
              <Field label={lang === "fr" ? "Nom du véhicule *" : "Vehicle name *"} value={form.name} onChangeText={v => setForm(f => ({ ...f, name: v }))} placeholder={lang === "fr" ? "Ex: Plateau 1 - Paris Nord" : "Ex: Truck 1 - North"} />
              <Text style={styles.fieldLabel}>{lang === "fr" ? "Type de véhicule *" : "Vehicle type *"}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
                {TRUCK_TYPES.map(tt => (
                  <TouchableOpacity
                    key={tt.value}
                    onPress={() => setForm(f => ({ ...f, type: tt.value }))}
                    style={[styles.typeChip, form.type === tt.value && styles.typeChipActive]}
                  >
                    <Text style={[styles.typeChipText, form.type === tt.value && styles.typeChipTextActive]}>{tt.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Field label={lang === "fr" ? "Marque *" : "Brand *"} value={form.brand} onChangeText={v => setForm(f => ({ ...f, brand: v }))} placeholder="Ex: Mercedes, Volvo, MAN..." />
              <Field label={lang === "fr" ? "Modèle *" : "Model *"} value={form.model} onChangeText={v => setForm(f => ({ ...f, model: v }))} placeholder="Ex: Actros, FH16..." />
              <Field label={lang === "fr" ? "Immatriculation *" : "License plate *"} value={form.licensePlate} onChangeText={v => setForm(f => ({ ...f, licensePlate: v.toUpperCase() }))} placeholder="AB-123-CD" autoCapitalize="characters" />
              <Field label={lang === "fr" ? "Année" : "Year"} value={form.year} onChangeText={v => setForm(f => ({ ...f, year: v }))} placeholder="2022" keyboardType="numeric" />
              <Field label={lang === "fr" ? "Couleur" : "Color"} value={form.color} onChangeText={v => setForm(f => ({ ...f, color: v }))} placeholder="Blanc, Orange..." />
            </>}

            {activeStep === 1 && <>
              <Field label={lang === "fr" ? "Tonnage maximum (tonnes) *" : "Max tonnage (tons) *"} value={form.maxTonnage} onChangeText={v => setForm(f => ({ ...f, maxTonnage: v }))} placeholder="3.5" keyboardType="decimal-pad" />
              <Field label={lang === "fr" ? "Poids max véhicule remorqué (t)" : "Max towed vehicle weight (t)"} value={form.maxVehicleWeight} onChangeText={v => setForm(f => ({ ...f, maxVehicleWeight: v }))} placeholder="2.5" keyboardType="decimal-pad" />
              <Field label={lang === "fr" ? "Longueur max véhicule (m)" : "Max vehicle length (m)"} value={form.maxVehicleLength} onChangeText={v => setForm(f => ({ ...f, maxVehicleLength: v }))} placeholder="4.8" keyboardType="decimal-pad" />
              <Field label={lang === "fr" ? "Largeur max véhicule (m)" : "Max vehicle width (m)"} value={form.maxVehicleWidth} onChangeText={v => setForm(f => ({ ...f, maxVehicleWidth: v }))} placeholder="2.1" keyboardType="decimal-pad" />
              <Field label={lang === "fr" ? "Longueur plateau (m)" : "Platform length (m)"} value={form.plateformLength} onChangeText={v => setForm(f => ({ ...f, plateformLength: v }))} placeholder="6.0" keyboardType="decimal-pad" />
              <Field label={lang === "fr" ? "Largeur plateau (m)" : "Platform width (m)"} value={form.plateformWidth} onChangeText={v => setForm(f => ({ ...f, plateformWidth: v }))} placeholder="2.1" keyboardType="decimal-pad" />
            </>}

            {activeStep === 2 && <>
              <Toggle label={lang === "fr" ? "Treuil (winch)" : "Winch"} value={form.hasWinch} onChange={v => setForm(f => ({ ...f, hasWinch: v }))} desc={lang === "fr" ? "Capable de treuiller des véhicules bloqués" : "Can winch stuck vehicles"} />
              <Toggle label="4x4 / Tout-terrain" value={form.hasFourWheelDrive} onChange={v => setForm(f => ({ ...f, hasFourWheelDrive: v }))} desc={lang === "fr" ? "Accès aux zones difficiles" : "Access to difficult terrain"} />
              <Toggle label={lang === "fr" ? "Bas-chargeur" : "Low loader"} value={form.hasLowLoader} onChange={v => setForm(f => ({ ...f, hasLowLoader: v }))} desc={lang === "fr" ? "Permet le chargement de véhicules bas" : "Loads low-clearance vehicles"} />
              <Field label={lang === "fr" ? "Notes additionnelles" : "Additional notes"} value={form.notes} onChangeText={v => setForm(f => ({ ...f, notes: v }))} placeholder={lang === "fr" ? "Informations particulières, équipements spéciaux..." : "Special equipment, notes..."} multiline />
            </>}
          </ScrollView>

          <View style={styles.modalFooter}>
            {activeStep > 0 && (
              <TouchableOpacity style={styles.prevBtn} onPress={() => setActiveStep(s => s - 1)}>
                <Text style={styles.prevBtnText}>{lang === "fr" ? "Précédent" : "Previous"}</Text>
              </TouchableOpacity>
            )}
            {activeStep < 2 ? (
              <TouchableOpacity style={styles.nextBtn} onPress={() => setActiveStep(s => s + 1)}>
                <Text style={styles.nextBtnText}>{lang === "fr" ? "Suivant" : "Next"}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={[styles.nextBtn, saving && { opacity: 0.7 }]} onPress={saveTruck} disabled={saving}>
                {saving ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.nextBtnText}>{lang === "fr" ? "Enregistrer" : "Save"}</Text>}
              </TouchableOpacity>
            )}
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function Field({ label, value, onChangeText, placeholder, keyboardType, multiline, autoCapitalize }: any) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.input, multiline && { height: 80, textAlignVertical: "top", paddingTop: 12 }]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType ?? "default"}
        multiline={multiline}
        autoCapitalize={autoCapitalize ?? "words"}
      />
    </View>
  );
}

function Toggle({ label, value, onChange, desc }: any) {
  return (
    <TouchableOpacity style={styles.toggleRow} onPress={() => onChange(!value)}>
      <View style={{ flex: 1 }}>
        <Text style={styles.toggleLabel}>{label}</Text>
        {desc && <Text style={styles.toggleDesc}>{desc}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        thumbColor={value ? colors.primary : "#888"}
        trackColor={{ false: colors.border, true: "rgba(255,107,53,0.4)" }}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, paddingBottom: 8 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.text },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  addBtnText: { color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  list: { padding: 16, gap: 12, paddingBottom: 40 },
  emptyState: { alignItems: "center", gap: 12, paddingTop: 80 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center" },
  emptyBtn: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12, marginTop: 8 },
  emptyBtnText: { color: "#FFF", fontFamily: "Inter_600SemiBold" },
  truckCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  truckHeader: { flexDirection: "row", gap: 12, marginBottom: 12 },
  truckIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center" },
  truckInfo: { flex: 1 },
  truckName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text },
  truckSub: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  truckPlate: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.primary, marginTop: 2 },
  truckActions: { gap: 8 },
  iconBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  truckStats: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  statItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  statText: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted },
  badge: { backgroundColor: "rgba(74,158,255,0.15)", borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: "rgba(74,158,255,0.3)" },
  badgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: colors.secondary },
  patrolRow: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
  patrolDot: { width: 8, height: 8, borderRadius: 4 },
  patrolText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted },
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.text },
  stepNav: { flexDirection: "row", padding: 16, gap: 8 },
  stepBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.surface, alignItems: "center" },
  stepBtnActive: { backgroundColor: colors.primary },
  stepBtnText: { fontSize: 12, fontFamily: "Inter_500Medium", color: colors.textMuted },
  stepBtnTextActive: { color: "#FFF" },
  modalBody: { padding: 20, paddingBottom: 40 },
  modalFooter: { flexDirection: "row", gap: 12, padding: 20, borderTopWidth: 1, borderTopColor: colors.border },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted, marginBottom: 6 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text, height: 48 },
  typeChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, marginRight: 8 },
  typeChipActive: { borderColor: colors.primary, backgroundColor: "rgba(255,107,53,0.1)" },
  typeChipText: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted },
  typeChipTextActive: { color: colors.primary },
  toggleRow: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  toggleLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.text },
  toggleDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, marginTop: 2 },
  prevBtn: { flex: 1, height: 50, backgroundColor: colors.surface, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  prevBtnText: { color: colors.text, fontFamily: "Inter_600SemiBold" },
  nextBtn: { flex: 2, height: 50, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  nextBtnText: { color: "#FFF", fontFamily: "Inter_600SemiBold" },
});
