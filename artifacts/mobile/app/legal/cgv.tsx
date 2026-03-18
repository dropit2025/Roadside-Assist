import React from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function CGVScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={s.container} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#F0EDE8" />
        </TouchableOpacity>
        <Text style={s.title}>CGV</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <Text style={s.updated}>Dernière mise à jour : mars 2026</Text>

        <Section title="1. Objet et champ d'application">
          Les présentes Conditions Générales de Vente (CGV) s'appliquent à toutes les transactions réalisées via l'application TOW&GO entre les Clients et les Prestataires de dépannage.
        </Section>

        <Section title="2. Prix et tarification">
          Les prix affichés sont en euros TTC et comprennent :{"\n"}• La prestation du dépanneur (prix HT × 1,3 = prix client HT){"\n"}• La TVA (20%) applicable{"\n"}• Les frais de service TOW&GO (20% + assurance 5€){"\n\n"}Le prix définitif est communiqué avant acceptation de la mission. En cas de conditions exceptionnelles (nuit, zone difficile d'accès), un supplément peut être appliqué avec accord préalable du Client.
        </Section>

        <Section title="3. Pré-autorisation et paiement">
          Au moment de la demande, une pré-autorisation (blocage) est effectuée sur la carte bancaire du Client. Ce montant n'est débité qu'après confirmation de l'exécution de la mission. En cas d'annulation gratuite, la pré-autorisation est libérée sous 3 à 5 jours ouvrés selon la banque.
        </Section>

        <Section title="4. Frais d'annulation — Client">
          {"• Annulation avant acceptation du prestataire : 0 €\n• Annulation après acceptation : 5 €\n• Annulation après départ du prestataire : max(15 €, 20% du prix)\n• Annulation à l'arrivée du prestataire (sur place) : 100% du prix"}
        </Section>

        <Section title="5. Annulation par le Prestataire">
          En cas d'annulation par le Prestataire après acceptation, aucun frais n'est facturé au Client. Un incident est enregistré sur le profil du Prestataire, impactant son taux d'acceptation et son score de dispatch.
        </Section>

        <Section title="6. Commission de la plateforme">
          TOW&GO perçoit une commission de 20% sur chaque transaction, ainsi que 5€ de frais d'assurance plateforme. Ces montants sont prélevés automatiquement via Stripe Connect lors de la capture du paiement.
        </Section>

        <Section title="7. Facturation et reçus">
          Un reçu électronique est émis automatiquement après chaque mission complétée et envoyé à l'adresse email du Client.
        </Section>

        <Section title="8. Litiges et réclamations">
          Tout litige doit être signalé dans l'application dans les 48h suivant la mission. TOW&GO agissant comme intermédiaire, les réclamations relatives à la qualité de la prestation sont traitées entre le Client et le Prestataire, TOW&GO facilitant la médiation.
        </Section>

        <Section title="9. Droit de rétractation">
          Conformément à l'article L.221-28 du Code de la consommation, le droit de rétractation ne s'applique pas aux prestations de service pleinement exécutées avant la fin du délai légal.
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
  title: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#F0EDE8" },
  body: { padding: 20, gap: 20, paddingBottom: 40 },
  updated: { fontSize: 12, color: "#8A8A9E", fontFamily: "Inter_400Regular", marginBottom: 4 },
  section: { gap: 8 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: "#D4A843" },
  sectionBody: { fontSize: 14, fontFamily: "Inter_400Regular", color: "#C8C5C0", lineHeight: 22 },
});
