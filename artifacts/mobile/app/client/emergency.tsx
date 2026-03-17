import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Modal, TextInput, ActivityIndicator, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { customFetch } from "@workspace/api-client-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import t from "@/lib/i18n";

type Contact = { id: string; name: string; phone: string };

export default function EmergencyContactsScreen() {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const { data: contacts = [], isLoading } = useQuery<Contact[]>({
    queryKey: ["emergencyContacts"],
    queryFn: () => customFetch("/api/emergency-contacts"),
  });

  const handleAdd = async () => {
    if (!name.trim() || !phone.trim()) { Alert.alert("Champs requis", "Nom et téléphone sont obligatoires."); return; }
    setSaving(true);
    try {
      await customFetch("/api/emergency-contacts", { method: "POST", body: JSON.stringify({ name: name.trim(), phone: phone.trim() }) });
      queryClient.invalidateQueries({ queryKey: ["emergencyContacts"] });
      setShowModal(false); setName(""); setPhone("");
    } catch (e: any) { Alert.alert("Erreur", e?.data?.error || "Impossible d'ajouter"); }
    finally { setSaving(false); }
  };

  const handleDelete = (c: Contact) => {
    Alert.alert("Supprimer ?", `Supprimer ${c.name} de vos contacts d'urgence ?`, [
      { text: "Annuler", style: "cancel" },
      { text: "Supprimer", style: "destructive", onPress: async () => {
        try { await customFetch(`/api/emergency-contacts/${c.id}`, { method: "DELETE" }); queryClient.invalidateQueries({ queryKey: ["emergencyContacts"] }); } catch {}
      }},
    ]);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.client.emergencyContacts.title}</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowModal(true)}>
          <Feather name="plus" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.infoBanner}>
        <Feather name="shield" size={16} color={colors.secondary} />
        <Text style={styles.infoText}>Ces contacts peuvent être notifiés lors d'une intervention.</Text>
      </View>

      {isLoading ? <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 60 }} /> : (
        <FlatList
          data={contacts}
          keyExtractor={i => i.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.contactCard}>
              <View style={styles.contactAvatar}>
                <Text style={styles.contactInitial}>{item.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactName}>{item.name}</Text>
                <Text style={styles.contactPhone}>{item.phone}</Text>
              </View>
              <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteBtn}>
                <Feather name="trash-2" size={18} color={colors.status.rejected} />
              </TouchableOpacity>
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="users" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>{t.client.emergencyContacts.empty}</Text>
              <Text style={styles.emptySubtext}>{t.client.emergencyContacts.emptySubtitle}</Text>
            </View>
          }
        />
      )}

      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t.client.emergencyContacts.add}</Text>
              <TouchableOpacity onPress={() => { setShowModal(false); setName(""); setPhone(""); }}>
                <Feather name="x" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t.client.emergencyContacts.name}</Text>
              <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Ex: Marie Dupont" placeholderTextColor={colors.textMuted} />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t.client.emergencyContacts.phone}</Text>
              <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="Ex: +33 6 12 34 56 78" placeholderTextColor={colors.textMuted} keyboardType="phone-pad" />
            </View>
            <TouchableOpacity style={[styles.saveButton, saving && { opacity: 0.5 }]} onPress={handleAdd} disabled={saving}>
              <Text style={styles.saveButtonText}>{saving ? t.common.loading : t.common.save}</Text>
            </TouchableOpacity>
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
  infoBanner: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(74,158,255,0.08)", borderRadius: 12, margin: 24, marginTop: 0, padding: 12 },
  infoText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.secondary, flex: 1 },
  list: { padding: 24, paddingTop: 0, gap: 12 },
  contactCard: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  contactAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginRight: 16 },
  contactInitial: { fontSize: 18, fontFamily: "Inter_700Bold", color: "#FFF" },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 4 },
  contactPhone: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  deleteBtn: { padding: 8 },
  emptyState: { alignItems: "center", justifyContent: "center", paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: colors.text },
  emptySubtext: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center", paddingHorizontal: 32 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  modalTitle: { fontSize: 20, fontFamily: "Inter_700Bold", color: colors.text },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted, marginBottom: 8 },
  input: { height: 50, backgroundColor: colors.background, borderRadius: 12, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 16, fontSize: 15, color: colors.text, fontFamily: "Inter_400Regular" },
  saveButton: { height: 56, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 8, marginBottom: 8 },
  saveButtonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
});
