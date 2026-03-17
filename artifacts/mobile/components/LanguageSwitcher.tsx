import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useLanguage, Lang } from "@/context/LanguageContext";
import colors from "@/constants/colors";

export default function LanguageSwitcher() {
  const { lang, setLang } = useLanguage();

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.pill, lang === "fr" && styles.pillActive]}
        onPress={() => setLang("fr")}
        accessibilityLabel="Français"
      >
        <Text style={[styles.pillText, lang === "fr" && styles.pillTextActive]}>FR</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.pill, lang === "en" && styles.pillActive]}
        onPress={() => setLang("en")}
        accessibilityLabel="English"
      >
        <Text style={[styles.pillText, lang === "en" && styles.pillTextActive]}>EN</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillActive: {
    backgroundColor: colors.primary,
  },
  pillText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    color: colors.textMuted,
  },
  pillTextActive: {
    color: "#FFF",
  },
});
