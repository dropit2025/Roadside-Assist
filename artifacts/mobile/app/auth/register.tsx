import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Image,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import colors from "@/constants/colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { UserRole } from "@workspace/api-client-react";
import LanguageSwitcher from "@/components/LanguageSwitcher";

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

  const isProvider = role === "provider";

  const handleRegister = async () => {
    if (!email || !password || !fullName) {
      setError(lang === "fr" ? "Veuillez remplir tous les champs obligatoires" : "Please fill all required fields");
      return;
    }
    if (password.length < 6) {
      setError(lang === "fr" ? "Le mot de passe doit faire au moins 6 caractères" : "Password must be at least 6 characters");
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
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.canGoBack() ? router.back() : router.replace("/auth/login")}
        >
          <Feather name="arrow-left" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={[styles.roleBadge, isProvider && styles.roleBadgeProvider]}>
          <Feather
            name={isProvider ? "truck" : "alert-triangle"}
            size={13}
            color={isProvider ? colors.secondary : colors.primary}
          />
          <Text style={[styles.roleBadgeText, isProvider && { color: colors.secondary }]}>
            {isProvider
              ? (lang === "fr" ? "Espace dépanneur" : "Provider space")
              : (lang === "fr" ? "Dépannage" : "Roadside help")}
          </Text>
        </View>
        <LanguageSwitcher />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">

          {/* Compact hero - always visible */}
          <View style={styles.compactHero}>
            <View style={styles.compactImageWrap}>
              <Image
                source={require("@/assets/images/tow-truck-real.png")}
                style={styles.compactTruckImage}
                resizeMode="cover"
              />
            </View>
            <View style={styles.compactTitles}>
              <Text style={styles.compactTitle}>
                {lang === "fr" ? "En panne ? On arrive !" : "Broken down? We're here!"}
              </Text>
              <Text style={styles.compactSubtitle}>
                {lang === "fr" ? "Votre dépanneuse en quelques minutes" : "Your tow truck in minutes"}
              </Text>
            </View>
          </View>

          <Text style={styles.formTitle}>
            {lang === "fr" ? "Créer un compte" : "Create account"}
          </Text>
          <Text style={styles.formSubtitle}>
            {isProvider
              ? (lang === "fr" ? "Inscrivez-vous en tant que dépanneur professionnel" : "Sign up as a professional provider")
              : (lang === "fr" ? "Prêt en 30 secondes pour votre premier dépannage" : "Ready in 30 seconds for your first assistance")}
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Feather name="alert-circle" size={16} color={colors.status.rejected} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {lang === "fr" ? "Nom complet" : "Full name"} *
              </Text>
              <TextInput
                style={styles.input}
                placeholder={isProvider ? (lang === "fr" ? "Jean Martin" : "John Martin") : (lang === "fr" ? "Jean Dupont" : "John Doe")}
                placeholderTextColor={colors.textMuted}
                value={fullName}
                onChangeText={setFullName}
                autoComplete="name"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{lang === "fr" ? "Email" : "Email"} *</Text>
              <TextInput
                style={styles.input}
                placeholder={isProvider ? "depanneur@example.com" : "jean@exemple.fr"}
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {lang === "fr" ? "Téléphone" : "Phone"} ({lang === "fr" ? "optionnel" : "optional"})
              </Text>
              <TextInput
                style={styles.input}
                placeholder="+33 6 12 34 56 78"
                placeholderTextColor={colors.textMuted}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                autoComplete="tel"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{lang === "fr" ? "Mot de passe" : "Password"} *</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={[styles.input, { flex: 1, borderWidth: 0 }]}
                  placeholder="••••••••"
                  placeholderTextColor={colors.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                  <Feather name={showPassword ? "eye-off" : "eye"} size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            {isProvider && (
              <View style={styles.providerInfo}>
                <Feather name="info" size={15} color={colors.secondary} />
                <Text style={styles.providerInfoText}>
                  {lang === "fr"
                    ? "Après inscription, vous complèterez votre profil professionnel (SIRET, zone, documents)."
                    : "After signing up, you'll complete your professional profile (SIRET, zone, documents)."}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.button,
                isProvider && styles.buttonProvider,
                loading && styles.buttonDisabled,
              ]}
              onPress={handleRegister}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading
                  ? (lang === "fr" ? "Création..." : "Creating...")
                  : (lang === "fr" ? "Créer mon compte" : "Create account")}
              </Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {lang === "fr" ? "Déjà un compte ? " : "Already have an account? "}
              </Text>
              <TouchableOpacity onPress={() => router.push("/auth/login")}>
                <Text style={[styles.linkText, isProvider && { color: colors.secondary }]}>
                  {lang === "fr" ? "Connexion" : "Sign in"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 10,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, alignItems: "center", justifyContent: "center",
  },
  roleBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "rgba(255,107,53,0.12)", borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: "rgba(255,107,53,0.3)",
  },
  roleBadgeProvider: {
    backgroundColor: "rgba(74,158,255,0.12)", borderColor: "rgba(74,158,255,0.3)",
  },
  roleBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.primary },

  scrollContent: { flexGrow: 1, padding: 24, paddingTop: 8, paddingBottom: 60 },

  compactHero: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: colors.surface, borderRadius: 16, padding: 12,
    borderWidth: 1, borderColor: colors.border, marginBottom: 24,
  },
  compactImageWrap: { width: 80, height: 60, borderRadius: 12, overflow: "hidden" },
  compactTruckImage: { width: "100%", height: "100%" },
  compactTitles: { flex: 1 },
  compactTitle: { fontSize: 15, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 4 },
  compactSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 18 },

  formTitle: { fontSize: 26, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 6 },
  formSubtitle: { fontSize: 14, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 20, marginBottom: 20 },

  errorBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "rgba(239,68,68,0.1)", borderRadius: 10, padding: 12,
    marginBottom: 16, borderWidth: 1, borderColor: "rgba(239,68,68,0.3)",
  },
  errorText: { color: colors.status.rejected, fontFamily: "Inter_500Medium", flex: 1 },

  form: { gap: 18 },
  inputGroup: { gap: 8 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted },
  input: {
    height: 56, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: 12, paddingHorizontal: 16, fontSize: 16, fontFamily: "Inter_400Regular", color: colors.text,
  },
  passwordContainer: {
    flexDirection: "row", alignItems: "center", backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingRight: 12, overflow: "hidden",
  },
  eyeBtn: { padding: 8 },
  providerInfo: {
    flexDirection: "row", gap: 10, backgroundColor: "rgba(74,158,255,0.08)",
    borderRadius: 12, padding: 14, borderWidth: 1, borderColor: "rgba(74,158,255,0.25)", alignItems: "flex-start",
  },
  providerInfoText: {
    flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", color: colors.secondary, lineHeight: 20,
  },
  button: {
    height: 56, backgroundColor: colors.primary, borderRadius: 12,
    alignItems: "center", justifyContent: "center", marginTop: 4,
  },
  buttonProvider: { backgroundColor: colors.secondary },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  footer: { flexDirection: "row", justifyContent: "center" },
  footerText: { color: colors.textMuted, fontFamily: "Inter_400Regular" },
  linkText: { color: colors.primary, fontFamily: "Inter_600SemiBold" },
});
