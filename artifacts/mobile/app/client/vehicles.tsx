import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  Modal, TextInput, ActivityIndicator, Alert, ScrollView
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCarBrands, getModelsForBrand, formatPlate, validateFrenchPlate } from "@/lib/vehicleData";
import t from "@/lib/i18n";

type Vehicle = { id: string; brand: string; model: string; licensePlate: string; color?: string | null; year?: number | null };

export default function VehiclesScreen() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [saving, setSaving] = useState(false);
  const [showBrandPicker, setShowBrandPicker] = useState(false);
  const [showModelPicker, setShowModelPicker] = useState(false);
  const [brandSearch, setBrandSearch] = useState("");

  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [plate, setPlate] = useState("");
  const [color, setColor] = useState("");
  const [year, setYear] = useState("");

  const { data: vehicles = [], isLoading } = useQuery<Vehicle[]>({
    queryKey: ["vehicles"],
    queryFn: () => customFetch("/api/vehicles"),
  });

  const resetForm = () => { setBrand(""); setModel(""); setPlate(""); setColor(""); setYear(""); setEditing(null); };

  const openAdd = () => { resetForm(); setShowModal(true); };
  const openEdit = (v: Vehicle) => {
    setEditing(v); setBrand(v.brand); setModel(v.model);
    setPlate(v.licensePlate); setColor(v.color || ""); setYear(v.year?.toString() || "");
    setShowModal(true);
  };

  const handleSave = async () => {
    const plateCheck = validateFrenchPlate(plate);
    if (!brand || !model || !plate) { Alert.alert("Champs requis", "Marque, modèle et immatriculation sont obligatoires."); return; }
    if (!plateCheck.valid) { Alert.alert("Immatriculation invalide", plateCheck.message || "Format incorrect"); return; }
    setSaving(true);
    try {
      if (editing) {
        await customFetch(`/api/vehicles/${editing.id}`, { method: "PATCH", body: JSON.stringify({ brand, model, licensePlate: plate, color: color || undefined, year: year ? Number(year) : undefined }) });
      } else {
        await customFetch("/api/vehicles", { method: "POST", body: JSON.stringify({ brand, model, licensePlate: plate, color: color || undefined, year: year ? Number(year) : undefined }) });
      }
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      setShowModal(false);
      resetForm();
    } catch (e: any) {
      Alert.alert("Erreur", e?.data?.error || "Impossible de sauvegarder");
    } finally { setSaving(false); }
  };

  const handleDelete = (v: Vehicle) => {
    Alert.alert("Supprimer ce véhicule ?", `${v.brand} ${v.model} - ${v.licensePlate}`, [
      { text: "Annuler", style: "cancel" },
      { text: "Supprimer", style: "destructive", onPress: async () => {
        try {
          await customFetch(`/api/vehicles/${v.id}`, { method: "DELETE" });
          queryClient.invalidateQueries({ queryKey: ["vehicles"] });
        } catch {}
      }},
    ]);
  };

  const brands = getCarBrands().filter(b => b.toLowerCase().includes(brandSearch.toLowerCase()));
  const models = getModelsForBrand(brand);

  const renderVehicle = ({ item }: { item: Vehicle }) => (
    <View style={styles.vehicleCard}>
      <View style={styles.vehicleIcon}>
        <Feather name="truck" size={24} color={colors.primary} />
      </View>
      <View style={styles.vehicleInfo}>
        <Text style={styles.vehicleName}>{item.brand} {item.model}</Text>
        <Text style={styles.vehiclePlate}>{item.licensePlate}</Text>
        {item.color && <Text style={styles.vehicleDetail}>{item.color}{item.year ? ` • ${item.year}` : ""}</Text>}
      </View>
      <View style={styles.vehicleActions}>
        <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
          <Feather name="edit-2" size={18} color={colors.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
          <Feather name="trash-2" size={18} color={colors.status.rejected} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.client.vehicles.title}</Text>
        <TouchableOpacity style={styles.addButton} onPress={openAdd}>
          <Feather name="plus" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={i => i.id}
          renderItem={renderVehicle}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="truck" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>{t.client.vehicles.empty}</Text>
              <Text style={styles.emptySubtext}>{t.client.vehicles.emptySubtitle}</Text>
              <TouchableOpacity style={styles.emptyButton} onPress={openAdd}>
                <Text style={styles.emptyButtonText}>{t.client.vehicles.add}</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Add/Edit Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{editing ? t.common.edit : t.client.vehicles.add}</Text>
              <TouchableOpacity onPress={() => { setShowModal(false); resetForm(); }}>
                <Feather name="x" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>{t.client.vehicles.brand} *</Text>
                <TouchableOpacity style={styles.picker} onPress={() => setShowBrandPicker(true)}>
                  <Text style={[styles.pickerText, !brand && { color: colors.textMuted }]}>{brand || t.client.vehicles.selectBrand}</Text>
                  <Feather name="chevron-down" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>{t.client.vehicles.model} *</Text>
                {models.length > 0 ? (
                  <TouchableOpacity style={styles.picker} onPress={() => setShowModelPicker(true)} disabled={!brand}>
                    <Text style={[styles.pickerText, !model && { color: colors.textMuted }]}>{model || "Sélectionner un modèle"}</Text>
                    <Feather name="chevron-down" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                ) : (
                  <TextInput style={styles.input} value={model} onChangeText={setModel} placeholder={t.client.vehicles.enterModel} placeholderTextColor={colors.textMuted} />
                )}
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>{t.client.vehicles.plate} *</Text>
                <TextInput
                  style={styles.input} value={plate}
                  onChangeText={v => setPlate(formatPlate(v))}
                  placeholder={t.client.vehicles.enterPlate}
                  placeholderTextColor={colors.textMuted} autoCapitalize="characters"
                />
              </View>
              <View style={styles.row}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.label}>{t.client.vehicles.color}</Text>
                  <TextInput style={styles.input} value={color} onChangeText={setColor} placeholder="Ex: Blanc" placeholderTextColor={colors.textMuted} />
                </View>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.label}>{t.client.vehicles.year}</Text>
                  <TextInput style={styles.input} value={year} onChangeText={setYear} placeholder="Ex: 2020" placeholderTextColor={colors.textMuted} keyboardType="numeric" />
                </View>
              </View>
              <TouchableOpacity style={[styles.saveButton, saving && { opacity: 0.5 }]} onPress={handleSave} disabled={saving}>
                <Text style={styles.saveButtonText}>{saving ? t.common.loading : t.common.save}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Brand Picker Modal */}
      <Modal visible={showBrandPicker} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: "80%" }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choisir la marque</Text>
              <TouchableOpacity onPress={() => setShowBrandPicker(false)}>
                <Feather name="x" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <TextInput style={[styles.input, { marginBottom: 12 }]} value={brandSearch} onChangeText={setBrandSearch} placeholder="Rechercher..." placeholderTextColor={colors.textMuted} />
            <ScrollView>
              {brands.map(b => (
                <TouchableOpacity key={b} style={styles.pickerItem} onPress={() => { setBrand(b); setModel(""); setShowBrandPicker(false); setBrandSearch(""); }}>
                  <Text style={[styles.pickerItemText, brand === b && { color: colors.primary }]}>{b}</Text>
                  {brand === b && <Feather name="check" size={18} color={colors.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Model Picker Modal */}
      <Modal visible={showModelPicker} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: "70%" }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choisir le modèle</Text>
              <TouchableOpacity onPress={() => setShowModelPicker(false)}>
                <Feather name="x" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {models.map(m => (
                <TouchableOpacity key={m} style={styles.pickerItem} onPress={() => { setModel(m); setShowModelPicker(false); }}>
                  <Text style={[styles.pickerItemText, model === m && { color: colors.primary }]}>{m}</Text>
                  {model === m && <Feather name="check" size={18} color={colors.primary} />}
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={styles.pickerItem} onPress={() => { setModel(""); setShowModelPicker(false); }}>
                <Text style={styles.pickerItemText}>Saisir manuellement</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 24, paddingBottom: 16 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.text },
  addButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  list: { padding: 24, paddingTop: 0, gap: 12 },
  vehicleCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  vehicleIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center", marginRight: 16 },
  vehicleInfo: { flex: 1 },
  vehicleName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  vehiclePlate: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.primary, marginBottom: 2 },
  vehicleDetail: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted },
  vehicleActions: { flexDirection: "row", gap: 8 },
  actionBtn: { padding: 8 },
  emptyState: { alignItems: "center", justifyContent: "center", paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center", paddingHorizontal: 32 },
  emptyButton: { marginTop: 8, backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  emptyButtonText: { color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 15 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "90%" },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.text },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted, marginBottom: 8 },
  input: { height: 50, backgroundColor: colors.background, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text },
  picker: { height: 50, backgroundColor: colors.background, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pickerText: { fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text },
  pickerItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: colors.border },
  pickerItemText: { fontSize: 15, fontFamily: "Inter_400Regular", color: colors.text },
  row: { flexDirection: "row" },
  saveButton: { height: 56, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 8, marginBottom: 16 },
  saveButtonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
