import React from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function CGUScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={s.container} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#F0EDE8" />
        </TouchableOpacity>
        <Text style={s.title}>CGU</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <Text style={s.updated}>Dernière mise à jour : mars 2026</Text>

        <Section title="1. Objet">
          Les présentes Conditions Générales d'Utilisation (CGU) régissent l'accès et l'utilisation de l'application TOW&GO, plateforme de mise en relation entre des particuliers en panne de véhicule (ci-après « Clients ») et des prestataires de dépannage indépendants (ci-après « Prestataires »).
        </Section>

        <Section title="2. Nature du service">
          TOW&GO est une plateforme d'intermédiation. TOW&GO n'est pas un service de dépannage et n'est pas responsable de la qualité, de la sécurité ou de la conformité des prestations réalisées par les Prestataires. Chaque Prestataire agit en tant que professionnel indépendant et est seul responsable de la mission accomplie.
        </Section>

        <Section title="3. Inscription et compte utilisateur">
          L'accès aux fonctionnalités requiert la création d'un compte. L'utilisateur s'engage à fournir des informations exactes et à maintenir la confidentialité de ses identifiants. Tout usage frauduleux entraîne la résiliation immédiate du compte.
        </Section>

        <Section title="4. Obligations de l'utilisateur">
          L'utilisateur s'engage à :{"\n"}• Utiliser l'application de manière licite et loyale{"\n"}• Ne pas abuser du service (demandes fictives, spam){"\n"}• Signaler tout dysfonctionnement ou abus constaté{"\n"}• Ne pas tenter de contourner les systèmes de sécurité
        </Section>

        <Section title="5. Responsabilité des Prestataires">
          Les Prestataires s'engagent à :{"\n"}• Disposer des assurances et agréments professionnels requis{"\n"}• Maintenir leurs documents à jour sur la plateforme{"\n"}• Réaliser les missions avec diligence et professionnalisme{"\n"}• Respecter les tarifs communiqués lors de l'acceptation
        </Section>

        <Section title="6. Disponibilité du service">
          TOW&GO s'efforce d'assurer une disponibilité continue mais ne peut garantir l'absence d'interruptions. La plateforme ne garantit pas la disponibilité d'un Prestataire dans toutes les zones géographiques.
        </Section>

        <Section title="7. Propriété intellectuelle">
          L'ensemble des éléments de l'application (logo, interface, algorithmes) sont la propriété exclusive de TOW&GO SAS. Toute reproduction ou exploitation sans autorisation est interdite.
        </Section>

        <Section title="8. Modification des CGU">
          TOW&GO se réserve le droit de modifier les présentes CGU à tout moment. Les utilisateurs seront notifiés de tout changement substantiel.
        </Section>

        <Section title="9. Droit applicable">
          Les présentes CGU sont soumises au droit français. Tout litige relève de la compétence des tribunaux français.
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
