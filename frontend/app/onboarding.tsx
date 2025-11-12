// // import { router } from "expo-router";
// // import React from "react";
// // import { Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
// // import { store } from "../lib/storage";
// // import { colors, radius } from "../theme";

// // export default function LandingPage() {
// //   const [name, setName] = React.useState(store.get<string>("profile:name", ""));

// //   const handleContinue = () => {
// //     const clean = name.trim();
// //     if (clean) store.set("profile:name", clean);
// //     router.push({ pathname: "/onboarding", params: { name: clean } });
// //   };

// //   return (
// //     <SafeAreaView style={styles.screen}>
// //       <View style={styles.card}>
// //         <View style={styles.iconCircle}>
// //           <Text style={styles.iconHeart}>💙</Text>
// //         </View>

// //         <Text style={styles.title}>Welcome to LiveWell!</Text>
// //         <Text style={styles.subtitle}>Your personal health companion</Text>

// //         {/* ✅ Keep this section */}
// //         <View style={styles.listBox}>
// //           {[
// //             "Track your daily wellness and health",
// //             "Manage medications and medical information",
// //             "Connect with a supportive community",
// //             "Access helpful health resources",
// //           ].map((line, i) => (
// //             <View key={i} style={styles.listItem}>
// //               <Text style={styles.check}>✓</Text>
// //               <Text style={styles.listText}>{line}</Text>
// //             </View>
// //           ))}
// //         </View>

// //         <Text style={styles.question}>What should we call you?</Text>

// //         <TextInput
// //           value={name}
// //           onChangeText={setName}
// //           placeholder="Enter your name"
// //           placeholderTextColor="#9CA3AF"
// //           style={styles.input}
// //         />

// //         <Pressable
// //           style={styles.primaryBtn}
// //           onPress={handleContinue}
// //         >
// //           <Text style={styles.primaryTxt}>Sign up to continue</Text>
// //         </Pressable>

// //         <Pressable onPress={() => router.replace("/home")}>
// //           <Text style={styles.skipTxt}>Skip for now</Text>
// //         </Pressable>
// //       </View>
// //     </SafeAreaView>
// //   );
// // }

// // const styles = StyleSheet.create({
// //   screen: {
// //     flex: 1,
// //     backgroundColor: "#F8FAFF",
// //     justifyContent: "center",
// //     alignItems: "center",
// //     padding: 16,
// //   },
// //   card: {
// //     width: "100%",
// //     maxWidth: 420,
// //     backgroundColor: "#FFFFFF",
// //     borderRadius: radius.lg,
// //     borderWidth: 1,
// //     borderColor: "#E5E7EB",
// //     padding: 24,
// //     alignItems: "center",
// //     shadowColor: "#000",
// //     shadowOpacity: 0.05,
// //     shadowRadius: 10,
// //     elevation: 2,
// //   },
// //   iconCircle: {
// //     width: 64,
// //     height: 64,
// //     borderRadius: 32,
// //     backgroundColor: "#EEF2FF",
// //     alignItems: "center",
// //     justifyContent: "center",
// //     marginBottom: 16,
// //   },
// //   iconHeart: { fontSize: 28 },
// //   title: { fontSize: 22, fontWeight: "600", color: colors.text },
// //   subtitle: { fontSize: 14, color: colors.subtext, marginTop: 4 },

// //   listBox: {
// //     width: "100%",
// //     backgroundColor: "#F1F5FF",
// //     borderRadius: radius.md,
// //     paddingVertical: 14,
// //     paddingHorizontal: 18,
// //     marginTop: 20,
// //   },
// //   listItem: {
// //     flexDirection: "row",
// //     alignItems: "center",
// //     marginBottom: 6,
// //   },
// //   check: { color: "#10B981", fontWeight: "700", marginRight: 8 },
// //   listText: { color: colors.text, fontSize: 14, fontWeight: "400" },

// //   question: {
// //     fontSize: 15,
// //     color: colors.text,
// //     marginTop: 24,
// //     marginBottom: 10,
// //     alignSelf: "flex-start",
// //   },
// //   input: {
// //     width: "100%",
// //     borderWidth: 1,
// //     borderColor: "#D1D5DB",
// //     borderRadius: radius.md,
// //     paddingVertical: 12,
// //     paddingHorizontal: 14,
// //     fontSize: 16,
// //     color: colors.text,
// //     backgroundColor: "#FAFAFA",
// //   },

// //   primaryBtn: {
// //     backgroundColor: colors.indigo,
// //     borderRadius: radius.md,
// //     paddingVertical: 14,
// //     paddingHorizontal: 40,
// //     marginTop: 16,
// //     alignItems: "center",
// //   },
// //   primaryTxt: { color: "#fff", fontSize: 16, fontWeight: "600" },

