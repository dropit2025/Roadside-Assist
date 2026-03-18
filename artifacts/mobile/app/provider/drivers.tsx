import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput,
  Modal, ActivityIndicator, Alert, RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@workspace/api-client-react";

interface Driver {
  driver: {
    id: string;
    userId: string;
    providerId: string;
    truckId: string | null;
    licenseNumber: string | null;
    licenseExpiry: string | null;
    status: "active" | "inactive" | "suspended";
    isOnDuty: boolean;
  };
  user: { id: string; fullName: string; email: string; phone: string | null; role: string } | null;
  truck: { id: string; name: string; licensePlate: string; type: string } | null;
}

interface TowTruck {
  id: string;
  name: string;
  licensePlate: string;
  type: string;
}

const EMPTY_FORM = {
  fullName: "", email: "", password: "", phone: "",
  truckId: "", licenseNumber: "", licenseExpiry: "",
};

export default function DriversScreen() {
  const { lang } = useLanguage();
  const { token } = useAuth();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [trucks, setTrucks] = useState<TowTruck[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const t = {
    title: lang === "fr" ? "Mes chauffeurs" : "My Drivers",
    add: lang === "fr" ? "Ajouter un chauffeur" : "Add Driver",
    empty: lang === "fr" ? "Aucun chauffeur enregistré" : "No drivers registered",
    emptyDesc: lang === "fr" ? "Créez des comptes chauffeurs pour chaque véhicule de votre flotte." : "Create driver accounts for each vehicle in your fleet.",
    onDuty: lang === "fr" ? "En service" : "On Duty",
    offDuty: lang === "fr" ? "Hors service" : "Off Duty",
    status: lang === "fr" ? "Statut" : "Status",
    truck: lang === "fr" ? "Véhicule assigné" : "Assigned Truck",
    noTruck: lang === "fr" ? "Aucun véhicule" : "No vehicle",
    deleteConfirm: lang === "fr" ? "Retirer ce chauffeur ?" : "Remove this driver?",
    deleteWarning: lang === "fr" ? "Le compte restera actif mais ne sera plus lié à votre entreprise." : "The account will remain but be unlinked from your company.",
    yes: lang === "fr" ? "Oui, retirer" : "Yes, remove",
    cancel: lang === "fr" ? "Annuler" : "Cancel",
  };

  const fetchData = useCallback(async () => {
    try {
      const [driversRes, trucksRes] = await Promise.all([
        fetch(`${getApiUrl()}/drivers`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${getApiUrl()}/tow-trucks`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (driversRes.ok) setDrivers(await driversRes.json());
      if (trucksRes.ok) setTrucks(await trucksRes.json());
    } catch {}
  }, [token]);

  useEffect(() => { fetchData().finally(() => setLoading(false)); }, [fetchData]);

  const onRefresh = async () => { setRefreshing(true); await fetchData(); setRefreshing(false); };

  const addDriver = async () => {
    if (!form.fullName || !form.email || !form.password) {
      Alert.alert(lang === "fr" ? "Champs manquants" : "Missing fields", lang === "fr" ? "Nom, email et mot de passe sont requis." : "Name, email and password are required.");
      return;
    }
    if (form.password.length < 6) {
      Alert.alert(lang === "fr" ? "Mot de passe trop court" : "Password too short", lang === "fr" ? "Au moins 6 caractères requis." : "At least 6 characters required.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`${getApiUrl()}/drivers`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          phone: form.phone || undefined,
          truckId: form.truckId || undefined,
          licenseNumber: form.licenseNumber || undefined,
          licenseExpiry: form.licenseExpiry || undefined,
        }),
      });
      if (res.ok) {
        setShowModal(false);
        setForm(EMPTY_FORM);
        await fetchData();
        Alert.alert(
          lang === "fr" ? "Chauffeur créé !" : "Driver created!",
          lang === "fr" ? `Compte créé pour ${form.fullName}. Il peut se connecter avec ${form.email} et le mot de passe fourni.` : `Account created for ${form.fullName}. They can log in with ${form.email} and the provided password.`
        );
      } else {
        const err = await res.json();
        Alert.alert("Erreur", err.error || "Failed to create driver");
      }
    } catch {
      Alert.alert("Erreur", lang === "fr" ? "Impossible de créer le chauffeur" : "Failed to create driver");
    }
    setSaving(false);
  };

  const removeDriver = (driver: Driver) => {
    Alert.alert(t.deleteConfirm, t.deleteWarning, [
      { text: t.cancel, style: "cancel" },
      {
        text: t.yes, style: "destructive", onPress: async () => {
          try {
            await fetch(`${getApiUrl()}/drivers/${driver.driver.id}`, {
              method: "DELETE",
              headers: { Authorization: `Bearer ${token}` },
            });
            await fetchData();
          } catch {}
        },
      },
    ]);
  };

  const getStatusColor = (status: string) => {
    if (status === "active") return colors.status.accepted;
    if (status === "suspended") return colors.status.rejected;
    return colors.textMuted;
  };

  if (loading) return (
    <SafeAreaView style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} />
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.title}</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Feather name="user-plus" size={18} color="#FFF" />
          <Text style={styles.addBtnText}>{lang === "fr" ? "Ajouter" : "Add"}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {drivers.length === 0 ? (
          <View style={styles.emptyState}>
            <Feather name="users" size={48} color={colors.textMuted} />
            <Text style={styles.emptyTitle}>{t.empty}</Text>
            <Text style={styles.emptyDesc}>{t.emptyDesc}</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => setShowModal(true)}>
              <Text style={styles.emptyBtnText}>{t.add}</Text>
            </TouchableOpacity>
          </View>
        ) : drivers.map((item, idx) => (
          <View key={idx} style={styles.driverCard}>
            <View style={styles.driverHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.user?.fullName?.charAt(0).toUpperCase() ?? "?"}</Text>
              </View>
              <View style={styles.driverInfo}>
                <Text style={styles.driverName}>{item.user?.fullName ?? "—"}</Text>
                <Text style={styles.driverEmail}>{item.user?.email ?? "—"}</Text>
                {item.user?.phone && <Text style={styles.driverPhone}>{item.user.phone}</Text>}
              </View>
              <TouchableOpacity onPress={() => removeDriver(item)} style={styles.removeBtn}>
                <Feather name="user-x" size={16} color={colors.status.rejected} />
              </TouchableOpacity>
            </View>

            <View style={styles.driverDetails}>
              <View style={styles.detailRow}>
                <Feather name="truck" size={14} color={colors.textMuted} />
                <Text style={styles.detailText}>
                  {item.truck ? `${item.truck.name} — ${item.truck.licensePlate}` : t.noTruck}
                </Text>
              </View>
              {item.driver.licenseNumber && (
                <View style={styles.detailRow}>
                  <Feather name="credit-card" size={14} color={colors.textMuted} />
                  <Text style={styles.detailText}>{lang === "fr" ? "Permis" : "License"}: {item.driver.licenseNumber}</Text>
                </View>
              )}
            </View>

            <View style={styles.statusRow}>
              <View style={[styles.statusDot, { backgroundColor: item.driver.isOnDuty ? colors.status.accepted : colors.textMuted }]} />
              <Text style={[styles.statusText, { color: item.driver.isOnDuty ? colors.status.accepted : colors.textMuted }]}>
                {item.driver.isOnDuty ? t.onDuty : t.offDuty}
              </Text>
              <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(item.driver.status)}20` }]}>
                <Text style={[styles.statusBadgeText, { color: getStatusColor(item.driver.status) }]}>{item.driver.status}</Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t.add}</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Feather name="x" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} keyboardShouldPersistTaps="handled">
            <View style={styles.infoBox}>
              <Feather name="info" size={16} color={colors.secondary} />
              <Text style={styles.infoText}>
                {lang === "fr"
                  ? "Un compte chauffeur sera créé avec ces informations. Le chauffeur peut se connecter avec son email et mot de passe pour recevoir des missions."
                  : "A driver account will be created with this info. The driver can log in with their email and password to receive missions."}
              </Text>
            </View>

            <Field label={lang === "fr" ? "Nom complet *" : "Full name *"} value={form.fullName} onChange={v => setForm(f => ({ ...f, fullName: v }))} placeholder="Jean Martin" />
            <Field label="Email *" value={form.email} onChange={v => setForm(f => ({ ...f, email: v.toLowerCase() }))} placeholder="chauffeur@depot.fr" keyboardType="email-address" autoCapitalize="none" />
            <View style={{ marginBottom: 14 }}>
              <Text style={styles.fieldLabel}>{lang === "fr" ? "Mot de passe *" : "Password *"}</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[styles.input, { flex: 1, borderWidth: 0 }]}
                  value={form.password}
                  onChangeText={v => setForm(f => ({ ...f, password: v }))}
                  placeholder="Min. 6 caractères"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={{ padding: 10 }}>
                  <Feather name={showPassword ? "eye-off" : "eye"} size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>
            <Field label={lang === "fr" ? "Téléphone" : "Phone"} value={form.phone} onChange={v => setForm(f => ({ ...f, phone: v }))} placeholder="+33 6 12 34 56 78" keyboardType="phone-pad" />
            <Field label={lang === "fr" ? "N° Permis de conduire" : "Driver's license #"} value={form.licenseNumber} onChange={v => setForm(f => ({ ...f, licenseNumber: v }))} placeholder="123456789012" />
            <Field label={lang === "fr" ? "Expiration permis" : "License expiry"} value={form.licenseExpiry} onChange={v => setForm(f => ({ ...f, licenseExpiry: v }))} placeholder="2028-12-31" />

            <Text style={styles.fieldLabel}>{lang === "fr" ? "Véhicule assigné" : "Assigned vehicle"}</Text>
            <View style={styles.truckSelector}>
              <TouchableOpacity
                style={[styles.truckOption, form.truckId === "" && styles.truckOptionSelected]}
                onPress={() => setForm(f => ({ ...f, truckId: "" }))}
              >
                <Text style={[styles.truckOptionText, form.truckId === "" && styles.truckOptionTextSelected]}>
                  {lang === "fr" ? "Aucun" : "None"}
                </Text>
              </TouchableOpacity>
              {trucks.map(truck => (
                <TouchableOpacity
                  key={truck.id}
                  style={[styles.truckOption, form.truckId === truck.id && styles.truckOptionSelected]}
                  onPress={() => setForm(f => ({ ...f, truckId: truck.id }))}
                >
                  <Feather name="truck" size={14} color={form.truckId === truck.id ? colors.primary : colors.textMuted} />
                  <Text style={[styles.truckOptionText, form.truckId === truck.id && styles.truckOptionTextSelected]}>
                    {truck.name}
                  </Text>
                  <Text style={styles.truckOptionPlate}>{truck.licensePlate}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
              <Text style={styles.cancelBtnText}>{t.cancel}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.saveBtn, saving && { opacity: 0.7 }]} onPress={addDriver} disabled={saving}>
              {saving ? <ActivityIndicator color="#FFF" size="small" /> : <Text style={styles.saveBtnText}>{lang === "fr" ? "Créer le compte" : "Create account"}</Text>}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function Field({ label, value, onChange, placeholder, keyboardType, autoCapitalize }: any) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        keyboardType={keyboardType ?? "default"}
        autoCapitalize={autoCapitalize ?? "words"}
      />
    </View>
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
  driverCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  driverHeader: { flexDirection: "row", gap: 12, marginBottom: 10 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 20, fontFamily: "Inter_700Bold", color: "#FFF" },
  driverInfo: { flex: 1 },
  driverName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text },
  driverEmail: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  driverPhone: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  removeBtn: { width: 36, height: 36, borderRadius: 8, backgroundColor: "rgba(239,68,68,0.1)", alignItems: "center", justifyContent: "center" },
  driverDetails: { gap: 6, marginBottom: 10 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  detailText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { flex: 1, fontSize: 13, fontFamily: "Inter_500Medium" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.text },
  modalBody: { padding: 20, paddingBottom: 40 },
  modalFooter: { flexDirection: "row", gap: 12, padding: 20, borderTopWidth: 1, borderTopColor: colors.border },
  infoBox: { flexDirection: "row", gap: 10, backgroundColor: "rgba(74,158,255,0.1)", borderRadius: 10, padding: 12, marginBottom: 20, borderWidth: 1, borderColor: "rgba(74,158,255,0.3)" },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: colors.secondary, lineHeight: 18 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted, marginBottom: 6 },
  input: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text, height: 48 },
  passwordRow: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 10 },
  truckSelector: { gap: 8, marginBottom: 14 },
  truckOption: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  truckOptionSelected: { borderColor: colors.primary, backgroundColor: "rgba(255,107,53,0.08)" },
  truckOptionText: { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted },
  truckOptionTextSelected: { color: colors.primary },
  truckOptionPlate: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.textMuted },
  cancelBtn: { flex: 1, height: 50, backgroundColor: colors.surface, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  cancelBtnText: { color: colors.text, fontFamily: "Inter_600SemiBold" },
  saveBtn: { flex: 2, height: 50, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  saveBtnText: { color: "#FFF", fontFamily: "Inter_600SemiBold" },
});
