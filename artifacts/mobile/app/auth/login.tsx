import React, { useEffect, useState } from "react";
import {
  View, Text, TextInput, StyleSheet, TouchableOpacity,
  ScrollView, Image, Dimensions, Pressable,
} from "react-native";
import { router } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import colors from "@/constants/colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useSharedValue, useAnimatedStyle, withRepeat, withTiming,
  withSequence, Easing, interpolate, withDelay,
} from "react-native-reanimated";
import { KeyboardAvoidingView, Platform } from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

type Role = "client" | "provider";

function TruckAnimation() {
  const translateX = useSharedValue(SCREEN_WIDTH + 60);
  const translateY = useSharedValue(0);

  useEffect(() => {
    translateX.value = withRepeat(
      withTiming(-120, { duration: 6000, easing: Easing.linear }),
      -1,
      false,
    );
    translateY.value = withRepeat(
      withSequence(
        withTiming(-4, { duration: 400, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 400, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[styles.truckAnim, animStyle]}>
      <MaterialCommunityIcons name="tow-truck" size={44} color={colors.primary} />
    </Animated.View>
  );
}

function RoadAnimation() {
  const lineX = useSharedValue(0);

  useEffect(() => {
    lineX.value = withRepeat(
      withTiming(-80, { duration: 600, easing: Easing.linear }),
      -1,
      false,
    );
  }, []);

  const lineStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: lineX.value }],
  }));

  return (
    <View style={styles.roadWrap}>
      <View style={styles.road}>
        <Animated.View style={[styles.roadLines, lineStyle]}>
          {Array.from({ length: 20 }).map((_, i) => (
            <View key={i} style={styles.roadDash} />
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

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

  const cardScale1 = useSharedValue(1);
  const cardScale2 = useSharedValue(1);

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

  const card1Style = useAnimatedStyle(() => ({ transform: [{ scale: cardScale1.value }] }));
  const card2Style = useAnimatedStyle(() => ({ transform: [{ scale: cardScale2.value }] }));

  if (step === 0) {
    return (
      <View style={styles.container}>
        {/* Full hero image */}
        <View style={styles.heroImageWrap}>
          <Image
            source={require("@/assets/images/tow-truck-real.png")}
            style={styles.heroImage}
            resizeMode="cover"
          />
          <LinearGradient
            colors={["transparent", "rgba(10,10,15,0.6)", colors.background]}
            style={styles.heroGradient}
            locations={[0, 0.5, 1]}
          />
          {/* Language switcher over image */}
          <SafeAreaView style={styles.heroTopBar}>
            <LanguageSwitcher />
          </SafeAreaView>
          {/* Brand over image */}
          <View style={styles.heroBrand}>
            <Text style={styles.brandText}>TOW<Text style={{ color: colors.primary }}>&</Text>GO</Text>
          </View>
        </View>

        {/* Truck animation strip */}
        <View style={styles.animStrip}>
          <RoadAnimation />
          <TruckAnimation />
        </View>

        {/* Bottom card area */}
        <ScrollView
          style={styles.bottomSheet}
          contentContainerStyle={styles.bottomSheetContent}
          bounces={false}
        >
          <View style={styles.sheetHandle} />
          <Text style={styles.heroTitle}>
            {lang === "fr" ? "En panne ? On arrive !" : "Broken down? We're here!"}
          </Text>
          <Text style={styles.heroSubtitle}>
            {lang === "fr"
              ? "Votre dépanneuse en quelques minutes"
              : "Your tow truck in minutes"}
          </Text>

          <Text style={styles.roleQuestion}>
            {lang === "fr" ? "Comment pouvons-nous vous aider ?" : "How can we help you?"}
          </Text>

          {/* Client card */}
          <Pressable
            onPressIn={() => { cardScale1.value = withTiming(0.97, { duration: 100 }); }}
            onPressOut={() => { cardScale1.value = withTiming(1, { duration: 150 }); }}
            onPress={() => handleRoleSelect("client")}
          >
            <Animated.View style={card1Style}>
              <LinearGradient
                colors={["rgba(255,107,53,0.18)", "rgba(255,107,53,0.06)"]}
                style={styles.roleCard}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={[styles.roleCardBorder, { borderColor: "rgba(255,107,53,0.5)" }]} />
                <View style={styles.roleCardInner}>
                  <View style={[styles.roleIconWrap, { backgroundColor: "rgba(255,107,53,0.2)" }]}>
                    <MaterialCommunityIcons name="car-wrench" size={30} color={colors.primary} />
                  </View>
                  <View style={styles.roleCardText}>
                    <View style={styles.roleCardTopRow}>
                      <Text style={[styles.roleCardTitle, { color: colors.primary }]}>
                        {lang === "fr" ? "Demander un dépannage" : "Request roadside help"}
                      </Text>
                      <View style={styles.sosBadge}>
                        <Text style={styles.sosBadgeText}>SOS</Text>
                      </View>
                    </View>
                    <Text style={styles.roleCardDesc}>
                      {lang === "fr"
                        ? "Je suis en panne et j'ai besoin d'assistance"
                        : "I'm broken down and need assistance"}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={20} color={colors.primary} style={{ marginLeft: 4 }} />
                </View>
              </LinearGradient>
            </Animated.View>
          </Pressable>

          {/* Provider card */}
          <Pressable
            onPressIn={() => { cardScale2.value = withTiming(0.97, { duration: 100 }); }}
            onPressOut={() => { cardScale2.value = withTiming(1, { duration: 150 }); }}
            onPress={() => handleRoleSelect("provider")}
          >
            <Animated.View style={card2Style}>
              <LinearGradient
                colors={["rgba(74,158,255,0.18)", "rgba(74,158,255,0.06)"]}
                style={styles.roleCard}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <View style={[styles.roleCardBorder, { borderColor: "rgba(74,158,255,0.5)" }]} />
                <View style={styles.roleCardInner}>
                  <View style={[styles.roleIconWrap, { backgroundColor: "rgba(74,158,255,0.2)" }]}>
                    <MaterialCommunityIcons name="tow-truck" size={30} color={colors.secondary} />
                  </View>
                  <View style={styles.roleCardText}>
                    <View style={styles.roleCardTopRow}>
                      <Text style={[styles.roleCardTitle, { color: colors.secondary }]}>
                        {lang === "fr" ? "Je suis dépanneur" : "I'm a provider"}
                      </Text>
                      <View style={[styles.sosBadge, { backgroundColor: "rgba(74,158,255,0.15)", borderColor: "rgba(74,158,255,0.4)" }]}>
                        <Text style={[styles.sosBadgeText, { color: colors.secondary }]}>PRO</Text>
                      </View>
                    </View>
                    <Text style={styles.roleCardDesc}>
                      {lang === "fr"
                        ? "Accéder à mon espace professionnel"
                        : "Access my professional dashboard"}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={20} color={colors.secondary} style={{ marginLeft: 4 }} />
                </View>
              </LinearGradient>
            </Animated.View>
          </Pressable>

          <Text style={styles.bottomLegal}>
            {lang === "fr"
              ? "En continuant, vous acceptez nos Conditions d'utilisation"
              : "By continuing, you accept our Terms of Service"}
          </Text>
        </ScrollView>
      </View>
    );
  }

  // Step 1: Login form
  const isProvider = role === "provider";
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => { setStep(0); setError(""); }}>
          <Feather name="arrow-left" size={20} color={colors.text} />
        </TouchableOpacity>
        <LinearGradient
          colors={isProvider ? ["rgba(74,158,255,0.2)", "rgba(74,158,255,0.1)"] : ["rgba(255,107,53,0.2)", "rgba(255,107,53,0.1)"]}
          style={styles.roleBadge}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <MaterialCommunityIcons
            name={isProvider ? "tow-truck" : "car-wrench"}
            size={14}
            color={isProvider ? colors.secondary : colors.primary}
          />
          <Text style={[styles.roleBadgeText, { color: isProvider ? colors.secondary : colors.primary }]}>
            {isProvider
              ? (lang === "fr" ? "Espace dépanneur" : "Provider space")
              : (lang === "fr" ? "Dépannage" : "Roadside help")}
          </Text>
        </LinearGradient>
        <LanguageSwitcher />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled">
          {/* Compact truck hero */}
          <View style={styles.compactHero}>
            <View style={styles.compactImageWrap}>
              <Image
                source={require("@/assets/images/tow-truck-real.png")}
                style={styles.compactTruckImage}
                resizeMode="cover"
              />
              <LinearGradient
                colors={["transparent", "rgba(20,20,32,0.6)"]}
                style={StyleSheet.absoluteFillObject}
              />
            </View>
            <View style={styles.compactTitles}>
              <Text style={styles.compactBrand}>
                TOW<Text style={{ color: colors.primary }}>&</Text>GO
              </Text>
              <Text style={styles.compactTitle}>
                {lang === "fr" ? "En panne ? On arrive !" : "Broken down?"}
              </Text>
              <Text style={styles.compactSubtitle}>
                {lang === "fr" ? "Quelques minutes suffisent" : "Help in minutes"}
              </Text>
            </View>
          </View>

          <Text style={styles.formTitle}>
            {lang === "fr" ? "Connexion" : "Sign in"}
          </Text>

          {error ? (
            <View style={styles.errorBox}>
              <Feather name="alert-circle" size={16} color="#EF4444" />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>{lang === "fr" ? "Email" : "Email"}</Text>
              <View style={styles.inputWrap}>
                <Feather name="mail" size={16} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.inputWithIcon}
                  placeholder={isProvider ? "depanneur@example.com" : "jean@example.com"}
                  placeholderTextColor={colors.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{lang === "fr" ? "Mot de passe" : "Password"}</Text>
              <View style={styles.inputWrap}>
                <Feather name="lock" size={16} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={[styles.inputWithIcon, { flex: 1 }]}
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
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={isProvider
                  ? [colors.secondary, "#2563EB"]
                  : [colors.primary, "#E8541A"]}
                style={[styles.button, loading && { opacity: 0.7 }]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                {loading ? (
                  <Text style={styles.buttonText}>
                    {lang === "fr" ? "Connexion..." : "Signing in..."}
                  </Text>
                ) : (
                  <>
                    <Text style={styles.buttonText}>
                      {lang === "fr" ? "Se connecter" : "Sign in"}
                    </Text>
                    <Feather name="arrow-right" size={18} color="#FFF" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>{lang === "fr" ? "ou" : "or"}</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              style={styles.registerBtn}
              onPress={() => router.push(`/auth/register?role=${role}`)}
            >
              <Text style={styles.registerBtnText}>
                {lang === "fr" ? "Créer un compte" : "Create an account"}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },

  // Hero step
  heroImageWrap: { height: SCREEN_HEIGHT * 0.42, position: "relative" },
  heroImage: { width: "100%", height: "100%" },
  heroGradient: { position: "absolute", bottom: 0, left: 0, right: 0, height: "70%" },
  heroTopBar: {
    position: "absolute", top: 0, right: 0, left: 0,
    flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 20, paddingTop: 4,
  },
  heroBrand: {
    position: "absolute", bottom: 12, left: 0, right: 0, alignItems: "center",
  },
  brandText: {
    fontSize: 32, fontFamily: "Inter_800ExtraBold", color: colors.text,
    letterSpacing: 2, textShadowColor: "rgba(0,0,0,0.8)", textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 8,
  },

  // Truck animation
  animStrip: {
    height: 52, backgroundColor: "#0A0A0F", overflow: "hidden", position: "relative",
  },
  roadWrap: { position: "absolute", bottom: 0, left: 0, right: 0, height: 18 },
  road: { height: 18, backgroundColor: "#1a1a2a", overflow: "hidden", flexDirection: "row", alignItems: "center" },
  roadLines: { flexDirection: "row", gap: 0 },
  roadDash: { width: 40, height: 3, backgroundColor: "rgba(255,107,53,0.3)", marginHorizontal: 20, borderRadius: 2 },
  truckAnim: { position: "absolute", bottom: 14, left: 0 },

  // Bottom sheet
  bottomSheet: { flex: 1 },
  bottomSheetContent: { paddingHorizontal: 20, paddingBottom: 40, paddingTop: 4 },
  sheetHandle: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: "center", marginBottom: 20 },
  heroTitle: {
    fontSize: 28, fontFamily: "Inter_800ExtraBold", color: colors.text,
    textAlign: "center", marginBottom: 8, letterSpacing: -0.5,
  },
  heroSubtitle: {
    fontSize: 15, fontFamily: "Inter_400Regular", color: colors.textMuted,
    textAlign: "center", lineHeight: 22, marginBottom: 28,
  },
  roleQuestion: {
    fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.textMuted,
    textAlign: "center", marginBottom: 14, textTransform: "uppercase", letterSpacing: 0.8,
  },
  roleCard: {
    borderRadius: 20, marginBottom: 14, overflow: "hidden",
  },
  roleCardBorder: {
    position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 20, borderWidth: 1.5,
  },
  roleCardInner: {
    flexDirection: "row", alignItems: "center", padding: 18, gap: 14,
  },
  roleIconWrap: {
    width: 58, height: 58, borderRadius: 18, alignItems: "center", justifyContent: "center",
  },
  roleCardText: { flex: 1 },
  roleCardTopRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 5 },
  roleCardTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  sosBadge: {
    backgroundColor: "rgba(255,107,53,0.15)", borderRadius: 6, borderWidth: 1,
    borderColor: "rgba(255,107,53,0.4)", paddingHorizontal: 7, paddingVertical: 2,
  },
  sosBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold", color: colors.primary, letterSpacing: 0.5 },
  roleCardDesc: {
    fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted, lineHeight: 19,
  },
  bottomLegal: {
    fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textMuted,
    textAlign: "center", marginTop: 16, lineHeight: 16, opacity: 0.7,
  },

  // Login step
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
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7,
    borderWidth: 1, borderColor: "rgba(255,107,53,0.3)",
  },
  roleBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },

  formContent: { flexGrow: 1, padding: 24, paddingTop: 12, paddingBottom: 60 },
  compactHero: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: colors.surface, borderRadius: 20, overflow: "hidden",
    borderWidth: 1, borderColor: colors.border, marginBottom: 28, height: 80,
  },
  compactImageWrap: { width: 100, height: "100%", position: "relative" },
  compactTruckImage: { width: "100%", height: "100%" },
  compactTitles: { flex: 1, paddingRight: 14 },
  compactBrand: { fontSize: 12, fontFamily: "Inter_700Bold", color: colors.text, letterSpacing: 1.5, marginBottom: 2 },
  compactTitle: { fontSize: 14, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 2 },
  compactSubtitle: { fontSize: 11, fontFamily: "Inter_400Regular", color: colors.textMuted },

  formTitle: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 20 },
  errorBox: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "rgba(239,68,68,0.08)", borderRadius: 12, padding: 14,
    marginBottom: 16, borderWidth: 1, borderColor: "rgba(239,68,68,0.25)",
  },
  errorText: { color: "#EF4444", fontFamily: "Inter_500Medium", flex: 1, fontSize: 14 },

  form: { gap: 16 },
  inputGroup: { gap: 8 },
  label: { fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.textMuted, letterSpacing: 0.3 },
  inputWrap: {
    height: 56, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
    borderRadius: 14, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 10,
  },
  inputIcon: {},
  inputWithIcon: {
    flex: 1, fontSize: 16, fontFamily: "Inter_400Regular", color: colors.text, height: "100%",
  },
  eyeBtn: { padding: 4 },

  button: {
    height: 56, borderRadius: 14, flexDirection: "row",
    alignItems: "center", justifyContent: "center", gap: 8,
  },
  buttonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },

  divider: { flexDirection: "row", alignItems: "center", gap: 12 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { fontSize: 13, fontFamily: "Inter_400Regular", color: colors.textMuted },

  registerBtn: {
    height: 56, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border,
    alignItems: "center", justifyContent: "center", backgroundColor: colors.surface,
  },
  registerBtnText: { fontSize: 15, fontFamily: "Inter_600SemiBold", color: colors.text },
});