// //   skipTxt: {
// //     color: colors.subtext,
// //     marginTop: 12,
// //     textDecorationLine: "underline",
// //     fontSize: 14,
// //     fontWeight: "400",
// //   },
// // });


// import { router } from "expo-router";
// import React from "react";
// import { Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
// import { store } from "../lib/storage";
// import { colors, radius } from "../theme";

// export default function LandingPage() {
//   const [name, setName] = React.useState(store.get<string>("profile:name", ""));

//   // 🔹 Navigate to the onboarding/setup screen with name
//   const handleContinue = () => {
//     const clean = name.trim();
//     if (clean) store.set("profile:name", clean);
//     router.push({ pathname: "/onboarding/setup", params: { name: clean } }); // 👈 updated destination
//   };

//   return (
//     <SafeAreaView style={styles.screen}>
//       <View style={styles.card}>
//         <View style={styles.iconCircle}>
//           <Text style={styles.iconHeart}>💙</Text>
//         </View>

//         <Text style={styles.title}>Welcome to LiveWell!</Text>
//         <Text style={styles.subtitle}>Your personal health companion</Text>

//         <View style={styles.listBox}>
//           {[
//             "Track your daily wellness and health",
//             "Manage medications and medical information",
//             "Connect with a supportive community",
//             "Access helpful health resources",
//           ].map((line, i) => (
//             <View key={i} style={styles.listItem}>
//               <Text style={styles.check}>✓</Text>
//               <Text style={styles.listText}>{line}</Text>
//             </View>
//           ))}
//         </View>

//         <Text style={styles.question}>What should we call you?</Text>
//         <TextInput
//           value={name}
//           onChangeText={setName}
//           placeholder="Enter your name"
//           placeholderTextColor="#9CA3AF"
//           style={styles.input}
//         />

//         {/* 🔹 On press → /onboarding/setup */}
//         <Pressable style={styles.primaryBtn} onPress={handleContinue}>
//           <Text style={styles.primaryTxt}>Sign up to continue</Text>
//         </Pressable>

//         <Pressable onPress={() => router.replace("/home")}>
//           <Text style={styles.skipTxt}>Skip for now</Text>
//         </Pressable>
//       </View>
//     </SafeAreaView>
//   );
// }

// const styles = StyleSheet.create({
//   screen: {
//     flex: 1,
//     backgroundColor: "#F8FAFF",
//     justifyContent: "center",
//     alignItems: "center",
//     padding: 16,
//   },
//   card: {
//     width: "100%",
//     maxWidth: 420,
//     backgroundColor: "#FFFFFF",
//     borderRadius: radius.lg,
//     borderWidth: 1,
//     borderColor: "#E5E7EB",
//     padding: 24,
//     alignItems: "center",
//     shadowColor: "#000",
//     shadowOpacity: 0.05,
//     shadowRadius: 10,
//     elevation: 2,
//   },
//   iconCircle: {
//     width: 64,
//     height: 64,
//     borderRadius: 32,
//     backgroundColor: "#EEF2FF",
//     alignItems: "center",
//     justifyContent: "center",
//     marginBottom: 16,
//   },
//   iconHeart: { fontSize: 28 },
//   title: { fontSize: 22, fontWeight: "600", color: colors.text },
//   subtitle: { fontSize: 14, color: colors.subtext, marginTop: 4 },
//   listBox: {
//     width: "100%",
//     backgroundColor: "#F1F5FF",
//     borderRadius: radius.md,
//     paddingVertical: 14,
//     paddingHorizontal: 18,
//     marginTop: 20,
//   },
//   listItem: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
//   check: { color: "#10B981", fontWeight: "700", marginRight: 8 },
//   listText: { color: colors.text, fontSize: 14, fontWeight: "400" },
//   question: {
//     fontSize: 15,
//     color: colors.text,
//     marginTop: 24,
//     marginBottom: 10,
//     alignSelf: "flex-start",
//   },
//   input: {
//     width: "100%",
//     borderWidth: 1,
//     borderColor: "#D1D5DB",
//     borderRadius: radius.md,
//     paddingVertical: 12,
//     paddingHorizontal: 14,
//     fontSize: 16,
//     color: colors.text,
//     backgroundColor: "#FAFAFA",
//   },
//   primaryBtn: {
//     backgroundColor: colors.indigo,
//     borderRadius: radius.md,
//     paddingVertical: 14,
//     paddingHorizontal: 40,
//     marginTop: 16,
//     alignItems: "center",
//   },
//   primaryTxt: { color: "#fff", fontSize: 16, fontWeight: "600" },
//   skipTxt: {
//     color: colors.subtext,
//     marginTop: 12,
//     textDecorationLine: "underline",
//     fontSize: 14,
//     fontWeight: "400",
//   },
// });
