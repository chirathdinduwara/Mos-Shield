import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

const COLORS = {
  green: "#1f5c3a",
  greenDark: "#134128",
  terracotta: "#c0653a",
  background: "#f2f7f3",
  leaf: "#e3efe6",
  cream: "#e8f1d4",
  muted: "#5c6b60",
  text: "#222",
};

// The three steps from the product poster.
const STEPS = [
  {
    icon: "water",
    title: "Add a few drops",
    text: "Put a few drops of Mos Shield oil into your oil burner.",
  },
  {
    icon: "flame",
    title: "Light the candle",
    text: "Light a candle and place it inside the burner.",
  },
  {
    icon: "leaf",
    title: "Enjoy the aroma",
    text: "Let the fresh herbal fragrance fill the room.",
  },
];

const SAFETY = [
  "Never leave a lit candle unattended.",
  "Keep the burner away from curtains, paper and bedding.",
  "Keep the burner and the oil out of reach of children and pets.",
  "Place the burner on a flat, heat-resistant surface.",
  "Do not apply the oil to skin. It is for an oil burner only.",
];

function Usage() {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>How to use</Text>
      <Text style={styles.sub}>
        Three simple steps for your evening routine.
      </Text>

      {STEPS.map((step, i) => (
        <View key={step.title} style={styles.step}>
          <View style={styles.number}>
            <Text style={styles.numberText}>{i + 1}</Text>
          </View>
          <View style={styles.stepText}>
            <Text style={styles.stepTitle}>{step.title}</Text>
            <Text style={styles.stepBody}>{step.text}</Text>
          </View>
          <View style={styles.stepIcon}>
            <Ionicons name={step.icon} size={24} color={COLORS.green} />
          </View>
        </View>
      ))}

      <Pressable
        style={({ pressed }) => [styles.timerButton, pressed && styles.pressed]}
        onPress={() => router.push("/Timer")}
      >
        <Ionicons name="flame" size={20} color="#ffb35a" />
        <Text style={styles.timerButtonText}>Open burner timer</Text>
      </Pressable>

      <View style={styles.safety}>
        <View style={styles.safetyHeader}>
          <Ionicons
            name="shield-checkmark"
            size={22}
            color={COLORS.terracotta}
          />
          <Text style={styles.safetyTitle}>Burn safely</Text>
        </View>
        {SAFETY.map((rule) => (
          <View key={rule} style={styles.safetyRow}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.safetyText}>{rule}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export default Usage;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 20, paddingBottom: 40 },

  heading: { fontSize: 28, fontWeight: "800", color: COLORS.green },
  sub: { color: COLORS.muted, marginTop: 4, marginBottom: 20 },

  step: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    gap: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  number: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.green,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: { color: "#fff", fontWeight: "800" },
  stepText: { flex: 1 },
  stepTitle: { fontSize: 16, fontWeight: "700", color: COLORS.green },
  stepBody: { color: COLORS.text, lineHeight: 20, marginTop: 2 },
  stepIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.leaf,
    alignItems: "center",
    justifyContent: "center",
  },

  timerButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.greenDark,
    paddingVertical: 15,
    borderRadius: 16,
    marginTop: 8,
  },
  timerButtonText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },

  safety: {
    backgroundColor: "#fbeee6",
    borderRadius: 20,
    padding: 18,
    marginTop: 20,
  },
  safetyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  safetyTitle: { fontSize: 18, fontWeight: "800", color: COLORS.terracotta },
  safetyRow: { flexDirection: "row", gap: 8, marginBottom: 6 },
  bullet: { color: COLORS.terracotta, fontSize: 16 },
  safetyText: { flex: 1, color: COLORS.text, lineHeight: 20 },
});
