import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Modal, ActivityIndicator, Alert, RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@workspace/api-client-react";

const REQUIRED_DOCS = [
  {
    type: "kbis",
    label: "K-bis / Extrait d'immatriculation",
    labelEn: "K-bis / Business registration",
    desc: "Extrait du registre du commerce (moins de 3 mois)",
    descEn: "Extract from commercial register (less than 3 months old)",
    icon: "file-text",
    required: true,
  },
  {
    type: "professional_insurance",
    label: "Attestation d'assurance professionnelle",
    labelEn: "Professional insurance certificate",
    desc: "Assurance responsabilité civile professionnelle en cours de validité",
    descEn: "Valid professional liability insurance",
    icon: "shield",
    required: true,
  },
  {
    type: "professional_card",
    label: "Carte professionnelle de dépanneur",
    labelEn: "Professional tow operator card",
    desc: "Carte délivrée par la préfecture (obligatoire pour exercer)",
    descEn: "Card issued by the prefecture (required to operate)",
    icon: "credit-card",
    required: true,
  },
  {
    type: "driving_license",
    label: "Permis de conduire (C ou CE)",
    labelEn: "Driving license (C or CE)",
    desc: "Permis poids lourds en cours de validité",
    descEn: "Valid heavy vehicle driving license",
    icon: "user-check",
    required: false,
  },
  {
    type: "vehicle_registration",
    label: "Carte grise de dépanneuse",
    labelEn: "Tow truck registration card",
    desc: "Document d'immatriculation de votre véhicule de dépannage",
    descEn: "Registration document for your tow truck",
    icon: "file",
    required: false,
  },
  {
    type: "agreement",
    label: "Agrément préfectoral",
    labelEn: "Prefecture agreement",
    desc: "Agrément obligatoire dans certains départements",
    descEn: "Required agreement in some departments",
    icon: "award",
    required: false,
  },
];

interface ProviderDocument {
  id: string;
  type: string;
  label: string;
  fileName: string | null;
  status: "pending" | "approved" | "rejected";
  rejectionReason: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export default function DocumentsScreen() {
  const { lang } = useLanguage();
  const { token } = useAuth();
  const [docs, setDocs] = useState<ProviderDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [selectedDocType, setSelectedDocType] = useState<typeof REQUIRED_DOCS[0] | null>(null);
  const [saving, setSaving] = useState(false);
  const [docNote, setDocNote] = useState("");

  const t = {
    title: lang === "fr" ? "Documents légaux" : "Legal Documents",
    subtitle: lang === "fr" ? "Ces documents sont requis pour exercer légalement votre activité de dépannage." : "These documents are required to legally operate as a tow service.",
    required: lang === "fr" ? "Obligatoire" : "Required",
    optional: lang === "fr" ? "Optionnel" : "Optional",
    upload: lang === "fr" ? "Fournir le document" : "Provide document",
    replace: lang === "fr" ? "Remplacer" : "Replace",
    pending: lang === "fr" ? "En attente de validation" : "Awaiting review",
    approved: lang === "fr" ? "Validé ✓" : "Approved ✓",
    rejected: lang === "fr" ? "Refusé" : "Rejected",
    completeTitle: lang === "fr" ? "Dossier complet !" : "Documents complete!",
    completeDesc: lang === "fr" ? "Tous vos documents obligatoires ont été validés." : "All required documents have been approved.",
    incompleteTitle: lang === "fr" ? "Dossier incomplet" : "Incomplete documents",
    incompleteDesc: lang === "fr" ? "Fournissez tous les documents obligatoires pour activer votre compte." : "Provide all required documents to activate your account.",
    submitTitle: lang === "fr" ? "Soumettre le document" : "Submit document",
    submitDesc: lang === "fr" ? "En production, vous joindriez le fichier ici. Pour cette version démo, confirmez que vous possédez ce document." : "In production, you would attach the file here. For this demo, confirm you have this document.",
    confirmDoc: lang === "fr" ? "Je confirme posséder ce document" : "I confirm I have this document",
    cancel: lang === "fr" ? "Annuler" : "Cancel",
  };

  const fetchDocs = useCallback(async () => {
    try {
      const res = await fetch(`${getApiUrl()}/provider-documents`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setDocs(await res.json());
    } catch {}
  }, [token]);

  useEffect(() => { fetchDocs().finally(() => setLoading(false)); }, [fetchDocs]);

  const onRefresh = async () => { setRefreshing(true); await fetchDocs(); setRefreshing(false); };

  const openUpload = (docType: typeof REQUIRED_DOCS[0]) => {
    setSelectedDocType(docType);
    setDocNote("");
    setShowModal(true);
  };

  const submitDocument = async () => {
    if (!selectedDocType) return;
    setSaving(true);
    try {
      const label = lang === "fr" ? selectedDocType.label : selectedDocType.labelEn;
      const existingDoc = docs.find(d => d.type === selectedDocType.type);
      if (existingDoc) {
        await fetch(`${getApiUrl()}/provider-documents/${existingDoc.id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      const res = await fetch(`${getApiUrl()}/provider-documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          type: selectedDocType.type,
          label,
          fileUrl: `demo://document/${selectedDocType.type}/${Date.now()}`,
          fileName: `${selectedDocType.type}_document.pdf`,
          mimeType: "application/pdf",
        }),
      });
      if (res.ok) {
        setShowModal(false);
        await fetchDocs();
      } else {
        const err = await res.json();
        Alert.alert("Erreur", err.error);
      }
    } catch {
      Alert.alert("Erreur", lang === "fr" ? "Impossible de soumettre" : "Failed to submit");
    }
    setSaving(false);
  };

