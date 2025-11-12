import React from "react";
import { StyleSheet, View } from "react-native";
import { colors, radius } from "../theme";

// export default function ProgressBar({ value }: { value: number }) {
//   return (
//     <View style={styles.track}>
//       <View style={[styles.fill, { width: `${Math.min(100, Math.max(0, value))}%` }]} />
//     </View>
//   );
// }

export function ProgressBar({ value, height = 10 }: { value: number; height?: number }) {
  const clamped = Math.max(0, Math.min(100, value ?? 0));
  return (
    <View
      style={{
        height,
        backgroundColor: "#E9E9EF",
        borderRadius: height / 2,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: `${clamped}%`,
          height: "100%",
          backgroundColor: "#6A5ACD",
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 8, backgroundColor: "#E2E8F0", borderRadius: radius.md, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: colors.indigo },
});
