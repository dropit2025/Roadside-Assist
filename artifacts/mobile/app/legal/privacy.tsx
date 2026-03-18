import React from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function PrivacyScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={s.container} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#F0EDE8" />
        </TouchableOpacity>
        <Text style={s.title}>Politique de confidentialité</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <Text style={s.updated}>Dernière mise à jour : mars 2026</Text>

        <Section title="1. Responsable du traitement">
          {"TOW&GO SAS est responsable du traitement de vos données personnelles.\nContact DPO : contact@towandgo.fr"}
        </Section>

        <Section title="2. Données collectées">
          {"Nous collectons les données suivantes :\n• Données d'identification : nom, prénom, email, téléphone\n• Données de localisation : position GPS (uniquement pendant une mission active)\n• Données de véhicule : immatriculation, modèle\n• Données de paiement : traitées via Stripe (nous ne stockons aucun numéro de carte)\n• Données de prestataire : documents professionnels, SIRET, assurance RC Pro\n• Données techniques : logs d'utilisation, tokens de notification push"}
        </Section>

        <Section title="3. Finalités du traitement">
          {"Vos données sont utilisées pour :\n• Fournir le service de mise en relation\n• Géolocaliser et dispatcher les prestataires\n• Traiter les paiements sécurisés\n• Envoyer des notifications liées à votre mission\n• Améliorer la qualité du service\n• Respecter nos obligations légales"}
        </Section>

        <Section title="4. Base légale">
          {"• Exécution du contrat (art. 6.1.b RGPD) : pour les données nécessaires au service\n• Intérêt légitime (art. 6.1.f RGPD) : pour la sécurité et la prévention des fraudes\n• Consentement (art. 6.1.a RGPD) : pour les notifications push"}
        </Section>

        <Section title="5. Localisation GPS">
          La localisation GPS des Clients est collectée uniquement lors d'une demande de dépannage active. La localisation des Prestataires est collectée lorsqu'ils sont en service (mode « En ligne »). Aucune donnée de localisation n'est conservée au-delà de la durée de la mission.
        </Section>

        <Section title="6. Partage des données">
          {"Vos données peuvent être partagées avec :\n• Stripe Inc. : traitement des paiements\n• Expo Inc. (notifications push)\n• Replit Inc. : hébergement de l'infrastructure\n\nNous ne vendons jamais vos données à des tiers à des fins commerciales."}
        </Section>

        <Section title="7. Conservation des données">
          {"• Données de compte : durée de vie du compte + 3 ans après clôture\n• Données de mission : 5 ans (obligations comptables)\n• Logs de sécurité : 1 an\n• Données de localisation : supprimées à la fin de chaque mission"}
        </Section>

        <Section title="8. Vos droits (RGPD)">
          {"Vous disposez des droits suivants :\n• Droit d'accès à vos données\n• Droit de rectification\n• Droit à l'effacement (« droit à l'oubli »)\n• Droit à la portabilité\n• Droit d'opposition au traitement\n• Droit de retrait du consentement\n\nPour exercer vos droits : contact@towandgo.fr\nDélai de réponse : 30 jours maximum."}
        </Section>

        <Section title="9. Sécurité des données">
          Nous mettons en œuvre des mesures techniques et organisationnelles adaptées : chiffrement TLS, hachage bcrypt des mots de passe (facteur 12), tokens JWT à durée limitée, rate limiting, journaux de sécurité.
        </Section>

        <Section title="10. Réclamation">
          {"Si vous estimez que vos droits ne sont pas respectés, vous pouvez déposer une réclamation auprès de la CNIL :\nwww.cnil.fr — 3 place de Fontenoy, 75007 Paris"}
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      <Text style={s.sectionBody}>{children}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#08080C" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "rgba(212,168,67,0.15)" },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#F0EDE8" },
  body: { padding: 20, gap: 20, paddingBottom: 40 },
  updated: { fontSize: 12, color: "#8A8A9E", fontFamily: "Inter_400Regular", marginBottom: 4 },
  section: { gap: 8 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#D4A843" },
  sectionBody: { fontSize: 14, fontFamily: "Inter_400Regular", color: "#C8C5C0", lineHeight: 22 },
});
