import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView, Image, Dimensions,
} from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import colors from "@/constants/colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

type Role = "client" | "provider";

export default function LoginScreen() {
  const [step, setStep] = useState<0 | 1>(0);
  const [role, setRole] = useState<Role>("client");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const { lang } = useLanguage();

  const handleRoleSelect = (r: Role) => {
    setRole(r);
    setError("");
    setStep(1);
  };

  const handleLogin = async () => {
    if (!email || !password) {
      setError(lang === "fr" ? "Veuillez remplir tous les champs" : "Please fill all fields");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await login({ email, password });
    } catch {
      setError(lang === "fr" ? "Email ou mot de passe incorrect" : "Invalid email or password");
    } finally {
      setLoading(false);
    }
  };

  if (step === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.topBar}>
          <LanguageSwitcher />
        </View>

        <ScrollView contentContainerStyle={styles.heroContent} bounces={false}>
          {/* Hero section - always visible */}
          <View style={styles.heroSection}>
            <View style={styles.imageContainer}>
              <Image
                source={require("@/assets/images/tow-truck-real.png")}
                style={styles.truckImage}
                resizeMode="cover"
              />
              <View style={styles.imageGradient} />
            </View>

            <Text style={styles.heroTitle}>
              {lang === "fr" ? "En panne ? On arrive !" : "Broken down? We're here!"}
            </Text>
            <Text style={styles.heroSubtitle}>
              {lang === "fr"
                ? "Votre dépanneuse en quelques minutes"
                : "Your tow truck in minutes"}
            </Text>
          </View>

          {/* Role selection */}
          <View style={styles.roleSection}>
            <Text style={styles.roleQuestion}>
              {lang === "fr" ? "Comment pouvons-nous vous aider ?" : "How can we help you?"}
            </Text>

            <TouchableOpacity
              style={styles.roleCard}
              onPress={() => handleRoleSelect("client")}
              activeOpacity={0.85}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: "rgba(255,107,53,0.15)" }]}>
                <Feather name="alert-triangle" size={28} color={colors.primary} />
              </View>
              <View style={styles.roleCardText}>
                <Text style={styles.roleCardTitle}>
                  {lang === "fr" ? "Demander un dépannage" : "Request roadside help"}
                </Text>
                <Text style={styles.roleCardDesc}>
                  {lang === "fr"
                    ? "Je suis en panne et j'ai besoin d'assistance"
                    : "I'm broken down and need assistance"}
                </Text>
              </View>
              <Feather name="chevron-right" size={22} color={colors.primary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.roleCard, styles.roleCardProvider]}
              onPress={() => handleRoleSelect("provider")}
              activeOpacity={0.85}
            >
              <View style={[styles.roleIconWrap, { backgroundColor: "rgba(74,158,255,0.15)" }]}>
                <Feather name="truck" size={28} color={colors.secondary} />
              </View>
              <View style={styles.roleCardText}>
                <Text style={[styles.roleCardTitle, { color: colors.secondary }]}>
                  {lang === "fr" ? "Je suis dépanneur" : "I'm a provider"}
                </Text>
                <Text style={styles.roleCardDesc}>
                  {lang === "fr"
                    ? "Accéder à mon espace professionnel"
                    : "Access my professional dashboard"}
                </Text>
              </View>
              <Feather name="chevron-right" size={22} color={colors.secondary} />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Back to role selection */}
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => { setStep(0); setError(""); }}>
          <Feather name="arrow-left" size={20} color={colors.text} />
        </TouchableOpacity>
        <View style={[styles.roleBadge, role === "provider" && styles.roleBadgeProvider]}>
          <Feather
            name={role === "client" ? "alert-triangle" : "truck"}
            size={13}
            color={role === "client" ? colors.primary : colors.secondary}
          />
          <Text style={[styles.roleBadgeText, role === "provider" && { color: colors.secondary }]}>
            {role === "client"
              ? (lang === "fr" ? "Dépannage" : "Roadside help")
              : (lang === "fr" ? "Espace dépanneur" : "Provider space")}
          </Text>
        </View>
        <LanguageSwitcher />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">

          {/* Compact hero */}
          <View style={styles.compactHero}>
            <View style={styles.compactImageWrap}>
              <Image
                source={require("@/assets/images/tow-truck-real.png")}
                style={styles.compactTruckImage}
                resizeMode="cover"
              />
              <View style={styles.imageGradient} />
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
            {lang === "fr" ? "Connexion" : "Sign in"}
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Feather name="alert-circle" size={16} color={colors.status.rejected} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{lang === "fr" ? "Email" : "Email"}</Text>
              <TextInput
                style={styles.input}
                placeholder={role === "provider" ? "depanneur@example.com" : "jean@example.com"}
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{lang === "fr" ? "Mot de passe" : "Password"}</Text>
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

            <TouchableOpacity
              style={[
                styles.button,
                role === "provider" && styles.buttonProvider,
                loading && styles.buttonDisabled,
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading
                  ? (lang === "fr" ? "Connexion..." : "Signing in...")
                  : (lang === "fr" ? "Connexion" : "Sign in")}
              </Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {lang === "fr" ? "Pas encore de compte ? " : "No account? "}
              </Text>
              <TouchableOpacity onPress={() => router.push(`/auth/register?role=${role}`)}>
                <Text style={[styles.linkText, role === "provider" && { color: colors.secondary }]}>
                  {lang === "fr" ? "Inscription" : "Sign up"}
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
  roleBadgeText: {
    fontSize: 12, fontFamily: "Inter_600SemiBold", color: colors.primary,
  },

  // Hero step
  heroContent: { flexGrow: 1, paddingBottom: 40 },
  heroSection: { alignItems: "center", paddingTop: 12, paddingHorizontal: 24, paddingBottom: 32 },
  imageContainer: {
    width: "100%", height: SCREEN_HEIGHT * 0.28,
    borderRadius: 24, overflow: "hidden", marginBottom: 28, position: "relative",
  },
  truckImage: { width: "100%", height: "100%" },
  imageGradient: {
    position: "absolute", bottom: 0, left: 0, right: 0, height: 60,
    backgroundColor: colors.background, opacity: 0.3,
  },
  heroTitle: {
    fontSize: 30, fontFamily: "Inter_800ExtraBold", color: colors.text,
    textAlign: "center", marginBottom: 10, letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 16, fontFamily: "Inter_400Regular", color: colors.textMuted,
    textAlign: "center", lineHeight: 24,
  },

  roleSection: { paddingHorizontal: 20, gap: 14 },
  roleQuestion: {
    fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.textMuted,
    textAlign: "center", marginBottom: 4,
  },
  roleCard: {
    flexDirection: "row", alignItems: "center", gap: 16,
    backgroundColor: colors.surface, borderRadius: 20, padding: 20,
    borderWidth: 2, borderColor: "rgba(255,107,53,0.4)",
  },
  roleCardProvider: { borderColor: "rgba(74,158,255,0.4)" },
  roleIconWrap: { width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  roleCardText: { flex: 1 },
  roleCardTitle: {
    fontSize: 17, fontFamily: "Inter_700Bold", color: colors.primary, marginBottom: 4,
  },
  roleCardDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 18 },

  // Login step
  formContent: { flexGrow: 1, padding: 24, paddingTop: 8, paddingBottom: 60 },
  compactHero: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: colors.surface, borderRadius: 16, padding: 12,
    borderWidth: 1, borderColor: colors.border, marginBottom: 28,
  },
  compactImageWrap: {
    width: 80, height: 60, borderRadius: 12, overflow: "hidden", position: "relative",
  },
  compactTruckImage: { width: "100%", height: "100%" },
  compactTitles: { flex: 1 },
  compactTitle: {
    fontSize: 15, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 4,
  },
  compactSubtitle: { fontSize: 12, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 18 },

  formTitle: { fontSize: 26, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 20 },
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
  button: {
    height: 56, backgroundColor: colors.primary, borderRadius: 12,
    alignItems: "center", justifyContent: "center", marginTop: 4,
  },
  buttonProvider: { backgroundColor: colors.secondary },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 4 },
  footerText: { color: colors.textMuted, fontFamily: "Inter_400Regular" },
  linkText: { color: colors.primary, fontFamily: "Inter_600SemiBold" },
});
