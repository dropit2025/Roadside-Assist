import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";

const LEGAL_ITEMS = [
  { label: "Conditions Générales d'Utilisation", icon: "file-text", route: "/legal/cgu" },
  { label: "Conditions Générales de Vente", icon: "shopping-bag", route: "/legal/cgv" },
  { label: "Mentions légales", icon: "info", route: "/legal/mentions" },
  { label: "Politique de confidentialité", icon: "shield", route: "/legal/privacy" },
];

export default function LegalIndexScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={s.container} edges={["top"]}>
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color="#F0EDE8" />
        </TouchableOpacity>
        <Text style={s.title}>Documents légaux</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.intro}>
          TOW&GO agit en tant qu'intermédiaire de mise en relation entre clients en panne et prestataires de dépannage indépendants.
        </Text>

        <View style={s.list}>
          {LEGAL_ITEMS.map((item, i) => (
            <TouchableOpacity
              key={i}
              style={[s.item, i === LEGAL_ITEMS.length - 1 && s.itemLast]}
              onPress={() => router.push(item.route as any)}
            >
              <View style={s.itemIcon}>
                <Feather name={item.icon as any} size={18} color="#D4A843" />
              </View>
              <Text style={s.itemLabel}>{item.label}</Text>
              <Feather name="chevron-right" size={18} color="#8A8A9E" />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.footer}>TOW&GO SAS • SIRET en cours d'attribution{"\n"}contact@towandgo.fr</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#08080C" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: "rgba(212,168,67,0.15)" },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 18, fontFamily: "Inter_600SemiBold", color: "#F0EDE8" },
  content: { padding: 20, gap: 20 },
  intro: { fontSize: 14, fontFamily: "Inter_400Regular", color: "#8A8A9E", lineHeight: 22, backgroundColor: "rgba(212,168,67,0.08)", borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "rgba(212,168,67,0.2)" },
  list: { backgroundColor: "rgba(10,10,16,0.75)", borderRadius: 16, borderWidth: 1, borderColor: "rgba(212,168,67,0.15)", overflow: "hidden" },
  item: { flexDirection: "row", alignItems: "center", padding: 16, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)" },
  itemLast: { borderBottomWidth: 0 },
  itemIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: "rgba(212,168,67,0.1)", alignItems: "center", justifyContent: "center", marginRight: 14 },
  itemLabel: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium", color: "#F0EDE8" },
  footer: { fontSize: 12, fontFamily: "Inter_400Regular", color: "#8A8A9E", textAlign: "center", lineHeight: 18, marginTop: 8 },
});
