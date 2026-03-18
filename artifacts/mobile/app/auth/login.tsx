import React, { useState } from "react";
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  ScrollView, Dimensions, Pressable,
  KeyboardAvoidingView, Platform,
} from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming,
} from "react-native-reanimated";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

// Premium palette
const P = {
  bg: "#08080C",
  surface: "#111118",
  surfaceHigh: "#181825",
  gold: "#D4A843",
  goldLight: "#E8C06A",
  goldDim: "rgba(212,168,67,0.12)",
  goldBorder: "rgba(212,168,67,0.35)",
  white: "#FFFFFF",
  muted: "#5A5A6E",
  text: "#F0EDE8",
  border: "rgba(255,255,255,0.07)",
  danger: "#EF4444",
};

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

  const scale1 = useSharedValue(1);
  const scale2 = useSharedValue(1);
  const anim1 = useAnimatedStyle(() => ({ transform: [{ scale: scale1.value }] }));
  const anim2 = useAnimatedStyle(() => ({ transform: [{ scale: scale2.value }] }));

  const press = (sv: typeof scale1) => ({
    onPressIn: () => { sv.value = withTiming(0.965, { duration: 80 }); },
    onPressOut: () => { sv.value = withTiming(1, { duration: 160 }); },
  });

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

  /* ─── STEP 0: Role selection ──────────────────────────── */
  if (step === 0) {
    return (
      <View style={s.container}>
        <SafeAreaView style={s.topSafe}>
          <LanguageSwitcher />
        </SafeAreaView>

        {/* Ambient glow behind logo */}
        <View style={s.glowWrap} pointerEvents="none">
          <View style={s.glowOrb} />
        </View>

        <ScrollView contentContainerStyle={s.heroContent} bounces={false} showsVerticalScrollIndicator={false}>
          {/* Logo block */}
          <View style={s.logoBlock}>
            <View style={s.logoMark}>
              <MaterialCommunityIcons name="tow-truck" size={36} color={P.gold} />
            </View>
            <Text style={s.logoText}>TOW<Text style={s.logoAmp}>&</Text>GO</Text>
            <View style={s.logoDivider} />
            <Text style={s.logoTagline}>
              {lang === "fr" ? "ASSISTANCE ROUTIÈRE PREMIUM" : "PREMIUM ROADSIDE ASSISTANCE"}
            </Text>
          </View>

          {/* Hero headline */}
          <View style={s.headlineBlock}>
            <Text style={s.headline}>
              {lang === "fr" ? "En panne ?" : "Broken down?"}
            </Text>
            <Text style={s.headlineSub}>
              {lang === "fr"
                ? "Votre dépanneuse\narrive en quelques minutes."
                : "Your tow truck arrives\nin just minutes."}
            </Text>
          </View>

          {/* Cards */}
          <View style={s.cardsBlock}>
            <Text style={s.cardsLabel}>
              {lang === "fr" ? "CHOISISSEZ VOTRE PROFIL" : "SELECT YOUR PROFILE"}
            </Text>

            {/* Client */}
            <Pressable {...press(scale1)} onPress={() => { setRole("client"); setStep(1); }}>
              <Animated.View style={anim1}>
                <LinearGradient
                  colors={[P.surfaceHigh, P.surface]}
                  style={s.card}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={s.cardGoldLine} />
                  <View style={s.cardRow}>
                    <View style={s.cardIconWrap}>
                      <MaterialCommunityIcons name="car-wrench" size={26} color={P.gold} />
                    </View>
                    <View style={s.cardTextWrap}>
                      <View style={s.cardTitleRow}>
                        <Text style={s.cardTitle}>
                          {lang === "fr" ? "Demander un dépannage" : "Request assistance"}
                        </Text>
                        <View style={s.sosBadge}>
                          <Text style={s.sosBadgeText}>SOS</Text>
                        </View>
                      </View>
                      <Text style={s.cardDesc}>
                        {lang === "fr"
                          ? "Je suis en panne et j'ai besoin d'aide"
                          : "I'm broken down and need help"}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={18} color={P.gold} />
                  </View>
                </LinearGradient>
              </Animated.View>
            </Pressable>

            {/* Provider */}
            <Pressable {...press(scale2)} onPress={() => { setRole("provider"); setStep(1); }}>
              <Animated.View style={anim2}>
                <LinearGradient
                  colors={[P.surfaceHigh, P.surface]}
                  style={[s.card, s.cardPro]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={[s.cardGoldLine, s.cardGoldLineMuted]} />
                  <View style={s.cardRow}>
                    <View style={[s.cardIconWrap, s.cardIconWrapMuted]}>
                      <MaterialCommunityIcons name="tow-truck" size={26} color={P.muted} />
                    </View>
                    <View style={s.cardTextWrap}>
                      <View style={s.cardTitleRow}>
                        <Text style={[s.cardTitle, s.cardTitleMuted]}>
                          {lang === "fr" ? "Je suis dépanneur" : "I'm a provider"}
                        </Text>
                        <View style={s.proBadge}>
                          <Text style={s.proBadgeText}>PRO</Text>
                        </View>
                      </View>
                      <Text style={s.cardDesc}>
                        {lang === "fr"
                          ? "Accéder à mon espace professionnel"
                          : "Access my professional dashboard"}
                      </Text>
                    </View>
                    <Feather name="chevron-right" size={18} color={P.muted} />
                  </View>
                </LinearGradient>
              </Animated.View>
            </Pressable>
          </View>

          <Text style={s.legal}>
            {lang === "fr"
              ? "En continuant, vous acceptez nos Conditions d'utilisation et notre Politique de confidentialité."
              : "By continuing, you accept our Terms of Service and Privacy Policy."}
          </Text>
        </ScrollView>
      </View>
    );
  }

  /* ─── STEP 1: Login form ──────────────────────────────── */
  const isPro = role === "provider";
  return (
    <SafeAreaView style={s.container}>
      {/* Header */}
      <View style={s.formHeader}>
        <TouchableOpacity style={s.backBtn} onPress={() => { setStep(0); setError(""); }}>
          <Feather name="arrow-left" size={20} color={P.text} />
        </TouchableOpacity>
        <View style={s.formHeaderCenter}>
          <Text style={s.formHeaderBrand}>TOW<Text style={s.logoAmp}>&</Text>GO</Text>
        </View>
        <LanguageSwitcher />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={s.formContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

          {/* Context pill */}
          <View style={s.contextPill}>
            <MaterialCommunityIcons
              name={isPro ? "tow-truck" : "car-wrench"}
              size={14}
              color={P.gold}
            />
            <Text style={s.contextPillText}>
              {isPro
                ? (lang === "fr" ? "Espace professionnel" : "Professional space")
                : (lang === "fr" ? "Assistance routière" : "Roadside assistance")}
            </Text>
          </View>

          <Text style={s.formTitle}>{lang === "fr" ? "Connexion" : "Sign in"}</Text>
          <Text style={s.formSubtitle}>
            {lang === "fr" ? "Bienvenue sur TOW&GO" : "Welcome to TOW&GO"}
          </Text>

          {error ? (
            <View style={s.errorBox}>
              <Feather name="alert-circle" size={15} color={P.danger} />
              <Text style={s.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={s.form}>
            <View style={s.field}>
              <Text style={s.fieldLabel}>{lang === "fr" ? "Adresse email" : "Email address"}</Text>
              <View style={s.inputRow}>
                <Feather name="mail" size={15} color={P.muted} />
                <TextInput
                  style={s.input}
                  placeholder={isPro ? "depanneur@example.com" : "jean@example.com"}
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
              <Text style={s.fieldLabel}>{lang === "fr" ? "Mot de passe" : "Password"}</Text>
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

            {/* CTA */}
            <TouchableOpacity onPress={handleLogin} disabled={loading} activeOpacity={0.88} style={{ marginTop: 8 }}>
              <LinearGradient
                colors={[P.gold, "#B8912E"]}
                style={[s.cta, loading && { opacity: 0.6 }]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={s.ctaText}>
                  {loading
                    ? (lang === "fr" ? "Connexion…" : "Signing in…")
                    : (lang === "fr" ? "Se connecter" : "Sign in")}
                </Text>
                {!loading && <Feather name="arrow-right" size={18} color="#000" />}
              </LinearGradient>
            </TouchableOpacity>

            {/* Divider */}
            <View style={s.divider}>
              <View style={s.dividerLine} />
              <Text style={s.dividerText}>{lang === "fr" ? "ou" : "or"}</Text>
              <View style={s.dividerLine} />
            </View>

            {/* Register */}
            <TouchableOpacity
              style={s.secondaryBtn}
              onPress={() => router.push(`/auth/register?role=${role}`)}
              activeOpacity={0.8}
            >
              <Text style={s.secondaryBtnText}>
                {lang === "fr" ? "Créer un compte" : "Create an account"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: P.bg },

  topSafe: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 20, paddingTop: 4 },

  glowWrap: { position: "absolute", top: 0, left: 0, right: 0, alignItems: "center", pointerEvents: "none" },
  glowOrb: {
    width: 320, height: 320, borderRadius: 160,
    backgroundColor: "rgba(212,168,67,0.06)",
    marginTop: -80,
  },

  heroContent: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 48 },

  logoBlock: { alignItems: "center", paddingTop: SCREEN_HEIGHT * 0.06, marginBottom: SCREEN_HEIGHT * 0.06 },
  logoMark: {
    width: 72, height: 72, borderRadius: 22,
    backgroundColor: P.goldDim, borderWidth: 1, borderColor: P.goldBorder,
    alignItems: "center", justifyContent: "center", marginBottom: 16,
  },
  logoText: {
    fontSize: 38, fontFamily: "Inter_800ExtraBold", color: P.text,
    letterSpacing: 3,
  },
  logoAmp: { color: P.gold },
  logoDivider: { width: 40, height: 1, backgroundColor: P.goldBorder, marginVertical: 12 },
  logoTagline: {
    fontSize: 10, fontFamily: "Inter_600SemiBold", color: P.muted,
    letterSpacing: 3, textTransform: "uppercase",
  },

  headlineBlock: { marginBottom: SCREEN_HEIGHT * 0.05 },
  headline: {
    fontSize: 42, fontFamily: "Inter_800ExtraBold", color: P.text,
    lineHeight: 48, letterSpacing: -1,
  },
  headlineSub: {
    fontSize: 18, fontFamily: "Inter_400Regular", color: P.muted,
    lineHeight: 28, marginTop: 12,
  },

  cardsBlock: { gap: 12, marginBottom: 32 },
  cardsLabel: {
    fontSize: 10, fontFamily: "Inter_600SemiBold", color: P.muted,
    letterSpacing: 2, marginBottom: 4,
  },

  card: {
    borderRadius: 20, overflow: "hidden",
    borderWidth: 1, borderColor: P.goldBorder,
    position: "relative",
  },
  cardPro: { borderColor: P.border },
  cardGoldLine: {
    position: "absolute", top: 0, left: 0, right: 0, height: 1,
    backgroundColor: P.gold, opacity: 0.5,
  },
  cardGoldLineMuted: { backgroundColor: P.muted, opacity: 0.2 },
  cardRow: { flexDirection: "row", alignItems: "center", padding: 20, gap: 16 },
  cardIconWrap: {
    width: 52, height: 52, borderRadius: 16,
    backgroundColor: P.goldDim, borderWidth: 1, borderColor: P.goldBorder,
    alignItems: "center", justifyContent: "center",
  },
  cardIconWrapMuted: { backgroundColor: "rgba(90,90,110,0.15)", borderColor: "rgba(90,90,110,0.3)" },
  cardTextWrap: { flex: 1 },
  cardTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold", color: P.gold },
  cardTitleMuted: { color: P.text, opacity: 0.7 },
  cardDesc: { fontSize: 13, fontFamily: "Inter_400Regular", color: P.muted, lineHeight: 19 },

  sosBadge: {
    backgroundColor: "rgba(212,168,67,0.15)", borderRadius: 5, borderWidth: 1,
    borderColor: P.goldBorder, paddingHorizontal: 7, paddingVertical: 2,
  },
  sosBadgeText: { fontSize: 9, fontFamily: "Inter_700Bold", color: P.gold, letterSpacing: 1 },
  proBadge: {
    backgroundColor: "rgba(255,255,255,0.05)", borderRadius: 5, borderWidth: 1,
    borderColor: P.border, paddingHorizontal: 7, paddingVertical: 2,
  },
  proBadgeText: { fontSize: 9, fontFamily: "Inter_700Bold", color: P.muted, letterSpacing: 1 },

  legal: {
    fontSize: 11, fontFamily: "Inter_400Regular", color: P.muted,
    textAlign: "center", lineHeight: 17, opacity: 0.5,
  },

  // Login form
  formHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 12,
  },
  backBtn: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: P.surface,
    borderWidth: 1, borderColor: P.border, alignItems: "center", justifyContent: "center",
  },
  formHeaderCenter: { alignItems: "center" },
  formHeaderBrand: { fontSize: 18, fontFamily: "Inter_800ExtraBold", color: P.text, letterSpacing: 2 },

  formContent: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 60 },

  contextPill: {
    flexDirection: "row", alignItems: "center", gap: 7,
    alignSelf: "flex-start",
    backgroundColor: P.goldDim, borderRadius: 20, borderWidth: 1, borderColor: P.goldBorder,
    paddingHorizontal: 12, paddingVertical: 6, marginBottom: 28,
  },
  contextPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: P.gold, letterSpacing: 0.3 },

  formTitle: {
    fontSize: 34, fontFamily: "Inter_800ExtraBold", color: P.text,
    letterSpacing: -0.8, marginBottom: 6,
  },
  formSubtitle: {
    fontSize: 15, fontFamily: "Inter_400Regular", color: P.muted,
    marginBottom: 28, lineHeight: 22,
  },

  errorBox: {
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "rgba(239,68,68,0.07)", borderRadius: 12, padding: 14,
    marginBottom: 20, borderWidth: 1, borderColor: "rgba(239,68,68,0.2)",
  },
  errorText: { color: P.danger, fontFamily: "Inter_500Medium", flex: 1, fontSize: 14 },

  form: { gap: 18 },
  field: { gap: 8 },
  fieldLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: P.muted, letterSpacing: 0.5, textTransform: "uppercase" },
  inputRow: {
    height: 56, backgroundColor: P.surface, borderWidth: 1, borderColor: P.border,
    borderRadius: 14, flexDirection: "row", alignItems: "center",
    paddingHorizontal: 16, gap: 12,
  },
  input: {
    flex: 1, fontSize: 16, fontFamily: "Inter_400Regular", color: P.text,
  },

  cta: {
    height: 56, borderRadius: 14, flexDirection: "row",
    alignItems: "center", justifyContent: "center", gap: 10,
  },
  ctaText: { color: "#000", fontSize: 16, fontFamily: "Inter_700Bold" },

  divider: { flexDirection: "row", alignItems: "center", gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: P.border },
  dividerText: { fontSize: 13, fontFamily: "Inter_400Regular", color: P.muted },

  secondaryBtn: {
    height: 56, borderRadius: 14, borderWidth: 1, borderColor: P.border,
    alignItems: "center", justifyContent: "center", backgroundColor: P.surface,
  },
  secondaryBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: P.text },
});
