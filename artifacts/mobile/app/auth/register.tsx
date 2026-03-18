import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { Link } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import colors from "@/constants/colors";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { UserRole } from "@workspace/api-client-react";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default function RegisterScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("client");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { register } = useAuth();
  const { t, lang } = useLanguage();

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
        <LanguageSwitcher />
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.title}>{lang === "fr" ? "Créer un compte" : "Create Account"}</Text>
            <Text style={styles.subtitle}>{lang === "fr" ? "Rejoignez TOW&GO" : "Join TOW&GO"}</Text>
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Feather name="alert-circle" size={16} color={colors.status.rejected} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            {/* Role selector */}
            <View style={styles.roleSelector}>
              <TouchableOpacity
                style={[styles.roleOption, role === "client" && styles.roleOptionSelected]}
                onPress={() => setRole("client")}
              >
                <Feather name="user" size={24} color={role === "client" ? colors.primary : colors.textMuted} />
                <Text style={[styles.roleText, role === "client" && styles.roleTextSelected]}>
                  {lang === "fr" ? "Conducteur" : "Driver"}
                </Text>
                <Text style={styles.roleDesc}>
                  {lang === "fr" ? "Besoin d'assistance" : "Need assistance"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.roleOption, role === "provider" && styles.roleOptionSelected]}
                onPress={() => setRole("provider")}
              >
                <Feather name="truck" size={24} color={role === "provider" ? colors.primary : colors.textMuted} />
                <Text style={[styles.roleText, role === "provider" && styles.roleTextSelected]}>
                  {lang === "fr" ? "Prestataire" : "Provider"}
                </Text>
                <Text style={styles.roleDesc}>
                  {lang === "fr" ? "Je propose des services" : "I offer services"}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t.auth.fullName} *</Text>
              <TextInput
                style={styles.input}
                placeholder={lang === "fr" ? "Jean Dupont" : "John Doe"}
                placeholderTextColor={colors.textMuted}
                value={fullName}
                onChangeText={setFullName}
                autoComplete="name"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t.auth.email} *</Text>
              <TextInput
                style={styles.input}
                placeholder="jean@exemple.fr"
                placeholderTextColor={colors.textMuted}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>{t.auth.phone} ({t.common.optional})</Text>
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
              <Text style={styles.label}>{t.auth.password} *</Text>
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
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleRegister}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? (lang === "fr" ? "Création..." : "Creating...") : t.auth.signup}
              </Text>
            </TouchableOpacity>

            <View style={styles.footer}>
              <Text style={styles.footerText}>{t.auth.hasAccount} </Text>
              <Link href="/auth/login" asChild>
                <TouchableOpacity>
                  <Text style={styles.linkText}>{t.auth.login}</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  topBar: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: 24, paddingTop: 8 },
  scrollContent: { flexGrow: 1, padding: 24, paddingTop: 8 },
  header: { marginBottom: 28 },
  title: { fontSize: 28, fontFamily: "Inter_700Bold", color: colors.text, marginBottom: 6 },
  subtitle: { fontSize: 16, fontFamily: "Inter_400Regular", color: colors.textMuted },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "rgba(239,68,68,0.1)", borderRadius: 10, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: "rgba(239,68,68,0.3)" },
  errorText: { color: colors.status.rejected, fontFamily: "Inter_500Medium", flex: 1 },
  form: { gap: 18 },
  roleSelector: { flexDirection: "row", gap: 12 },
  roleOption: { flex: 1, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, borderRadius: 16, padding: 16, alignItems: "center", gap: 6 },
  roleOptionSelected: { borderColor: colors.primary, backgroundColor: "rgba(255,107,53,0.08)" },
  roleText: { color: colors.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 14 },
  roleTextSelected: { color: colors.primary },
  roleDesc: { color: colors.textMuted, fontFamily: "Inter_400Regular", fontSize: 11, textAlign: "center" },
  inputGroup: { gap: 8 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium", color: colors.textMuted },
  input: { height: 56, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 16, fontSize: 16, fontFamily: "Inter_400Regular", color: colors.text },
  passwordContainer: { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingRight: 12, overflow: "hidden" },
  eyeBtn: { padding: 8 },
  button: { height: 56, backgroundColor: colors.primary, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 4 },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_600SemiBold" },
  footer: { flexDirection: "row", justifyContent: "center" },
  footerText: { color: colors.textMuted, fontFamily: "Inter_400Regular" },
  linkText: { color: colors.primary, fontFamily: "Inter_600SemiBold" },
});
