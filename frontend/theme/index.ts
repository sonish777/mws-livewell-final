// theme/index.ts
// centralized colors / radii / shadows
import { StyleSheet } from "react-native";

export const colors = {
  bg: "#F6FAFF",
  card: "#FFFFFF",
  border: "#E5E7EB",
  text: "#0F172A",
  subtext: "#475569",
  primary: "#2563EB",
  primarySoft: "#E8EDFF",
  success: "#16A34A",
  warning: "#F59E0B",
  indigo: "#4F46E5",
};

export const radius = { sm: 8, md: 14, lg: 18 };

export const shadow = {
  shadowColor: "#000",
  shadowOpacity: 0.08,
  shadowRadius: 18,
  shadowOffset: { width: 0, height: 10 },
  elevation: 4,
};

export const styles = StyleSheet.create({
  // === Text ===
  baseText: {
    fontSize: 18, fontWeight: "600", marginBottom: 8, color: "#111827"
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827"
  },
  sub: {
    fontSize: 16,
    color: colors.subtext,
  },

  // Labels (forms)
  fieldLabel: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.subtext,
    marginBottom: 6,
  },

  // === Inputs (React Native TextInput) ===
  input: {
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.card,
  },

  // === Buttons ===
  secondary: {
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },

  // Bordered small action button (e.g., +1 on checklist)
  secondaryBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
  },

  // Compact filled button that DOES NOT stretch full width
  smallButton: {
    backgroundColor: colors.primary,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-start", // 👈 keeps it content-width
  },
  smallButtonText: {
    color: "#0c0303ff",
    fontWeight: "600",
    fontSize: 16,
  },

  outline: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
  },
  outlineText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.primary,
  },

  // === Layout ===
  grid: {
    width: "100%",
    maxWidth: 1040,
    marginBottom: 20,
  },
  col: {
    flex: 1,
    padding: 16,
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },

  normalPickerButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "space-between",
    flexDirection: "row",
    minHeight: 44, // normal touch target
  },
  normalPickerText: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text,
  },
  normalPickerIconText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.primary,
  },



  // Form row used in DailyRemindersCard: [ Habit | Time | (Save) ]
  formRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    flexWrap: "wrap",        // allow wrapping on narrow widths
    gap: 12,                 // spacing between columns
  },
  formColGrow: {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 200,
    maxWidth: 420,
  },
  formColFixedTime: {
    flexBasis: 160,
    width: 160,
    flexGrow: 0,
    flexShrink: 0,
  },
  // === Picker styles (Date / Time) ===
  pickerButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "space-between",
    flexDirection: "row",
    minHeight: 44,
  },
  pickerText: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.text,
  },
  pickerIconText: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.primary,
  },
  primaryButtonSmall: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: "#84a7f0ff", // blue-600
    alignItems: "center",
    alignSelf: "flex-start",    // 👈 ensures button only wraps its content
  },
  primaryButtonSmallPressed: {
    backgroundColor: "#7a91d2ff",
  },
  primaryButtonSmallDisabled: {
    backgroundColor: "#93c5fd",
  },
  primaryButtonSmallText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#000000ff",
  },
  primaryButtonSmallTextDisabled: {
    color: "#000101ff",
  },

});
