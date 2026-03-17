import React, { useState, useEffect, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";
import t from "@/lib/i18n";

function formatDuration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

interface MissionTimerProps {
  onTimeChange?: (seconds: number) => void;
}

export default function MissionTimer({ onTimeChange }: MissionTimerProps) {
  const [running, setRunning] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds(s => {
          const next = s + 1;
          onTimeChange?.(next);
          return next;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [running]);

  const handleStartPause = () => setRunning(r => !r);
  const handleReset = () => { setRunning(false); setSeconds(0); onTimeChange?.(0); };

  return (
    <View style={styles.container}>
      <View style={styles.timerDisplay}>
        <Feather name="clock" size={20} color={running ? colors.primary : colors.textMuted} style={{ marginRight: 10 }} />
        <Text style={[styles.timerText, running && styles.timerTextActive]}>{formatDuration(seconds)}</Text>
      </View>
      <View style={styles.controls}>
        <TouchableOpacity style={[styles.controlBtn, running ? styles.pauseBtn : styles.startBtn]} onPress={handleStartPause}>
          <Feather name={running ? "pause" : "play"} size={16} color="#FFF" />
          <Text style={styles.controlBtnText}>{running ? t.provider.missionTimer.pause : (seconds > 0 ? t.provider.missionTimer.resume : t.provider.missionTimer.start)}</Text>
        </TouchableOpacity>
        {seconds > 0 && (
          <TouchableOpacity style={styles.resetBtn} onPress={handleReset}>
            <Feather name="rotate-ccw" size={16} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.border },
  timerDisplay: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  timerText: { fontSize: 32, fontFamily: "Inter_700Bold", color: colors.textMuted, letterSpacing: 2 },
  timerTextActive: { color: colors.primary },
  controls: { flexDirection: "row", alignItems: "center", gap: 10 },
  controlBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", height: 44, borderRadius: 10, gap: 8 },
  startBtn: { backgroundColor: colors.primary },
  pauseBtn: { backgroundColor: "rgba(255,107,53,0.2)", borderWidth: 1, borderColor: colors.primary },
  controlBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#FFF" },
  resetBtn: { width: 44, height: 44, borderRadius: 10, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
});
