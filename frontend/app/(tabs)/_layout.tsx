import { Feather, Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
// app/(tabs)/_layout.tsx

export default function TabsLayout() {
  // (optional but safe on web)
  React.useEffect(() => {
    (Ionicons as any)?.loadFont?.();
    (Feather as any)?.loadFont?.();
  }, []);

  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: "#4F46E5" }}>
      <Tabs.Screen
        name="home"
        options={{ title: "Home", tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profile", tabBarIcon: ({ color, size }) => <Ionicons name="person" color={color} size={size} /> }}
      />

      <Tabs.Screen
        name="chat"
        options={{
          title: "Chat",
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons
              // fallback between outline/solid across Ionicons versions
              name={focused ? "chatbubble-ellipses" : ("chatbubble-ellipses-outline" as any)}
              color={color}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="events"
        options={{
          title: "Events",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" color={color} size={size} />
          ),
        }}
      />
    <Tabs.Screen
  name="vaccination"
  options={{
    title: "Vaccination",
    tabBarIcon: ({ color, size }) => (
      <Ionicons name="medkit-outline" color={color} size={size} />
    ),
  }}
/>

     <Tabs.Screen
        name="Leaderboard"
        options={{
          title: "Leaders",
          tabBarIcon: ({ color, size, focused }) => (
            <Feather name={focused ? "bar-chart-2" : "award"} color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  ); }




// // app/(tabs)/_layout.tsx
// import { Feather, Ionicons } from "@expo/vector-icons"; // ← add Feather
// import { Tabs } from "expo-router";
// import React from "react";

// export default function TabsLayout() {
//   // (optional but safe on web)
//   React.useEffect(() => {
//     (Ionicons as any)?.loadFont?.();
//     (Feather as any)?.loadFont?.();
//   }, []);

//   return (
//     <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: "#4F46E5" }}>
//       <Tabs.Screen
//         name="home"
//         options={{ title: "Home", tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color} size={size} /> }}
//       />
//       <Tabs.Screen
//         name="profile"
//         options={{ title: "Profile", tabBarIcon: ({ color, size }) => <Ionicons name="person" color={color} size={size} /> }}
//       />
//       <Tabs.Screen
//         name="chat"
//         options={{
//           title: "Chat",
//           tabBarIcon: ({ color, size, focused }) => (
//             <Ionicons
//               name={focused ? ("chatbubble-ellipses" as any) : ("chatbubble-ellipses-outline" as any)}
//               color={color}
//               size={size}
//             />
//           ),
//         }}
//       />
//       <Tabs.Screen
//         name="events"
//         options={{ title: "Events", tabBarIcon: ({ color, size }) => <Ionicons name="calendar-outline" color={color} size={size} /> }}
//       />
//       <Tabs.Screen
//         name="dashboard"
//         options={{ title: "Dashboard", tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" color={color} size={size} /> }}
//       />
    
//       {/* ✅ Leaderboard: Feather icons (no trophy dependency) */}
      
//     </Tabs>
//   );
// }

