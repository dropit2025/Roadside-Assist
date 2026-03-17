import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useCreateRequest, BreakdownType } from "@workspace/api-client-react";

const STEPS = 4;

const BREAKDOWN_TYPES = [
  { id: "towing", label: "Towing", icon: "truck" },
  { id: "flat_tire", label: "Flat Tire", icon: "alert-circle" },
  { id: "battery", label: "Battery", icon: "zap" },
  { id: "fuel", label: "Fuel", icon: "droplet" },
  { id: "lockout", label: "Lockout", icon: "lock" },
  { id: "other", label: "Other", icon: "tool" },
];

export default function RequestWizard() {
  const [step, setStep] = useState(1);
  const [breakdownType, setBreakdownType] = useState<BreakdownType | null>(null);
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [insuranceInfo, setInsuranceInfo] = useState("");
  
  const createRequest = useCreateRequest();

  const handleNext = () => {
    if (step < STEPS) {
      setStep(step + 1);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      router.back();
    }
  };

  const handleSubmit = async () => {
    try {
      const res = await createRequest.mutateAsync({
        data: {
          breakdownType: breakdownType as BreakdownType,
          description: description || undefined,
          address: address,
          lat: 40.7128, // Mock location for demo
          lng: -74.0060, // Mock location for demo
          insuranceInfo: insuranceInfo || undefined,
        }
      });
      router.replace(`/client/offers?requestId=${res.id}`);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <Feather name="arrow-left" size={24} color={colors.text} />
          </TouchableOpacity>
          <View style={styles.progressContainer}>
            {Array.from({ length: STEPS }).map((_, i) => (
              <View 
                key={i} 
                style={[
                  styles.progressDot, 
                  step > i ? styles.progressDotActive : null
                ]} 
              />
            ))}
          </View>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          {step === 1 && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>What's the issue?</Text>
              <Text style={styles.stepSubtitle}>Select the type of assistance you need.</Text>
              
              <View style={styles.grid}>
                {BREAKDOWN_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.typeCard,
                      breakdownType === type.id && styles.typeCardSelected
                    ]}
                    onPress={() => setBreakdownType(type.id as BreakdownType)}
                  >
                    <Feather 
                      name={type.icon as any} 
                      size={32} 
                      color={breakdownType === type.id ? colors.primary : colors.textMuted} 
                    />
                    <Text style={[
                      styles.typeCardText,
                      breakdownType === type.id && styles.typeCardTextSelected
                    ]}>{type.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>Describe the problem</Text>
              <Text style={styles.stepSubtitle}>Provide any details that might help the provider.</Text>
              
              <TextInput
                style={styles.textArea}
                placeholder="e.g. My car won't start and makes a clicking sound..."
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={6}
                value={description}
                onChangeText={setDescription}
                textAlignVertical="top"
              />
            </View>
          )}

          {step === 3 && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>Where are you?</Text>
              <Text style={styles.stepSubtitle}>Enter your current location.</Text>
              
              <View style={styles.inputGroup}>
                <Feather name="map-pin" size={20} color={colors.textMuted} style={styles.inputIcon} />
                <TextInput
                  style={styles.inputWithIcon}
                  placeholder="123 Main St, City, State"
                  placeholderTextColor={colors.textMuted}
                  value={address}
                  onChangeText={setAddress}
                />
              </View>
              <TouchableOpacity style={styles.locationButton}>
                <Feather name="navigation" size={20} color={colors.secondary} />
                <Text style={styles.locationButtonText}>Use Current Location</Text>
              </TouchableOpacity>
            </View>
          )}

          {step === 4 && (
            <View style={styles.stepContainer}>
              <Text style={styles.stepTitle}>Insurance Info (Optional)</Text>
              <Text style={styles.stepSubtitle}>If you have roadside assistance coverage.</Text>
              
              <TextInput
                style={styles.input}
                placeholder="Provider name, policy number"
                placeholderTextColor={colors.textMuted}
                value={insuranceInfo}
                onChangeText={setInsuranceInfo}
              />
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity 
            style={[styles.button, (!breakdownType && step === 1) || (!address && step === 3) ? styles.buttonDisabled : null]}
            onPress={handleNext}
            disabled={(!breakdownType && step === 1) || (!address && step === 3) || createRequest.isPending}
          >
            <Text style={styles.buttonText}>
              {step === STEPS ? (createRequest.isPending ? "Submitting..." : "Submit Request") : "Continue"}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    padding: 8,
  },
  progressContainer: {
    flexDirection: "row",
    gap: 8,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  progressDotActive: {
    backgroundColor: colors.primary,
  },
  content: {
    flexGrow: 1,
    padding: 24,
  },
  stepContainer: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: colors.text,
    marginBottom: 8,
  },
  stepSubtitle: {
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: colors.textMuted,
    marginBottom: 32,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  typeCard: {
    width: "47%",
    aspectRatio: 1,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  typeCardSelected: {
    borderColor: colors.primary,
    backgroundColor: "rgba(255, 107, 53, 0.1)",
  },
  typeCardText: {
    color: colors.text,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  typeCardTextSelected: {
    color: colors.primary,
    fontFamily: "Inter_600SemiBold",
  },
  textArea: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: colors.text,
    minHeight: 150,
  },
  input: {
    height: 56,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: colors.text,
  },
  inputGroup: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    height: 56,
    paddingHorizontal: 16,
  },
  inputIcon: {
    marginRight: 12,
  },
  inputWithIcon: {
    flex: 1,
    fontSize: 16,
    fontFamily: "Inter_400Regular",
    color: colors.text,
    height: "100%",
  },
  locationButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "rgba(74, 158, 255, 0.1)",
  },
  locationButtonText: {
    color: colors.secondary,
    fontFamily: "Inter_600SemiBold",
    fontSize: 16,
  },
  footer: {
    padding: 24,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  button: {
    height: 56,
    backgroundColor: colors.primary,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
});
