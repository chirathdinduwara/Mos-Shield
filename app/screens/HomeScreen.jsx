import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const COLORS = {
  green: "#1f5c3a",
  greenDark: "#134128",
  terracotta: "#c0653a",
  background: "#f2f7f3",
  leaf: "#e3efe6",
  cream: "#e8f1d4",
  text: "#222",
  muted: "#5c6b60",
};

const TILES = [
  {
    label: "Forecast",
    sub: "Evening activity",
    icon: "partly-sunny",
    route: "/forecast",
  },
  { label: "Scan", sub: "Check your bottle", icon: "qr-code", route: "/scan" },
  { label: "Guides", sub: "Scent and safety", icon: "leaf", route: "/guides" },
  { label: "Usage", sub: "Track your oil", icon: "bar-chart", route: "/usage" },
];

function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />

      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Brand header */}
        <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
          <View style={styles.logo}>
            <Ionicons name="leaf" size={30} color={COLORS.cream} />
          </View>
          <Text style={styles.brand}>Mos Shield</Text>
          <Text style={styles.product}>Herbal Essential Oil</Text>
          <Text style={styles.tagline}>
            Natural protection for a peaceful home
          </Text>
        </View>

        <View style={styles.body}>
          {/* Main card: the burner timer */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open burner timer"
            onPress={() => router.push("/Timer")}
            style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
          >
            <View style={styles.heroText}>
              <Text style={styles.heroKicker}>EVENING ROUTINE</Text>
              <Text style={styles.heroTitle}>Burner Timer</Text>
              <Text style={styles.heroSub}>
                Add your drops, light the candle and watch the oil vaporize.
              </Text>
              <View style={styles.heroCta}>
                <Text style={styles.heroCtaText}>Start</Text>
                <Ionicons name="arrow-forward" size={16} color={COLORS.green} />
              </View>
            </View>
            <View style={styles.heroIcon}>
              <Ionicons name="flame" size={46} color="#ffb35a" />
            </View>
          </Pressable>

          {/* Smaller cards */}
          <View style={styles.grid}>
            {TILES.map((tile) => (
              <Pressable
                key={tile.label}
                accessibilityRole="button"
                accessibilityLabel={tile.label}
                onPress={() => router.push(tile.route)}
                style={({ pressed }) => [
                  styles.tile,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.tileIcon}>
                  <Ionicons name={tile.icon} size={26} color={COLORS.green} />
                </View>
                <Text style={styles.tileLabel}>{tile.label}</Text>
                <Text style={styles.tileSub}>{tile.sub}</Text>
              </Pressable>
            ))}
          </View>

          {/* Safety reminder */}
          <View style={styles.safety}>
            <Ionicons
              name="shield-checkmark"
              size={20}
              color={COLORS.terracotta}
            />
            <Text style={styles.safetyText}>
              Never leave a lit candle unattended, and keep the burner away from
              children and pets.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export default HomeScreen;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },

  header: {
    backgroundColor: COLORS.green,
    alignItems: "center",
    paddingBottom: 32,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  brand: { fontSize: 32, fontWeight: "800", color: "#fff", letterSpacing: 0.5 },
  product: {
    fontSize: 15,
    color: COLORS.cream,
    marginTop: 2,
    letterSpacing: 1,
  },
  tagline: {
    fontSize: 14,
    fontStyle: "italic",
    color: "rgba(255,255,255,0.8)",
    marginTop: 10,
    textAlign: "center",
  },

  body: { padding: 20, gap: 16 },

  hero: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.greenDark,
    borderRadius: 24,
    padding: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  heroText: { flex: 1, paddingRight: 12 },
  heroKicker: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
    color: "#ffb35a",
  },
  heroTitle: { fontSize: 26, fontWeight: "800", color: "#fff", marginTop: 4 },
  heroSub: {
    fontSize: 14,
    lineHeight: 20,
    color: "rgba(255,255,255,0.8)",
    marginTop: 6,
  },
  heroCta: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: COLORS.cream,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginTop: 14,
  },
  heroCtaText: { color: COLORS.green, fontWeight: "700" },
  heroIcon: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "rgba(255,179,90,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },

  grid: {
    flexDirection: "row",
    gap: 12,
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  tile: {
    width: "48%",
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingVertical: 18,
    paddingHorizontal: 10,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  tileIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.leaf,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  tileLabel: { fontSize: 15, fontWeight: "700", color: COLORS.green },
  tileSub: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 2,
    textAlign: "center",
  },

  pressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },

  safety: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#fbeee6",
    borderRadius: 16,
    padding: 14,
  },
  safetyText: { flex: 1, fontSize: 13, lineHeight: 18, color: COLORS.text },
});
