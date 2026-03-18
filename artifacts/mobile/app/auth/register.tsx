import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, ImageBackground,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { UserRole } from "@workspace/api-client-react";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { LinearGradient } from "expo-linear-gradient";

const P = {
  bg: "#08080C",
  surface: "rgba(10,10,16,0.75)",
  gold: "#D4A843",
  goldDim: "rgba(212,168,67,0.12)",
  goldBorder: "rgba(212,168,67,0.35)",
  muted: "#8A8A9E",
  text: "#F0EDE8",
  border: "rgba(255,255,255,0.08)",
  danger: "#EF4444",
};

export default function RegisterScreen() {
  const params = useLocalSearchParams<{ role?: string }>();
  const preselectedRole = (params.role === "provider" ? "provider" : "client") as UserRole;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role] = useState<UserRole>(preselectedRole);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { register } = useAuth();
  const { lang } = useLanguage();
  const isPro = role === "provider";

  const handleRegister = async () => {
    if (!email || !password || !fullName) {
      setError(lang === "fr" ? "Veuillez remplir tous les champs obligatoires" : "Please fill all required fields");
      return;
    }
    if (password.length < 6) {
      setError(lang === "fr" ? "Minimum 6 caractères pour le mot de passe" : "Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await register({ email, password, fullName, phone: phone || undefined, role });
    } catch (err: any) {
      setError(err?.message || (lang === "fr" ? "Inscription échouée. Réessayez." : "Registration failed. Try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={require("@/assets/images/tow-truck-real.png")}
      style={s.bg}
      resizeMode="cover"
    >
      <LinearGradient
        colors={[
          "rgba(8,8,12,0.5)",
          "rgba(8,8,12,0.65)",
          "rgba(8,8,12,0.88)",
          "rgba(8,8,12,0.98)",
        ]}
        style={StyleSheet.absoluteFillObject}
        locations={[0, 0.25, 0.55, 1]}
      />

      <SafeAreaView style={{ flex: 1 }}>
        <View style={s.header}>
          <TouchableOpacity
            style={s.backBtn}
            onPress={() => router.canGoBack() ? router.back() : router.replace("/auth/login")}
          >
            <Feather name="arrow-left" size={20} color={P.text} />
          </TouchableOpacity>
          <Text style={s.headerBrand}>TOW<Text style={s.amp}>&</Text>GO</Text>
          <LanguageSwitcher />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

            <View style={s.contextPill}>
              <MaterialCommunityIcons name={isPro ? "tow-truck" : "car-wrench"} size={14} color={P.gold} />
              <Text style={s.contextPillText}>
                {isPro
                  ? (lang === "fr" ? "Espace professionnel" : "Professional space")
                  : (lang === "fr" ? "Assistance routière" : "Roadside assistance")}
              </Text>
            </View>

            <Text style={s.title}>{lang === "fr" ? "Créer un compte" : "Create account"}</Text>
            <Text style={s.subtitle}>
              {isPro
                ? (lang === "fr" ? "Rejoignez le réseau TOW&GO comme dépanneur" : "Join the TOW&GO network as a provider")
                : (lang === "fr" ? "Prêt en 30 secondes" : "Ready in 30 seconds")}
            </Text>

            {error ? (
              <View style={s.errorBox}>
                <Feather name="alert-circle" size={15} color={P.danger} />
                <Text style={s.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={s.form}>
              <View style={s.field}>
                <Text style={s.label}>{lang === "fr" ? "Nom complet" : "Full name"} *</Text>
                <View style={s.inputRow}>
                  <Feather name="user" size={15} color={P.muted} />
                  <TextInput
                    style={s.input}
                    placeholder={lang === "fr" ? "Jean Dupont" : "John Doe"}
                    placeholderTextColor={P.muted}
                    value={fullName}
                    onChangeText={setFullName}
                    autoComplete="name"
                  />
                </View>
              </View>

              <View style={s.field}>
                <Text style={s.label}>{lang === "fr" ? "Adresse email" : "Email address"} *</Text>
                <View style={s.inputRow}>
                  <Feather name="mail" size={15} color={P.muted} />
                  <TextInput
                    style={s.input}
                    placeholder={isPro ? "depanneur@example.com" : "jean@exemple.fr"}
                    placeholderTextColor={P.muted}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoComplete="email"
                  />
                </View>
              </View>

              <View style={s.field}>
                <Text style={s.label}>
                  {lang === "fr" ? "Téléphone" : "Phone"}{" "}
                  <Text style={s.optional}>({lang === "fr" ? "optionnel" : "optional"})</Text>
                </Text>
                <View style={s.inputRow}>
                  <Feather name="phone" size={15} color={P.muted} />
                  <TextInput
                    style={s.input}
                    placeholder="+33 6 12 34 56 78"
                    placeholderTextColor={P.muted}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                  />
                </View>
              </View>

              <View style={s.field}>
                <Text style={s.label}>{lang === "fr" ? "Mot de passe" : "Password"} *</Text>
                <View style={s.inputRow}>
                  <Feather name="lock" size={15} color={P.muted} />
                  <TextInput
                    style={[s.input, { flex: 1 }]}
                    placeholder="••••••••"
                    placeholderTextColor={P.muted}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Feather name={showPassword ? "eye-off" : "eye"} size={17} color={P.muted} />
                  </TouchableOpacity>
                </View>
              </View>

              {isPro && (
                <View style={s.infoBox}>
                  <Feather name="info" size={14} color={P.gold} />
                  <Text style={s.infoText}>
                    {lang === "fr"
                      ? "Après inscription, vous compléterez votre profil professionnel (SIRET, zone, documents)."
                      : "After signing up, you'll complete your professional profile (SIRET, service area, documents)."}
                  </Text>
                </View>
              )}

              <TouchableOpacity onPress={handleRegister} disabled={loading} activeOpacity={0.88} style={{ marginTop: 8 }}>
                <LinearGradient
                  colors={[P.gold, "#B8912E"]}
                  style={[s.cta, loading && { opacity: 0.6 }]}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                >
                  <Text style={s.ctaText}>
                    {loading ? (lang === "fr" ? "Création…" : "Creating…") : (lang === "fr" ? "Créer mon compte" : "Create account")}
                  </Text>
                  {!loading && <Feather name="arrow-right" size={18} color="#000" />}
                </LinearGradient>
              </TouchableOpacity>

              <View style={s.divider}>
                <View style={s.dividerLine} />
                <Text style={s.dividerText}>{lang === "fr" ? "ou" : "or"}</Text>
                <View style={s.dividerLine} />
              </View>

              <TouchableOpacity style={s.secondaryBtn} onPress={() => router.push("/auth/login")} activeOpacity={0.8}>
                <Text style={s.secondaryBtnText}>{lang === "fr" ? "Se connecter" : "Sign in"}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: P.bg },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 12,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(10,10,16,0.7)",
    borderWidth: 1, borderColor: P.border, alignItems: "center", justifyContent: "center",
  },
  headerBrand: { fontSize: 18, fontFamily: "Inter_800ExtraBold", color: P.text, letterSpacing: 2 },
  amp: { color: P.gold },

  content: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 60, paddingTop: 8 },

  contextPill: {
    flexDirection: "row", alignItems: "center", gap: 7, alignSelf: "flex-start",
    backgroundColor: P.goldDim, borderRadius: 20, borderWidth: 1, borderColor: P.goldBorder,
    paddingHorizontal: 12, paddingVertical: 6, marginBottom: 24,
  },
  contextPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: P.gold, letterSpacing: 0.3 },

  title: { fontSize: 34, fontFamily: "Inter_800ExtraBold", color: P.text, letterSpacing: -0.8, marginBottom: 6 },
  subtitle: { fontSize: 15, fontFamily: "Inter_400Regular", color: P.muted, marginBottom: 28, lineHeight: 22 },

  errorBox: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "rgba(239,68,68,0.08)", borderRadius: 12, padding: 14,
    marginBottom: 20, borderWidth: 1, borderColor: "rgba(239,68,68,0.2)",
  },
  errorText: { color: P.danger, fontFamily: "Inter_500Medium", flex: 1, fontSize: 14 },

  form: { gap: 18 },
  field: { gap: 8 },
  label: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: P.muted, letterSpacing: 0.5, textTransform: "uppercase" },
  optional: { fontSize: 11, fontFamily: "Inter_400Regular", color: P.muted, textTransform: "none" },
  inputRow: {
    height: 56, backgroundColor: "rgba(10,10,20,0.7)", borderWidth: 1, borderColor: P.border,
    borderRadius: 14, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 12,
  },
  input: { flex: 1, fontSize: 16, fontFamily: "Inter_400Regular", color: P.text },

  infoBox: {
    flexDirection: "row", gap: 10, backgroundColor: P.goldDim,
    borderRadius: 12, padding: 14, borderWidth: 1, borderColor: P.goldBorder, alignItems: "flex-start",
  },
  infoText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: P.gold, lineHeight: 20 },

  cta: { height: 56, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  ctaText: { color: "#000", fontSize: 16, fontFamily: "Inter_700Bold" },

  divider: { flexDirection: "row", alignItems: "center", gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: P.border },
  dividerText: { fontSize: 13, fontFamily: "Inter_400Regular", color: P.muted },

  secondaryBtn: {
    height: 56, borderRadius: 14, borderWidth: 1, borderColor: P.border,
    alignItems: "center", justifyContent: "center", backgroundColor: "rgba(10,10,20,0.6)",
  },
  secondaryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: P.text },
});
