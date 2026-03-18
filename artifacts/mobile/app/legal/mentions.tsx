import React from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

export default function MentionsScreen() {
  const router = useRouter();
  return (
    <SafeAreaView style={s.container} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#F0EDE8" />
        </TouchableOpacity>
        <Text style={s.title}>Mentions légales</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        <Text style={s.updated}>Dernière mise à jour : mars 2026</Text>

        <Section title="Éditeur de l'application">
          {"Raison sociale : TOW&GO SAS\nForme juridique : Société par Actions Simplifiée\nCapital social : en cours de constitution\nSiège social : France\nSIRET : en cours d'attribution\nEmail : contact@towandgo.fr\nDirecteur de la publication : Équipe TOW&GO"}
        </Section>

        <Section title="Hébergement">
          {"L'application et ses services sont hébergés par :\nReplit Inc.\n2 Bryant St #240, San Francisco, CA 94107, États-Unis\n\nLes données des utilisateurs européens sont traitées conformément au RGPD."}
        </Section>

        <Section title="Propriété intellectuelle">
          L'application TOW&GO, son contenu, son design, ses algorithmes et ses marques sont protégés par le droit de la propriété intellectuelle. Toute reproduction, même partielle, sans autorisation préalable écrite est interdite et constitue une contrefaçon.
        </Section>

        <Section title="Statut d'intermédiaire">
          TOW&GO agit exclusivement en qualité d'intermédiaire de mise en relation. La plateforme ne fournit aucun service de dépannage directement. Les Prestataires sont des professionnels indépendants qui exercent en leur nom propre et sous leur seule responsabilité. TOW&GO ne peut être tenu responsable des actes, omissions ou manquements des Prestataires dans l'exécution de leur mission.
        </Section>

        <Section title="Traitement des données personnelles">
          Les données collectées sont traitées conformément à notre Politique de confidentialité. Conformément au RGPD, vous disposez d'un droit d'accès, de rectification, d'effacement et de portabilité de vos données. Pour exercer ces droits : contact@towandgo.fr
        </Section>

        <Section title="Cookies et traceurs">
          L'application utilise des identifiants techniques nécessaires au fonctionnement du service (authentification JWT, session). Aucun cookie publicitaire ou tiers n'est utilisé.
        </Section>

        <Section title="Droit applicable">
          Les présentes mentions légales sont soumises au droit français. En cas de litige, les tribunaux français sont seuls compétents.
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
