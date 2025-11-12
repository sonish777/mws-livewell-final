import { StatusBar } from "expo-status-bar";
import {
  PixelRatio,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

/** === Accessible theme === */
const colors = {
  bg: "#F5F7FB",
  card: "#FFFFFF",
  primary: "#4F46E5", // indigo-600 (good contrast with white)
  primaryAlt: "#4338CA", // indigo-700
  text: "#0F172A",
  textDim: "#475569",
  border: "#E5E7EB",
};
const radius = { lg: 18 };

/** === Font scaling helper ===
 * Uses OS font scale but guarantees a larger baseline for seniors
 */
const BASELINE_SCALE = 1.2; // bump everything 20% by default
const OS_SCALE = PixelRatio.getFontScale ? PixelRatio.getFontScale() : 1;
const SCALE = Math.max(BASELINE_SCALE, OS_SCALE);
const fs = (size) => Math.round(size * SCALE);                // font size
const lh = (size, factor = 1.4) => Math.round(fs(size) * factor); // line height

/** === Deterministic daily quote === */
const QUOTES = [
  "Small steps still move you forward.",
  "Consistency beats intensity.",
  "Do what you can, with what you have.",
  "Energy follows action — start tiny.",
  "Progress, not perfection.",
  "Your future self thanks you.",
  "One healthy choice at a time.",
  "You’ve done hard things before.",
  "Start where you are. Use what you have.",
  "Little by little becomes a lot.",
];
function getDailyQuote() {
  const d = new Date();
  const k = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  return QUOTES[h % QUOTES.length];
}

export default function App() {
  const name = "Nathan";
  const quote = getDailyQuote();

  return (
    <View style={styles.screen}>
      <StatusBar style={Platform.OS === "web" ? "dark" : "auto"} />
      <View style={styles.card} accessible accessibilityLabel="Welcome card">
        <Text style={styles.h1}>Hello, {name}!</Text>
        <Text style={styles.sub}>Welcome to Livewell</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Start quick frailty check, takes about two minutes"
          style={({ pressed }) => [
            styles.cta,
            { opacity: pressed ? 0.95 : 1 },
          ]}
          onPress={() => console.log("Start frailty check")}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.ctaTitle}>Start quick frailty check</Text>
            <Text style={styles.ctaSub}>Takes ~2 minutes</Text>
          </View>
          <View style={styles.ctaIconWrap} accessible accessibilityLabel="Go">
            <Text style={styles.ctaIcon}>→</Text>
          </View>
        </Pressable>

        {/* Motivation tile (bigger, multi-line) */}
        <View
          style={styles.infoCard}
          accessible
          accessibilityLabel={`Motivation for today: ${quote}`}
        >
          <Text style={styles.infoLabel}>Motivation for today</Text>
          <Text style={styles.infoValue}>{quote}</Text>
        </View>

        {/* Hydration placeholder */}
        <View style={styles.infoCard} accessible accessibilityLabel="Hydration">
          <Text style={styles.infoLabel}>Hydration</Text>
          <Text style={styles.infoValue}>—</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  card: {
    width: "100%",
    maxWidth: 600,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
    gap: 16,
  },
  h1: { fontSize: fs(30), lineHeight: lh(30), fontWeight: "800", color: colors.text },
  sub: { fontSize: fs(18), lineHeight: lh(18), color: colors.textDim },

  cta: {
    marginTop: 4,
    backgroundColor: colors.primary,
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 56, // bigger touch target
  },
  ctaTitle: { color: "white", fontSize: fs(20), lineHeight: lh(20, 1.2), fontWeight: "800" },
  ctaSub: { color: "rgba(255,255,255,0.95)", fontSize: fs(14), lineHeight: lh(14, 1.3), marginTop: 2 },
  ctaIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: colors.primaryAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  ctaIcon: { color: "white", fontSize: fs(24), lineHeight: lh(24, 1.1), fontWeight: "900" },

  infoCard: {
    backgroundColor: "#F3F4F6",
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
  infoLabel: { color: colors.textDim, fontSize: fs(16), lineHeight: lh(16), marginBottom: 6 },
  infoValue: { color: colors.text, fontSize: fs(20), lineHeight: lh(20, 1.5), fontWeight: "700" },
});
