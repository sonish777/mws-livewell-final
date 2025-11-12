// // components/ScrapedCards.tsx
// import * as React from "react";
// import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
// import { api } from "../lib/api";
// import { useAuth } from "../providers/AuthProvider"; // <-- add
// import Card from "./Card";

// export type ResourceItem = {
//   _id: string;
//   resourceType: "EXTERNAL" | "INTERNAL";
//   category?: string | null;
//   title: string;
//   summary?: string | null;
//   content?: string | null;
//   imageUrl?: string | null;
//   url?: string | null;
//   source?: string | null;
//   createdAt?: string;
//   updatedAt?: string;
//   __v?: number;
// };

// export function ScrapedCards({ limit = 3 }: { limit?: number }) {
//   const [items, setItems] = React.useState<ResourceItem[] | null>(null);
//   const [loading, setLoading] = React.useState(false);
//   const [error, setError] = React.useState<string | null>(null);
//   const { user } = useAuth(); 

//   const load = React.useCallback(async () => {
    
//     setLoading(true);
//     setError(null);
//     try {
//       const data = await api.get<ResourceItem[]>("/resources");
//       setItems(Array.isArray(data) ? data.slice(0, limit) : []);
//     } catch (e: any) {
//       setError(e?.message ?? "Failed to load");
//       setItems([]);
//     } finally {
//       setLoading(false);
//     }
//   }, [limit]);

//   React.useEffect(() => { load(); }, [load]);

//   if (loading && !items) {
//     return (
//       <View style={styles.row}>
//         <ActivityIndicator />
//       </View>
//     );
//   }
//   if (error) {
//     return (
//       <View style={styles.row}>
//         <Text style={{ color: "#991b1b" }}>Couldn’t load resources: {error}</Text>
//       </View>
//     );
//   }
//   if (!items || items.length === 0) {
//     return (
//       <View style={styles.row}>
//         <Text style={{ color: "#6b7280" }}>No resources yet.</Text>
//       </View>
//     );
//   }

//   return (
//     <View>
//       <Text style={styles.heading}>Recommended for you</Text>
//       <View style={styles.row}>
//         {items.map((r) => (
//           <Card key={r._id} style={styles.card}>
//             {!!r.imageUrl && (
//               <Image source={{ uri: r.imageUrl }} style={styles.banner} resizeMode="cover" />
//             )}
//             <Text style={styles.title}>{r.title}</Text>
//             <View style={styles.metaRow}>
//               {!!r.source && <Text style={styles.meta}>{r.source}</Text>}
//               {!!r.category && r.category !== "Unknown" && (
//                 <View style={styles.badge}><Text style={styles.badgeText}>{r.category}</Text></View>
//               )}
//             </View>
//             {!!r.summary && <Text style={styles.summary}>{r.summary}</Text>}
//             {!!r.url && (
//               <Pressable
//                 style={styles.cta}
//                 onPress={() => Linking.openURL(r.url!)}
//                 accessibilityRole="button"
//               >
//                 <Text style={styles.ctaText}>Open resource</Text>
//               </Pressable>
//             )}
//           </Card>
//         ))}
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   heading: { fontSize: 18, fontWeight: "800", marginBottom: 8, color: "#111827" },
//   row: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
//   card: { flex: 1, minWidth: 280, padding: 12, gap: 8, backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: "#e5e7eb" },
//   banner: { width: "100%", height: 110, borderRadius: 8 },
//   title: { fontSize: 16, fontWeight: "700", color: "#111827" },
//   metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
//   meta: { fontSize: 12, color: "#6b7280" },
//   badge: { borderRadius: 999, backgroundColor: "#F3F4F6", paddingHorizontal: 10, paddingVertical: 4 },
//   badgeText: { fontSize: 12, color: "#111827" },
//   summary: { fontSize: 13, color: "#374151" },
//   cta: { alignSelf: "flex-start", backgroundColor: "#111827", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginTop: 4 },
//   ctaText: { color: "#fff", fontWeight: "700" },
// });



import * as React from "react";
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { api } from "../lib/api";
import { useAuth } from "../providers/AuthProvider";
import Card from "./Card";

export type ResourceItem = {
  _id: string;
  resourceType: "EXTERNAL" | "INTERNAL";
  category?: string | null;
  title: string;
  summary?: string | null;
  content?: string | null;
  imageUrl?: string | null;
  url?: string | null;
  source?: string | null;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
};

export function ScrapedCards({ limit = 3 }: { limit?: number }) {
  const { user } = useAuth();
  const [items, setItems] = React.useState<ResourceItem[] | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!user) return; // wait until signed in, so Bearer token is present
    setLoading(true);
    setError(null);
    try {
      // if your API supports pagination/limit, you can use `/resources?limit=${limit}`
      const data = await api.get<ResourceItem[]>("/resources");
      setItems(Array.isArray(data) ? data.slice(0, limit) : []);
    } catch (e: any) {
      setError(e?.message ?? "Failed to load");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [user, limit]);

  // Load when user becomes available (and on limit change)
  React.useEffect(() => { load(); }, [load]);

  if (!user) {
    return (
      <View style={styles.row}>
        <Text style={{ color: "#6b7280" }}>Sign in to see your personalised resources.</Text>
      </View>
    );
  }

  if (loading && !items) {
    return (
      <View style={styles.row}>
        <ActivityIndicator />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.row}>
        <Text style={{ color: "#991b1b" }}>Couldn’t load resources: {error}</Text>
      </View>
    );
  }

  if (!items || items.length === 0) {
    return (
      <View>
        <Text style={styles.heading}>Recommended for you</Text>
        <View style={styles.row}>
          <Text style={{ color: "#6b7280" }}>No resources yet.</Text>
        </View>
      </View>
    );
  }

  return (
    <View>
      <Text style={styles.heading}>Recommended for you</Text>
      <View style={styles.row}>
        {items.map((r) => (
          <Card key={r._id} style={styles.card}>
            {!!r.imageUrl && (
              <Image source={{ uri: r.imageUrl }} style={styles.banner} resizeMode="cover" />
            )}
            <Text style={styles.title}>{r.title}</Text>
            <View style={styles.metaRow}>
              {!!r.source && <Text style={styles.meta}>{r.source}</Text>}
              {!!r.category && r.category !== "Unknown" && (
                <View style={styles.badge}><Text style={styles.badgeText}>{r.category}</Text></View>
              )}
            </View>
            {!!r.summary && <Text style={styles.summary}>{r.summary}</Text>}
            {!!r.url && (
              <Pressable style={styles.cta} onPress={() => Linking.openURL(r.url!)} accessibilityRole="button">
                <Text style={styles.ctaText}>Open resource</Text>
              </Pressable>
            )}
          </Card>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 18, fontWeight: "500", marginBottom: 8, color: "#111827" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  card: { flex: 1, minWidth: 280, padding: 12, gap: 8, backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: "#e5e7eb" },
  banner: { width: "100%", height: 110, borderRadius: 8 },
  title: { fontSize: 16, fontWeight: "600", color: "#111827" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  meta: { fontSize: 12, color: "#6b7280" },
  badge: { borderRadius: 999, backgroundColor: "#F3F4F6", paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, color: "#111827" },
  summary: { fontSize: 13, color: "#374151" },
  cta: { alignSelf: "flex-start", backgroundColor: "#111827", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, marginTop: 4 },
  ctaText: { color: "#fff", fontWeight: "700" },
});