  const getDocForType = (type: string) => docs.find(d => d.type === type);
  const allRequired = REQUIRED_DOCS.filter(d => d.required);
  const completedRequired = allRequired.filter(d => getDocForType(d.type)?.status === "approved");
  const isComplete = completedRequired.length === allRequired.length;

  const getStatusColor = (status: string) => {
    if (status === "approved") return colors.status.accepted;
    if (status === "rejected") return colors.status.rejected;
    return "#F59E0B";
  };

  const getStatusText = (status: string) => {
    if (status === "approved") return t.approved;
    if (status === "rejected") return t.rejected;
    return t.pending;
  };

  if (loading) return (
    <SafeAreaView style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} />
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <Text style={styles.title}>{t.title}</Text>
          <Text style={styles.subtitle}>{t.subtitle}</Text>
        </View>

        <View style={[styles.statusBanner, { backgroundColor: isComplete ? "rgba(34,197,94,0.1)" : "rgba(251,191,36,0.1)", borderColor: isComplete ? colors.status.accepted : "#F59E0B" }]}>
          <Feather name={isComplete ? "check-circle" : "alert-circle"} size={20} color={isComplete ? colors.status.accepted : "#F59E0B"} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.bannerTitle, { color: isComplete ? colors.status.accepted : "#F59E0B" }]}>
              {isComplete ? t.completeTitle : t.incompleteTitle}
            </Text>
            <Text style={styles.bannerDesc}>
              {isComplete ? t.completeDesc : `${completedRequired.length}/${allRequired.length} ${lang === "fr" ? "documents obligatoires validés" : "required documents approved"}`}
            </Text>
          </View>
        </View>

        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${(completedRequired.length / allRequired.length) * 100}%` }]} />
        </View>

        <Text style={styles.sectionTitle}>{lang === "fr" ? "Documents obligatoires" : "Required documents"}</Text>
        {REQUIRED_DOCS.filter(d => d.required).map(docDef => {
          const existingDoc = getDocForType(docDef.type);
          return (
            <DocCard
              key={docDef.type}
              docDef={docDef}
              existingDoc={existingDoc}
              lang={lang}
              t={t}
              getStatusColor={getStatusColor}
              getStatusText={getStatusText}
              onUpload={() => openUpload(docDef)}
            />
          );
        })}

        <Text style={[styles.sectionTitle, { marginTop: 8 }]}>{lang === "fr" ? "Documents optionnels" : "Optional documents"}</Text>
        {REQUIRED_DOCS.filter(d => !d.required).map(docDef => {
          const existingDoc = getDocForType(docDef.type);
          return (
            <DocCard
              key={docDef.type}
              docDef={docDef}
              existingDoc={existingDoc}
              lang={lang}
              t={t}
              getStatusColor={getStatusColor}
              getStatusText={getStatusText}
              onUpload={() => openUpload(docDef)}
            />
          );
        })}
      </ScrollView>

      <Modal visible={showModal} animationType="slide" presentationStyle="formSheet">
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t.submitTitle}</Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <Feather name="x" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={styles.modalBody}>
            {selectedDocType && (
              <>
                <View style={styles.docIconLarge}>
                  <Feather name={selectedDocType.icon as any} size={32} color={colors.primary} />
                </View>
                <Text style={styles.docModalTitle}>{lang === "fr" ? selectedDocType.label : selectedDocType.labelEn}</Text>
                <Text style={styles.docModalDesc}>{lang === "fr" ? selectedDocType.desc : selectedDocType.descEn}</Text>
                <View style={styles.uploadPlaceholder}>
                  <Feather name="upload-cloud" size={36} color={colors.textMuted} />
                  <Text style={styles.uploadPlaceholderText}>
                    {lang === "fr" ? "Zone de téléchargement de fichier" : "File upload area"}
                  </Text>
                  <Text style={styles.uploadPlaceholderSubtext}>
                    {lang === "fr" ? "PDF, JPG, PNG — max 10 Mo" : "PDF, JPG, PNG — max 10 MB"}
                  </Text>
                </View>
                <View style={styles.demoNotice}>
                  <Feather name="info" size={14} color={colors.secondary} />
                  <Text style={styles.demoNoticeText}>{t.submitDesc}</Text>
                </View>
              </>
            )}
          </ScrollView>
          <View style={styles.modalFooter}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
              <Text style={styles.cancelBtnText}>{t.cancel}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.confirmBtn, saving && { opacity: 0.7 }]} onPress={submitDocument} disabled={saving}>
              {saving ? <ActivityIndicator color="#FFF" size="small" /> : (
                <>
                  <Feather name="check" size={16} color="#FFF" />
                  <Text style={styles.confirmBtnText}>{t.confirmDoc}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function DocCard({ docDef, existingDoc, lang, t, getStatusColor, getStatusText, onUpload }: any) {
  return (
    <View style={styles.docCard}>
      <View style={styles.docCardHeader}>
        <View style={styles.docIcon}>
          <Feather name={docDef.icon} size={20} color={existingDoc ? getStatusColor(existingDoc.status) : colors.textMuted} />
        </View>
        <View style={styles.docInfo}>
          <Text style={styles.docLabel}>{lang === "fr" ? docDef.label : docDef.labelEn}</Text>
          <Text style={styles.docDesc}>{lang === "fr" ? docDef.desc : docDef.descEn}</Text>
        </View>
        {docDef.required && <View style={styles.reqBadge}><Text style={styles.reqBadgeText}>{t.required}</Text></View>}
      </View>

      {existingDoc ? (
        <View style={styles.docStatus}>
          <View style={[styles.statusPill, { backgroundColor: `${getStatusColor(existingDoc.status)}20` }]}>
            <Text style={[styles.statusPillText, { color: getStatusColor(existingDoc.status) }]}>
              {getStatusText(existingDoc.status)}
            </Text>
          </View>
          {existingDoc.status === "rejected" && existingDoc.rejectionReason && (
            <Text style={styles.rejectionReason}>{existingDoc.rejectionReason}</Text>
          )}
          <TouchableOpacity style={styles.replaceBtn} onPress={onUpload}>
            <Feather name="refresh-cw" size={14} color={colors.textMuted} />
            <Text style={styles.replaceBtnText}>{t.replace}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.uploadBtn} onPress={onUpload}>
          <Feather name="upload" size={16} color={colors.primary} />
          <Text style={styles.uploadBtnText}>{t.upload}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  header: { marginBottom: 20 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 6 },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted },
  statusBanner: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  bannerTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  bannerDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },
  progressBar: { height: 4, backgroundColor: colors.border, borderRadius: 2, marginBottom: 24, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: colors.primary, borderRadius: 2 },
  sectionTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 },
  docCard: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.border },
  docCardHeader: { flexDirection: "row", gap: 10, marginBottom: 10 },
  docIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  docInfo: { flex: 1 },
  docLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: colors.text, marginBottom: 2 },
  docDesc: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted },
  reqBadge: { backgroundColor: "rgba(239,68,68,0.1)", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: "flex-start" },
  reqBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", color: colors.status.rejected },
  docStatus: { gap: 8 },
  statusPill: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8, alignSelf: "flex-start" },
  statusPillText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  rejectionReason: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.status.rejected },
  replaceBtn: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" },
  replaceBtnText: { fontSize: 13, fontFamily: "Inter_500Medium", color: colors.textMuted },
  uploadBtn: { flexDirection: "row", alignItems: "center", gap: 8, justifyContent: "center", borderWidth: 1, borderColor: colors.primary, borderRadius: 8, paddingVertical: 8, borderStyle: "dashed" },
  uploadBtnText: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.primary },
  modal: { flex: 1, backgroundColor: colors.background },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  modalTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.text },
  modalBody: { padding: 20, paddingBottom: 40, alignItems: "center" },
  modalFooter: { flexDirection: "row", gap: 12, padding: 20, borderTopWidth: 1, borderTopColor: colors.border },
  docIconLarge: { width: 80, height: 80, borderRadius: 20, backgroundColor: "rgba(255,107,53,0.1)", alignItems: "center", justifyContent: "center", marginBottom: 16 },
  docModalTitle: { fontSize: 18, fontFamily: "Inter_700Bold", color: colors.text, textAlign: "center", marginBottom: 8 },
  docModalDesc: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, textAlign: "center", marginBottom: 24 },
  uploadPlaceholder: { width: "100%", borderWidth: 2, borderColor: colors.border, borderStyle: "dashed", borderRadius: 16, padding: 32, alignItems: "center", gap: 8, marginBottom: 16 },
  uploadPlaceholderText: { fontSize: 15, fontFamily: "Inter_500Medium", color: colors.textMuted },
  uploadPlaceholderSubtext: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted },
  demoNotice: { flexDirection: "row", gap: 8, backgroundColor: "rgba(74,158,255,0.1)", borderRadius: 10, padding: 12, borderWidth: 1, borderColor: "rgba(74,158,255,0.3)" },
  demoNoticeText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", color: colors.secondary },
  cancelBtn: { flex: 1, height: 50, backgroundColor: colors.surface, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  cancelBtnText: { color: colors.text, fontFamily: "Inter_600SemiBold" },
  confirmBtn: { flex: 2, height: 50, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  confirmBtnText: { color: "#FFF", fontFamily: "Inter_600SemiBold" },
});
