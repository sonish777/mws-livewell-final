// app/onboarding/profile-wizard.tsx
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { Platform, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
import { api } from "../../lib/api";
import { store } from "../../lib/storage";
import { colors, radius } from "../../theme";

type MeasurementSystem = "metric" | "imperial";
type LivingSituation = "alone" | "with_partner" | "with_family" | "with_others";

const DIET_OPTIONS = ["vegetarian", "vegan", "halal", "gluten-free"] as const;

export default function OnboardingProfileWizard() {
    const { next, name } = useLocalSearchParams<{ next?: string; name: string }>();

    // --- State for all steps ---
    const [age, setAge] = React.useState<string>("");
    // Address fields (split to match API)
    const [address1, setAddress1] = React.useState<string>("");
    const [address2, setAddress2] = React.useState<string>("");
    const [city, setCity] = React.useState<string>("");
    const [state, setState] = React.useState<string>("");
    const [postal, setPostal] = React.useState<string>("");
    const [country, setCountry] = React.useState<string>("");

    const [phone, setPhone] = React.useState<string>("");

    // Allergies free text (comma-separated, optional)
    const [allergies, setAllergies] = React.useState<string>("");

    // Dietary checkboxes (must be one of DIET_OPTIONS)
    const [dietSet, setDietSet] = React.useState<Set<string>>(new Set());

    const [emgName, setEmgName] = React.useState<string>("");
    const [emgPhone, setEmgPhone] = React.useState<string>("");

    const [living, setLiving] = React.useState<LivingSituation>("with_family");
    const [hasCaregiver, setHasCaregiver] = React.useState<boolean>(false);

    const [height, setHeight] = React.useState<string>(""); // number as string
    const [weight, setWeight] = React.useState<string>("");
    const [measure, setMeasure] = React.useState<MeasurementSystem>("metric");

    // --- Wizard index ---
    const steps = React.useMemo(
        () => [
            { key: "age" },
            { key: "address" },
            { key: "phone" },
            { key: "allergies" },
            { key: "dietary" },
            { key: "emg_name" },
            { key: "emg_phone" },
            { key: "living" },
            { key: "body" } // height/weight/system
        ],
        []
    );
    const [i, setI] = React.useState(0);
    const pct = Math.round(((i + 1) / steps.length) * 100);

    const goBack = () => setI((n) => Math.max(0, n - 1));
    const goNext = () => setI((n) => Math.min(steps.length - 1, n + 1));

    // Validation (keep light; match your “Skip” affordance)
    const isAgeValid = /^\d{1,3}$/.test(age) && Number(age) > 0 && Number(age) < 130;
    const validPhone = (v: string) => /^\+?[0-9\s\-()]{6,}$/.test(v);
    const nextDisabled =
        (steps[i].key === "age" && !isAgeValid) ||
        (steps[i].key === "phone" && !!phone && !validPhone(phone)) ||
        (steps[i].key === "emg_phone" && !!emgPhone && !validPhone(emgPhone)) ||
        (steps[i].key === "body" && ((height && isNaN(Number(height))) || (weight && isNaN(Number(weight)))));

    const skip = () => goNext();

    // Submit → POST /onboarding/profile
    async function submit() {
        const payload = {
            name: name || "",
            dietaryPreferences: Array.from(dietSet) as string[],
            allergies: allergies
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            address_line1: address1 || undefined,
            address_line2: address2 || undefined,
            city: city || undefined,
            state: state || undefined,
            postal_code: postal || undefined,
            country: country || undefined,
            living_situation: living, // <- matches enum: alone | with_partner | with_family | with_others
            has_caregiver: hasCaregiver,
            emergency_contact_name: emgName || undefined,
            emergency_contact_phone: emgPhone || undefined,
            height: height ? Number(height) : undefined,
            weight: weight ? Number(weight) : undefined,
            measurement_system: measure
            // If backend needs age explicitly, include it:
            // age: age ? Number(age) : undefined,
            // If backend accepts phone, include it as well:
            // phone: phone || undefined,
        };
        console.log("Submitting profile data...", payload);

        try {
            const res = await api.post<{
                success: boolean;
                message?: string;
                next_stage?: string;
            }>("/onboarding/profile", payload);

            const target = res?.next_stage === "frailty_assessment" ? "/frailty" : typeof next === "string" && next.startsWith("/") ? next : "/home";

            router.replace(target);
        } catch (e: any) {
            console.log("Profile submit failed:", e?.message || e);
        }
    }

    const onNext = () => {
        if (i < steps.length - 1) goNext();
        else submit();
    };

    // below submit()
    async function finishAndGoFrailty() {
        await submit(); // post /onboarding/profile (already handles errors)
        router.replace("/frailty"); // open your app/frailty/index screen
    }

    // Helpers
    const toggleDiet = (opt: string) => {
        setDietSet((prev) => {
            const next = new Set(prev);
            if (next.has(opt)) next.delete(opt);
            else next.add(opt);
            return next;
        });
    };

    // --- UI pieces (prettier) ---
    const ProgressBar = () => (
        <View style={{ marginBottom: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
                <Text style={{ color: colors.text, fontSize: 12 }}>
                    Question {i + 1} of {steps.length}
                </Text>
                <Text style={{ color: colors.subtext, fontSize: 12 }}>{pct}%</Text>
            </View>
            <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${pct}%` }]} />
            </View>
        </View>
    );

    const Header = ({ emoji, title }: { emoji: string; title: string }) => (
        <View style={{ alignItems: "center", marginBottom: 12 }}>
            <View style={styles.badge}>
                <Text style={{ fontSize: 22 }}>{emoji}</Text>
            </View>
            <Text style={styles.h1}>{title}</Text>
        </View>
    );

    const ControlRow = ({
        onBack,
        onNext,
        nextDisabled,
        onSkip
    }: {
        onBack?: () => void;
        onNext: () => void;
        nextDisabled?: boolean;
        onSkip?: () => void;
    }) => (
        <>
            <View style={styles.controls}>
                {onBack && i > 0 ? (
                    <Pressable style={styles.secondaryBtn} onPress={onBack}>
                        <Text style={styles.secondaryTxt}>← Back</Text>
                    </Pressable>
                ) : (
                    <View style={[styles.secondaryBtn, { opacity: 0, pointerEvents: "none" }]} />
                )}

                <Pressable
                    style={[styles.primaryBtn, nextDisabled && { opacity: 0.5 }]}
                    onPress={onNext}
                    disabled={nextDisabled === true} // ← Change this line
                >
                    <Text style={styles.primaryTxt}>{i === steps.length - 1 ? "Finish" : "Next  →"}</Text>
                </Pressable>
            </View>

            {onSkip ? (
                <Pressable onPress={onSkip} style={{ marginTop: 10 }}>
                    <Text style={styles.skipLink}>Skip this question</Text>
                </Pressable>
            ) : null}
        </>
    );

    const card = (body: React.ReactNode) => <View style={styles.card}>{body}</View>;

    // --- Step screens
    let body: React.ReactNode = null;
    switch (steps[i].key) {
        case "age":
            body = card(
                <>
                    <Header emoji="🟣" title="How old are you?" />
                    <Text style={styles.label}>Your Age</Text>
                    <TextInput
                        value={age}
                        onChangeText={setAge}
                        placeholder="Enter your age"
                        placeholderTextColor="#9CA3AF"
                        keyboardType={Platform.select({ ios: "number-pad", android: "numeric", default: "numeric" })}
                        style={styles.input}
                    />
                    <ControlRow onNext={onNext} nextDisabled={!isAgeValid} onSkip={skip} />
                </>
            );
            break;

        case "address":
            body = card(
                <>
                    <Header emoji="📍" title="What is your address?" />
                    <Text style={styles.label}>Address Line 1</Text>
                    <TextInput
                        value={address1}
                        onChangeText={setAddress1}
                        placeholder="123 Main St"
                        placeholderTextColor="#9CA3AF"
                        style={styles.input}
                    />
                    <Text style={styles.label}>Address Line 2</Text>
                    <TextInput value={address2} onChangeText={setAddress2} placeholder="Apt 4B" placeholderTextColor="#9CA3AF" style={styles.input} />
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.label}>City</Text>
                            <TextInput
                                value={city}
                                onChangeText={setCity}
                                placeholder="Adelaide"
                                placeholderTextColor="#9CA3AF"
                                style={styles.input}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.label}>State</Text>
                            <TextInput
                                value={state}
                                onChangeText={setState}
                                placeholder="South Australia"
                                placeholderTextColor="#9CA3AF"
                                style={styles.input}
                            />
                        </View>
                    </View>
                    <View style={{ flexDirection: "row", gap: 10 }}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.label}>Postal Code</Text>
                            <TextInput
                                value={postal}
                                onChangeText={setPostal}
                                placeholder="5000"
                                placeholderTextColor="#9CA3AF"
                                style={styles.input}
                                keyboardType={Platform.select({ ios: "number-pad", android: "numeric", default: "numeric" })}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.label}>Country</Text>
                            <TextInput
                                value={country}
                                onChangeText={setCountry}
                                placeholder="Australia"
                                placeholderTextColor="#9CA3AF"
                                style={styles.input}
                            />
                        </View>
                    </View>

                    <Text style={styles.helper}>Example: 123 Main St, Apt 4B, Adelaide, South Australia 5000, Australia</Text>

                    <ControlRow onBack={goBack} onNext={onNext} onSkip={skip} />
                </>
            );
            break;

        case "phone":
            body = card(
                <>
                    <Header emoji="📞" title="What is your phone number?" />
                    <Text style={styles.label}>Your Phone Number</Text>
                    <TextInput
                        value={phone}
                        onChangeText={setPhone}
                        placeholder="e.g., +61 412 345 678"
                        placeholderTextColor="#9CA3AF"
                        style={styles.input}
                        keyboardType="phone-pad"
                    />
                    <ControlRow onBack={goBack} onNext={onNext} nextDisabled={!!phone && !/^\+?[0-9\s\-()]{6,}$/.test(phone)} onSkip={skip} />
                </>
            );
            break;

        case "allergies":
            body = card(
                <>
                    <Header emoji="⚠️" title="Do you have any allergies?" />
                    <Text style={styles.label}>Allergies</Text>
                    <TextInput
                        value={allergies}
                        onChangeText={setAllergies}
                        placeholder="e.g., Penicillin, Peanuts (Leave blank if none)"
                        placeholderTextColor="#9CA3AF"
                        style={[styles.input, { height: 110, textAlignVertical: "top" }]}
                        multiline
                    />
                    <Text style={styles.optional}>Optional - You can skip this if you prefer</Text>
                    <ControlRow onBack={goBack} onNext={onNext} onSkip={skip} />
                </>
            );
            break;

        case "dietary":
            body = card(
                <>
                    <Header emoji="🥗" title="Any dietary preferences?" />
                    <Text style={[styles.label, { marginBottom: 8 }]}>Select all that apply</Text>

                    <View style={styles.checkboxGrid}>
                        {DIET_OPTIONS.map((opt) => {
                            const checked = dietSet.has(opt);
                            return (
                                <Pressable key={opt} onPress={() => toggleDiet(opt)} style={[styles.checkChip, checked && styles.checkChipOn]}>
                                    <View style={[styles.checkSquare, checked && styles.checkSquareOn]}>
                                        {checked ? <Text style={{ color: "#fff", fontWeight: "700" }}>✓</Text> : null}
                                    </View>
                                    <Text style={[styles.checkChipTxt, checked && styles.checkChipTxtOn]}>{opt}</Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    <Text style={styles.helperSmall}>Each dietary preference must be one of: vegetarian, vegan, halal, gluten-free</Text>

                    <ControlRow onBack={goBack} onNext={onNext} onSkip={skip} />
                </>
            );
            break;

        case "emg_name":
            body = card(
                <>
                    <Header emoji="🧑‍🤝‍🧑" title="Emergency contact — who should we call?" />
                    <Text style={styles.label}>Contact Name</Text>
                    <TextInput
                        value={emgName}
                        onChangeText={setEmgName}
                        placeholder="Full name"
                        placeholderTextColor="#9CA3AF"
                        style={styles.input}
                    />
                    <ControlRow onBack={goBack} onNext={onNext} onSkip={skip} />
                </>
            );
            break;

        case "emg_phone":
            body = card(
                <>
                    <Header emoji="☎️" title="Emergency contact — phone number" />
                    <Text style={styles.label}>Contact Phone</Text>
                    <TextInput
                        value={emgPhone}
                        onChangeText={setEmgPhone}
                        placeholder="e.g., +61412345678"
                        placeholderTextColor="#9CA3AF"
                        keyboardType="phone-pad"
                        style={styles.input}
                    />
                    <ControlRow onBack={goBack} onNext={onNext} nextDisabled={!!emgPhone && !/^\+?[0-9\s\-()]{6,}$/.test(emgPhone)} onSkip={skip} />
                </>
            );
            break;

        case "living":
            body = card(
                <>
                    <Header emoji="🏠" title="Tell us about your living situation" />
                    <Text style={styles.label}>Living Situation</Text>
                    <View style={styles.segment}>
                        {(["alone", "with_partner", "with_family", "with_others"] as LivingSituation[]).map((opt) => (
                            <Pressable key={opt} style={[styles.segmentBtn, living === opt && styles.segmentOn]} onPress={() => setLiving(opt)}>
                                <Text style={[styles.segmentTxt, living === opt && styles.segmentTxtOn]}>{opt.replaceAll("_", " ")}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <View style={{ marginTop: 14 }}>
                        <Pressable onPress={() => setHasCaregiver((v) => !v)} style={styles.checkboxRow}>
                            <View style={[styles.checkboxBox, hasCaregiver && styles.checkboxBoxOn]}>
                                {hasCaregiver ? <Text style={{ color: "white" }}>✓</Text> : null}
                            </View>
                            <Text style={{ color: colors.text, fontSize: 14 }}>I have a caregiver</Text>
                        </Pressable>
                    </View>

                    <ControlRow onBack={goBack} onNext={onNext} onSkip={skip} />
                </>
            );
            break;

        case "body":
        case "body":
            body = card(
                <>
                    <Header emoji="📏" title="Your height & weight" />
                    <Text style={styles.label}>Measurement System</Text>
                    <View style={styles.segment}>
                        {(["metric", "imperial"] as MeasurementSystem[]).map((opt) => (
                            <Pressable key={opt} style={[styles.segmentBtn, measure === opt && styles.segmentOn]} onPress={() => setMeasure(opt)}>
                                <Text style={[styles.segmentTxt, measure === opt && styles.segmentTxtOn]}>{opt}</Text>
                            </Pressable>
                        ))}
                    </View>

                    <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.label}>Height ({measure === "metric" ? "cm" : "in"})</Text>
                            <TextInput
                                value={height}
                                onChangeText={setHeight}
                                placeholder={measure === "metric" ? "e.g., 170" : "e.g., 67"}
                                placeholderTextColor="#9CA3AF"
                                keyboardType={Platform.select({ ios: "number-pad", android: "numeric", default: "numeric" })}
                                style={styles.input}
                            />
                        </View>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.label}>Weight ({measure === "metric" ? "kg" : "lb"})</Text>
                            <TextInput
                                value={weight}
                                onChangeText={setWeight}
                                placeholder={measure === "metric" ? "e.g., 70" : "e.g., 154"}
                                placeholderTextColor="#9CA3AF"
                                keyboardType={Platform.select({ ios: "number-pad", android: "numeric", default: "numeric" })}
                                style={styles.input}
                            />
                        </View>
                    </View>

                    {/* Controls: Back + CTA */}
                    <View style={styles.controls}>
                        <Pressable style={styles.secondaryBtn} onPress={goBack}>
                            <Text style={styles.secondaryTxt}>← Back</Text>
                        </Pressable>

                        <Pressable
                            style={[styles.primaryBtn, ((height && isNaN(Number(height))) || (weight && isNaN(Number(weight)))) && { opacity: 0.5 }]}
                            onPress={finishAndGoFrailty}
                            disabled={((height && isNaN(Number(height))) || (weight && isNaN(Number(weight)))) === true}
                        >
                            <Text style={styles.primaryTxt}>Calculate Frailty Score</Text>
                        </Pressable>
                    </View>
                </>
            );
            break;
    }

    return (
        <SafeAreaView style={styles.screen}>
            <View style={styles.centerWrap}>
                <View style={styles.wizardMaxWidth}>
                    <ProgressBar />
                    {body}
                </View>
            </View>
        </SafeAreaView>
    );
}

// const styles = StyleSheet.create({
//     screen: { flex: 1, backgroundColor: "#F8FAFF" },

//     progressTrack: {
//         width: "100%", height: 8, backgroundColor: "#E7EAF3",
//         borderRadius: 999,
//     },
//     progressFill: {
//         height: 8, backgroundColor: colors.text, borderRadius: 999,
//     },

//     card: {
//         marginTop: 6,
//         backgroundColor: "#FFFFFF",
//         borderRadius: radius.lg,
//         borderWidth: 1,
//         borderColor: "#E5E7EB",
//         padding: 18,
//         shadowColor: "#4b5563",
//         shadowOpacity: 0.08,
//         shadowRadius: 16,
//         elevation: 3,
//     },

//     badge: {
//         width: 68, height: 68, borderRadius: 34,
//         backgroundColor: "#F1F5FF",
//         alignItems: "center", justifyContent: "center",
//         marginBottom: 8, alignSelf: "center",
//         borderWidth: 1, borderColor: "#E5E7EB",
//     },
//     h1: { fontSize: 22, fontWeight: "800", color: colors.text, textAlign: "center" },

//     label: { marginTop: 10, marginBottom: 6, fontSize: 16, color: colors.text },
//     input: {
//         borderWidth: 1, borderColor: "#D1D5DB",
//         backgroundColor: "#FAFAFA",
//         borderRadius: radius.md,
//         paddingVertical: 12,
//         paddingHorizontal: 14,
//         fontSize: 16,
//         color: colors.text,
//     },
//     helper: { marginTop: 8, color: colors.subtext, fontSize: 12 },
//     helperSmall: { marginTop: 6, color: colors.subtext, fontSize: 11 },
//     optional: { marginTop: 6, color: colors.subtext, fontSize: 12 },

//     controls: { flexDirection: "row", gap: 12, marginTop: 16 },
//     primaryBtn: {
//         flex: 1, backgroundColor: colors.indigo, borderRadius: radius.md,
//         paddingVertical: 14, alignItems: "center",
//         shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 8, elevation: 2,
//     },
//     primaryTxt: { color: "#fff", fontSize: 16, fontWeight: "800" },
//     secondaryBtn: {
//         paddingVertical: 12, paddingHorizontal: 16, borderRadius: radius.md,
//         backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E5E7EB",
//     },
//     secondaryTxt: { color: colors.text, fontSize: 16, fontWeight: "700" },
//     skipLink: { color: "#4F46E5", textAlign: "center", textDecorationLine: "underline", fontSize: 14 },

//     segment: {
//         flexDirection: "row", flexWrap: "wrap", gap: 8,
//         backgroundColor: "#F3F4F6", borderRadius: radius.md, padding: 6,
//     },
//     segmentBtn: {
//         paddingVertical: 8, paddingHorizontal: 12,
//         borderRadius: radius.md, backgroundColor: "transparent",
//     },
//     segmentOn: { backgroundColor: "#FFFFFF", borderColor: "#E5E7EB", borderWidth: 1 },
//     segmentTxt: { color: colors.text, fontSize: 14, fontWeight: "600" },
//     segmentTxtOn: { color: colors.text },

//     checkboxRow: { flexDirection: "row", alignItems: "center", gap: 10 },
//     checkboxBox: {
//         width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: "#CBD5E1",
//         backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center",
//     },
//     checkboxBoxOn: { backgroundColor: colors.indigo, borderColor: colors.indigo },

//     checkboxGrid: {
//         flexDirection: "row",
//         flexWrap: "wrap",
//         gap: 10,
//     },
//     checkChip: {
//         flexDirection: "row",
//         alignItems: "center",
//         gap: 8,
//         backgroundColor: "#FFFFFF",
//         borderWidth: 1,
//         borderColor: "#E5E7EB",
//         borderRadius: 999,
//         paddingVertical: 8,
//         paddingHorizontal: 12,
//     },
//     checkChipOn: {
//         borderColor: colors.indigo,
//         backgroundColor: "#EEF2FF",
//     },
//     checkSquare: {
//         width: 18, height: 18, borderRadius: 4,
//         borderWidth: 1, borderColor: "#CBD5E1",
//         alignItems: "center", justifyContent: "center",
//         backgroundColor: "#FFFFFF",
//     },
//     checkSquareOn: {
//         borderColor: colors.indigo,
//         backgroundColor: colors.indigo,
//     },
//     checkChipTxt: { color: colors.text, fontSize: 14, fontWeight: "600" },
//     checkChipTxtOn: { color: colors.text },
// });
const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#F8FAFF" },

    progressTrack: {
        width: "100%",
        height: 8,
        backgroundColor: "#E7EAF3",
        borderRadius: 999
    },
    progressFill: {
        height: 8,
        backgroundColor: colors.text,
        borderRadius: 999
    },

    card: {
        marginTop: 6,
        backgroundColor: "#FFFFFF",
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: "#E5E7EB",
        padding: 18,
        shadowColor: "#4b5563",
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 3
    },

    badge: {
        width: 68,
        height: 68,
        borderRadius: 34,
        backgroundColor: "#F1F5FF",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 8,
        alignSelf: "center",
        borderWidth: 1,
        borderColor: "#E5E7EB"
    },

    // Headings and labels
    h1: { fontSize: 22, color: colors.text, textAlign: "center" },
    label: { marginTop: 10, marginBottom: 6, fontSize: 16, color: colors.text },

    // Inputs
    input: {
        borderWidth: 1,
        borderColor: "#D1D5DB",
        backgroundColor: "#FAFAFA",
        borderRadius: radius.md,
        paddingVertical: 12,
        paddingHorizontal: 14,
        fontSize: 16,
        color: colors.text
    },

    helper: { marginTop: 8, color: colors.subtext, fontSize: 13 },
    helperSmall: { marginTop: 6, color: colors.subtext, fontSize: 12 },
    optional: { marginTop: 6, color: colors.subtext, fontSize: 13 },

    controls: { flexDirection: "row", gap: 12, marginTop: 16 },

    // Buttons
    primaryBtn: {
        flex: 1,
        backgroundColor: colors.indigo,
        borderRadius: radius.md,
        paddingVertical: 14,
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 2
    },
    primaryTxt: { color: "#fff", fontSize: 17 }, // bumped up to 17 for emphasis

    secondaryBtn: {
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: radius.md,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E7EB"
    },
    secondaryTxt: { color: colors.text, fontSize: 16 },

    skipLink: {
        color: "#4F46E5",
        textAlign: "center",
        textDecorationLine: "underline",
        fontSize: 15
    },

    // Segments
    segment: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 8,
        backgroundColor: "#F3F4F6",
        borderRadius: radius.md,
        padding: 6
    },
    segmentBtn: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: radius.md,
        backgroundColor: "transparent"
    },
    segmentOn: {
        backgroundColor: "#FFFFFF",
        borderColor: "#E5E7EB",
        borderWidth: 1
    },
    segmentTxt: { color: colors.text, fontSize: 15 },
    segmentTxtOn: { color: colors.text },

    // Checkbox
    checkboxRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    checkboxBox: {
        width: 22,
        height: 22,
        borderRadius: 6,
        borderWidth: 1,
        borderColor: "#CBD5E1",
        backgroundColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center"
    },
    checkboxBoxOn: { backgroundColor: colors.indigo, borderColor: colors.indigo },

    checkboxGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },

    checkChip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E5E7EB",
        borderRadius: 999,
        paddingVertical: 8,
        paddingHorizontal: 12
    },
    checkChipOn: {
        borderColor: colors.indigo,
        backgroundColor: "#EEF2FF"
    },

    checkSquare: {
        width: 18,
        height: 18,
        borderRadius: 4,
        borderWidth: 1,
        borderColor: "#CBD5E1",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF"
    },
    checkSquareOn: {
        borderColor: colors.indigo,
        backgroundColor: colors.indigo
    },

    checkChipTxt: { color: colors.text, fontSize: 15 },
    checkChipTxtOn: { color: colors.text },
    centerWrap: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center", // ⬅️ vertical centering
        padding: 16
    },

    wizardMaxWidth: {
        width: "100%",
        maxWidth: 600,
        alignSelf: "center"
    }
});
