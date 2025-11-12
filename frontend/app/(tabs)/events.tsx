// app/(tabs)/events.tsx
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import * as Calendar from "expo-calendar";
import * as FileSystem from "expo-file-system";
import { useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import * as React from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../../lib/api";
import { authReady } from "../../lib/authReady";

// Mapbox imports with platform-specific handling
let MapboxGL: any = null;
let mapboxgl: any = null;

const MAPBOX_ACCESS_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;

if (Platform.OS === "web") {
    try {
        mapboxgl = require("mapbox-gl");
        require("mapbox-gl/dist/mapbox-gl.css");
    } catch (e) {
        console.warn("Mapbox GL not available for web", e);
    }
} else {
    try {
        MapboxGL = require("@rnmapbox/maps").default;
        // Set your Mapbox access token for native
        MapboxGL?.setAccessToken(MAPBOX_ACCESS_TOKEN);
    } catch (e) {
        console.warn("Mapbox native not available", e);
    }
}

// Native-only import (guarded by Platform checks at runtime)
let ExpoLocation: any = null;
let Slider: any = null;
if (Platform.OS !== "web") {
    try {
        ExpoLocation = require("expo-location");
    } catch (e) {
        console.log("expo-location not available:", e);
        ExpoLocation = null;
    }
    try {
        Slider = require("@react-native-community/slider").default;
    } catch {
        Slider = null;
    }
}

const EVENTS_PATH = "/events/upcoming";

// ---------------- Types & Seed ----------------
type EventItem = {
    id: string;
    title: string;
    description?: string;
    start: string; // ISO
    end: string; // ISO
    locationName?: string;
    address?: string;
    price?: "free" | "paid";
    category: "Library" | "Fitness" | "Health" | "Social";
    source?: string;
    coordinates?: [number, number];
};

// const SEED: EventItem[] = [
//   {
//     id: "e1",
//     title: "Beginner Tai Chi",
//     description: "Gentle movement suitable for seniors. Slow sequences to improve balance and coordination.",
//     start: "2025-10-12T10:00:00+10:30",
//     end: "2025-10-12T11:00:00+10:30",
//     locationName: "Adelaide City Library",
//     address: "Rundle Place, Adelaide SA",
//     price: "free",
//     category: "Fitness",
//     source: "City of Adelaide Library",
//   },
//   {
//     id: "e2",
//     title: "Tech Help: Bring Your Device",
//     description: "One-on-one help with phones and tablets. Get online, update apps, and learn safe browsing.",
//     start: "2025-10-13T14:00:00+10:30",
//     end: "2025-10-13T15:00:00+10:30",
//     locationName: "North Adelaide Library",
//     address: "176 Tynte St, North Adelaide",
//     price: "free",
//     category: "Library",
//     source: "City Libraries",
//   },
//   {
//     id: "e3",
//     title: "Flu Vaccination Clinic",
//     description: "Community immunisation pop-up. Quick nurse consult and jab; bring Medicare card.",
//     start: "2025-10-14T09:30:00+10:30",
//     end: "2025-10-14T10:00:00+10:30",
//     locationName: "Community Centre",
//     address: "Adelaide SA",
//     price: "free",
//     category: "Health",
//   },
//   {
//     id: "e4",
//     title: "Seniors Morning Walk",
//     description: "Social walk through the Park Lands. Gentle pace, flat path, friendly group vibe.",
//     start: "2025-10-15T08:00:00+10:30",
//     end: "2025-10-15T09:00:00+10:30",
//     locationName: "Victoria Square",
//     address: "Adelaide SA",
//     price: "free",
//     category: "Social",
//   },
// ];

// ---------------- Helpers ----------------
const CATEGORIES = ["All", "Library", "Fitness", "Health", "Social"] as const;
const router = useRouter();
type CategoryFilter = (typeof CATEGORIES)[number];

// --- Event-interests API ---
type ToggleInterestResp = { status: "added" | "removed" };
const toggleInterestPath = (id: string) => `/event-interests/${id}/toggle`;

async function toggleInterestOnServer(eventId: string): Promise<ToggleInterestResp> {
    await authReady();
    // body is empty
    return api.post<ToggleInterestResp>(toggleInterestPath(eventId), {});
}

const INTERESTED_KEY = "livewell:event_interested";

async function saveInterested(map: Record<string, boolean>) {
    try {
        await AsyncStorage.setItem(INTERESTED_KEY, JSON.stringify(map));
    } catch { }
}
async function loadInterested(): Promise<Record<string, boolean>> {
    try {
        const raw = await AsyncStorage.getItem(INTERESTED_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function fmtRange(startISO: string, endISO: string) {
    const s = new Date(startISO);
    const e = new Date(endISO);
    const day = s.toLocaleDateString([], { weekday: "short", day: "2-digit", month: "short" });
    const st = s.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const et = e.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return `${day} • ${st}—${et}`;
}

function toICS(iso: string) {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
}
function escapeICS(s: string) {
    return s.replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
}

function makeSummary(e: EventItem) {
    if (e.description && e.description.trim()) return e.description.trim();
    const bits = [e.category, e.source, e.price === "free" ? "Free" : undefined, e.locationName].filter(Boolean);
    const head = bits.slice(0, 3).join(" • ");
    return head + (e.address ? ` — ${e.address}` : "");
}

async function shareIcsFile(filename: string, icsContent: string) {
    if (Platform.OS === "web") {
        const blob = new Blob([icsContent], { type: "text/calendar" });
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank");
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        return;
    }
    const writableDir = (FileSystem as any).cacheDirectory ?? (FileSystem as any).documentDirectory ?? null;

    if (!writableDir) {
        Alert.alert("Unable to save file", "No writable directory available.");
        return;
    }

    const uri = writableDir + filename;
    await FileSystem.writeAsStringAsync(uri, icsContent);

    try {
        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) {
            Alert.alert("File saved", `Calendar file saved to:\n${uri}\nImport it manually if needed.`);
            return;
        }
        await Sharing.shareAsync(uri, { mimeType: "text/calendar", dialogTitle: "Add to calendar" });
    } finally {
        try {
            await FileSystem.deleteAsync(uri, { idempotent: true } as any);
        } catch { }
    }
}

async function addToCalendar(item: EventItem) {
    try {
        const perm = await Calendar.requestCalendarPermissionsAsync();
        if (perm.status === "granted") {
            const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
            const cal = cals.find((c) => c.allowsModifications !== false) || cals[0];
            if (cal?.id) {
                await Calendar.createEventAsync(cal.id, {
                    title: item.title,
                    startDate: new Date(item.start),
                    endDate: new Date(item.end),
                    location: [item.locationName, item.address].filter(Boolean).join(", "),
                    notes: item.description ?? "",
                    timeZone: "Australia/Adelaide"
                });
                Alert.alert("Added to calendar", `"${item.title}" added.`);
                return;
            }
        }
    } catch {
        // ignore and fallback
    }

    const ics = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//LiveWell//Events//EN",
        "CALSCALE:GREGORIAN",
        "BEGIN:VEVENT",
        `UID:${item.id}@livewell`,
        `SUMMARY:${escapeICS(item.title)}`,
        `DTSTART:${toICS(item.start)}`,
        `DTEND:${toICS(item.end)}`,
        [item.locationName, item.address].some(Boolean) ? `LOCATION:${escapeICS([item.locationName, item.address].filter(Boolean).join(", "))}` : "",
        item.description ? `DESCRIPTION:${escapeICS(item.description)}` : "",
        "END:VEVENT",
        "END:VCALENDAR"
    ]
        .filter(Boolean)
        .join("\r\n");

    await shareIcsFile(`${item.id}.ics`, ics);
}

// ---------- Location helpers ----------
// type Coords = { lat: number; lng: number };
// type LocState = "idle" | "asking" | "granted" | "denied" | "error";

// async function getLocationOnce(): Promise<{ coords?: Coords; state: LocState }> {
//   try {
//     if (Platform.OS === "web") {
//       if (!("geolocation" in navigator)) return { state: "error" };
//       const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
//         navigator.geolocation.getCurrentPosition(resolve, reject, {
//           enableHighAccuracy: false,
//           timeout: 10000,
//           maximumAge: 10000,
//         });
//       });
//       return { state: "granted", coords: { lat: pos.coords.latitude, lng: pos.coords.longitude } };
//     }

//     if (!ExpoLocation) return { state: "error" };
//     const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
//     if (status !== "granted") return { state: "denied" };

//     const res = await ExpoLocation.getCurrentPositionAsync({
//       accuracy: ExpoLocation.Accuracy.Balanced,
//       maximumAge: 10000,
//       timeout: 10000,
//     });
//     return { state: "granted", coords: { lat: res.coords.latitude, lng: res.coords.longitude } };
//   } catch {
//     return { state: "error" };
//   }
// }
type Coords = { lat: number; lng: number };
type LocState = "idle" | "asking" | "granted" | "denied" | "error";

async function getLocationOnce(): Promise<{ coords?: Coords; state: LocState }> {
    try {
        if (Platform.OS === "web") {
            if (!("geolocation" in navigator)) return { state: "error" };
            const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, {
                    enableHighAccuracy: false,
                    timeout: 10000,
                    maximumAge: 10000
                });
            });
            return { state: "granted", coords: { lat: pos.coords.latitude, lng: pos.coords.longitude } };
        }
        if (!ExpoLocation) {
            console.log("expo-location module not loaded!");
            return { state: "error" }
        };
        const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
        console.log("Permission status:", status);
        if (status !== "granted") return { state: "denied" };
        console.log("Getting current position...");
        const res = await ExpoLocation.getCurrentPositionAsync({
            accuracy: ExpoLocation.Accuracy.Balanced,
            maximumAge: 10000,
            timeout: 10000
        });
        return { state: "granted", coords: { lat: res.coords.latitude, lng: res.coords.longitude } };
    } catch {
        return { state: "error" };
    }
}

// const BASE_API = "http://localhost:8888/events/upcoming";
// const EVENTS_PATH = "/events/upcoming"; // relative path for api.get()

type ApiEvent = {
    _id: string;
    title: string;
    url?: string;
    source?: string;
    date: string;
    location?: string;
    summary?: string;
    coordinates?: [number, number]; // [lng, lat]
};

// const makeAllUrl = () => BASE_API;
// const makeNearbyUrl = (lat: number, lng: number, radiusKm: number) =>
//   `${BASE_API}?lat=${lat}&lng=${lng}&radius=${Math.round(radiusKm)}`;

// const makeUrl = (coords: Coords | null, radius: number) => {
//   if (coords && Number.isFinite(radius) && radius > 0) {
//     const p = new URLSearchParams({
//       lat: String(coords.lat),
//       lng: String(coords.lng),
//       radius: String(Math.round(radius)),
//     });
//     return `${BASE_API}?${p.toString()}`;
//   }
//   // No permission/coords → global list
//   return BASE_API;
// };
// helpers
const makeAllPath = () => EVENTS_PATH;

const makeNearbyPath = (lat: number, lng: number, radiusKm: number) => {
    const p = new URLSearchParams({
        lat: String(lat),
        lng: String(lng),
        radius: String(Math.round(radiusKm))
    });
    return `${EVENTS_PATH}?${p.toString()}`;
};

const stripOrdinals = (s: string) => s.replace(/\b(\d+)(st|nd|rd|th)\b/gi, "$1");

function splitLocation(loc?: string) {
    if (!loc) return {};
    const parts = loc.split(",").map((x) => x.trim());
    if (parts.length <= 1) return { locationName: loc };
    return { locationName: parts[0], address: parts.slice(1).join(", ") };
}

function categorize(title?: string, source?: string): "Library" | "Fitness" | "Health" | "Social" {
    const t = `${title ?? ""} ${source ?? ""}`.toLowerCase();
    if (t.includes("library") || t.includes("author") || t.includes("book")) return "Library";
    if (t.includes("walk") || t.includes("fitness") || t.includes("run")) return "Fitness";
    if (t.includes("vaccin") || t.includes("health") || t.includes("clinic")) return "Health";
    return "Social";
}

// function parseDateRange(input: string): { start: Date; end: Date } | null {
//   if (!input) return null;

//   // Normalise weird spaces + ordinals + trim
//   let s = input.replace(/\u00A0/g, " ");            // NBSP -> space
//   s = s.replace(/\b(\d+)(st|nd|rd|th)\b/gi, "$1");  // 28th -> 28
//   s = s.trim();

//   // Helper: month name -> 0..11
//   const mon = (m: string) => {
//     const k = m.slice(0,3).toLowerCase();
//     return ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(k);
//   };

//   // Helper: build local date safely
//   const mk = (d: number, mName: string, y: number, hh = 10, mm = 0) => {
//     const mi = mon(mName);
//     if (mi < 0) return new Date(NaN);
//     return new Date(y, mi, d, hh, mm, 0, 0);
//   };

//   // 1) Try full RFC/ISO directly (e.g., "Sun, 19 Oct 2025 23:30:00 GMT")
//   const direct = new Date(s);
//   if (!isNaN(direct.getTime())) {
//     const start = direct;
//     const end = new Date(start.getTime() + 60 * 60 * 1000);
//     return { start, end };
//   }

//   // 2) Date range like "Friday, 17 October - Saturday, 18 October 2025"
//   //    Also handles "Saturday, 18 October - Sunday, 19 October 2025"
//   const rangeDash = s.match(
//     /(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,\s*)?(\d{1,2})\s+([A-Za-z]+)\s*-\s*(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,\s*)?(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i
//   );
//   if (rangeDash) {
//     const d1 = mk(parseInt(rangeDash[1],10), rangeDash[2], parseInt(rangeDash[5],10), 10, 0);
//     const d2 = mk(parseInt(rangeDash[3],10), rangeDash[4], parseInt(rangeDash[5],10), 11, 0);
//     if (!isNaN(d1.getTime()) && !isNaN(d2.getTime())) return { start: d1, end: d2 };
//   }

//   // 3) Single date with optional first time (ignore TZ words and trailing text)
//   //    e.g., "28 October 2025 1:45PM AEST for a 2:00PM start"
//   // Remove leading day name if present
//   s = s.replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,\s*/i, "");
//   // Extract core date (dd Month yyyy)
//   const dateOnly = s.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
//   if (dateOnly) {
//     const d = parseInt(dateOnly[1], 10);
//     const m = dateOnly[2];
//     const y = parseInt(dateOnly[3], 10);
//     // Optional first time (h:mm AM/PM)
//     const time12 = s.match(/(\d{1,2}):(\d{2})\s*([AP]M)/i);
//     let start: Date;
//     if (time12) {
//       let hh = parseInt(time12[1],10) % 12;
//       const mm = parseInt(time12[2],10);
//       if (/PM/i.test(time12[3])) hh += 12;
//       start = mk(d, m, y, hh, mm);
//     } else {
//       start = mk(d, m, y, 10, 0);
//     }
//     if (!isNaN(start.getTime())) {
//       const end = new Date(start.getTime() + 60 * 60 * 1000);
//       return { start, end };
//     }
//   }

//   // Couldn’t parse
//   return null;
// }

function parseDateRange(input: string): { start: Date; end: Date } | null {
    if (!input) return null;

    // 1) Normalise spaces & ordinals
    let s = input
        .replace(/[\u00A0\u202F\u2007]/g, " ") // NBSP / narrow NBSP / figure space -> space
        .replace(/\b(\d+)(st|nd|rd|th)\b/gi, "$1") // 28th -> 28
        .trim();

    // Helper: month name -> 0..11
    const mon = (m: string) => {
        const k = m.slice(0, 3).toLowerCase();
        return ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(k);
    };

    // Build a local date (no TZ headaches)
    const mk = (d: number, mName: string, y: number, hh = 10, mm = 0) => {
        const mi = mon(mName);
        if (mi < 0) return new Date(NaN);
        return new Date(y, mi, d, hh, mm, 0, 0);
    };

    // 2) Direct parse (RFC/ISO like "Sun, 19 Oct 2025 23:30:00 GMT")
    const direct = new Date(s);
    if (!isNaN(direct.getTime())) {
        const start = direct;
        const end = new Date(start.getTime() + 60 * 60 * 1000);
        return { start, end };
    }

    // 3) Ranges like "Friday, 17 October - Saturday, 18 October 2025"
    const rangeDash = s.match(
        /(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,\s*)?(\d{1,2})\s+([A-Za-z]+)\s*-\s*(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,\s*)?(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/i
    );
    if (rangeDash) {
        const y = parseInt(rangeDash[5], 10);
        const d1 = mk(parseInt(rangeDash[1], 10), rangeDash[2], y, 10, 0);
        const d2 = mk(parseInt(rangeDash[3], 10), rangeDash[4], y, 11, 0);
        if (!isNaN(d1.getTime()) && !isNaN(d2.getTime())) return { start: d1, end: d2 };
    }

    // 4) Single date with one or more times; prefer time near "start", else last time.
    //    Example: "28 October 2025 1:45PM AEST for a 2:00PM start"
    // Remove leading day name
    s = s.replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,\s*/i, "");

    const dateOnly = s.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (!dateOnly) return null;

    const d = parseInt(dateOnly[1], 10);
    const m = dateOnly[2];
    const y = parseInt(dateOnly[3], 10);

    // Collect ALL times
    const times = Array.from(s.matchAll(/(\d{1,2}):(\d{2})\s*([AP]M)/gi));
    let chosen = times[0] ?? null;

    if (times.length > 1) {
        const idxStart = s.toLowerCase().lastIndexOf("start");
        if (idxStart >= 0) {
            // Pick the time whose index is closest to (but not after) "start"
            let best = times[0];
            for (const t of times) {
                if (typeof t.index === "number" && t.index <= idxStart && t.index > (best.index ?? -1)) {
                    best = t;
                }
            }
            chosen = best;
        } else {
            // No "start" hint → use the LAST time (often the actual session time)
            chosen = times[times.length - 1];
        }
    }

    let start: Date;
    if (chosen) {
        let hh = parseInt(chosen[1], 10) % 12;
        const mm = parseInt(chosen[2], 10);
        if (/PM/i.test(chosen[3])) hh += 12;
        start = mk(d, m, y, hh, mm);
    } else {
        // No explicit time → default 10:00
        start = mk(d, m, y, 10, 0);
    }

    if (isNaN(start.getTime())) return null;
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    return { start, end };
}

// --- add a safe ISO helper and use it in normalizeApiEvent ---
const safeIso = (dt: Date | null | undefined) => (dt && !isNaN(dt.getTime()) ? dt.toISOString() : undefined);

function normalizeApiEvent(raw: ApiEvent): EventItem | null {
    const range = parseDateRange(raw.date);
    if (!range) return null;
    const { locationName, address } = splitLocation(raw.location);
    return {
        id: raw._id,
        title: raw.title ?? "Untitled",
        description: raw.summary,
        start: safeIso(range.start)!, // -> valid ISO
        end: safeIso(range.end)!, // -> valid ISO
        locationName,
        address,
        category: categorize(raw.title, raw.source),
        source: raw.source,
        coordinates: raw.coordinates
    };
}

// function normalizeApiEvent(raw: ApiEvent, userLoc?: { lat: number; lng: number }) {

//   // const range = parseDateRange(raw.date);
//   // if (!range) return null;
//   // const { locationName, address } = splitLocation(raw.location);
//   // return {
//   //   id: raw._id,
//   //   title: raw.title ?? "Untitled",
//   //   description: raw.summary,
//   //   start: range.start.toISOString(),
//   //   end: range.end.toISOString(),
//   //   locationName, address,
//   //   category: categorize(raw.title, raw.source),
//   //   source: raw.source,
//   //   // keep price undefined
//   // } as EventItem;
// }

const WebMap = ({ loc, events, radiusKm, showNearby }: { loc: Coords | null; events: EventItem[]; radiusKm: number; showNearby?: boolean }) => {
    const mapContainer = React.useRef<HTMLDivElement>(null);
    const map = React.useRef<any>(null);

    React.useEffect(() => {
        if (!mapContainer.current || !mapboxgl) return;

        mapboxgl.accessToken = MAPBOX_ACCESS_TOKEN;

        const centerLng = loc?.lng ?? 138.6007;
        const centerLat = loc?.lat ?? -34.9285;

        map.current = new mapboxgl.Map({
            container: mapContainer.current,
            style: "mapbox://styles/mapbox/streets-v12",
            center: [centerLng, centerLat],
            zoom: 12
        });

        map.current.addControl(new mapboxgl.NavigationControl(), "top-right");

        map.current.on("load", () => {
            // Add radius circle if user location exists AND showNearby is true
            if (loc && showNearby) {
                // Create circle GeoJSON
                const circleGeoJSON = createCircle(loc.lng, loc.lat, radiusKm);

                // Add circle source
                map.current.addSource("radius-circle", {
                    type: "geojson",
                    data: circleGeoJSON
                });

                // Add circle fill layer
                map.current.addLayer({
                    id: "radius-fill",
                    type: "fill",
                    source: "radius-circle",
                    paint: {
                        "fill-color": "#4F46E5",
                        "fill-opacity": 0.1
                    }
                });

                // Add circle outline layer
                map.current.addLayer({
                    id: "radius-outline",
                    type: "line",
                    source: "radius-circle",
                    paint: {
                        "line-color": "#4F46E5",
                        "line-width": 2,
                        "line-opacity": 0.5
                    }
                });
            }

            // Add user location marker
            if (loc) {
                new mapboxgl.Marker({ color: "#4F46E5" })
                    .setLngLat([loc.lng, loc.lat])
                    .setPopup(new mapboxgl.Popup().setHTML(`<strong>Your Location</strong><br/>Search radius: ${radiusKm} km`))
                    .addTo(map.current);
            }

            // Group events by coordinates to handle overlapping markers
            const coordMap = new Map<string, EventItem[]>();
            events.forEach((event) => {
                if (event.coordinates) {
                    const key = `${event.coordinates[0]},${event.coordinates[1]}`;
                    if (!coordMap.has(key)) {
                        coordMap.set(key, []);
                    }
                    coordMap.get(key)!.push(event);
                }
            });

            // Add event markers with offset for overlapping ones
            coordMap.forEach((eventsAtLocation, coordKey) => {
                if (eventsAtLocation.length === 1) {
                    // Single event at this location - no offset needed
                    const event = eventsAtLocation[0];
                    const [lng, lat] = event.coordinates!;
                    const color =
                        event.category === "Library"
                            ? "#6366f1"
                            : event.category === "Fitness"
                                ? "#10b981"
                                : event.category === "Health"
                                    ? "#ef4444"
                                    : "#06b6d4";

                    new mapboxgl.Marker({ color })
                        .setLngLat([lng, lat])
                        .setPopup(
                            new mapboxgl.Popup().setHTML(
                                `<strong>${event.title}</strong><br/>
                              ${event.locationName || ""}<br/>
                              ${fmtRange(event.start, event.end)}`
                            )
                        )
                        .addTo(map.current);
                } else {
                    // Multiple events at same location - create a cluster popup
                    const [baseLng, baseLat] = eventsAtLocation[0].coordinates!;

                    // Create popup HTML with all events
                    const popupHTML = `
                      <div style="max-height: 300px; overflow-y: auto;">
                          <strong>${eventsAtLocation.length} Events at this location</strong><br/><br/>
                          ${eventsAtLocation.map(event => `
                              <div style="margin-bottom: 12px; padding-bottom: 12px; border-bottom: 1px solid #e5e7eb;">
                                  <strong style="color: ${event.category === "Library"
                            ? "#6366f1"
                            : event.category === "Fitness"
                                ? "#10b981"
                                : event.category === "Health"
                                    ? "#ef4444"
                                    : "#06b6d4"
                        };">${event.title}</strong><br/>
                                  <span style="font-size: 12px; color: #6b7280;">${event.category}</span><br/>
                                  <span style="font-size: 12px;">${fmtRange(event.start, event.end)}</span>
                              </div>
                          `).join('')}
                      </div>
                  `;

                    // Create a custom marker element for clustered events
                    const el = document.createElement('div');
                    el.className = 'cluster-marker';
                    el.style.cssText = `
                      background-color: #4F46E5;
                      color: white;
                      border-radius: 50%;
                      width: 40px;
                      height: 40px;
                      display: flex;
                      align-items: center;
                      justify-content: center;
                      font-weight: bold;
                      border: 3px solid white;
                      box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                      cursor: pointer;
                  `;
                    el.textContent = eventsAtLocation.length.toString();

                    new mapboxgl.Marker({ element: el })
                        .setLngLat([baseLng, baseLat])
                        .setPopup(new mapboxgl.Popup({ maxWidth: '400px' }).setHTML(popupHTML))
                        .addTo(map.current);
                }
            });

            // Fit bounds to show all markers and circle
            if (loc || events.some((e) => e.coordinates)) {
                const bounds = new mapboxgl.LngLatBounds();

                if (loc && showNearby) {
                    // Add circle bounds only if showNearby is true
                    const circlePoints = createCircle(loc.lng, loc.lat, radiusKm);
                    circlePoints.geometry.coordinates[0].forEach((coord: [number, number]) => {
                        bounds.extend(coord);
                    });
                }

                events.forEach((e) => {
                    if (e.coordinates) bounds.extend(e.coordinates);
                });

                // Only fit bounds if we have something to show
                if (!bounds.isEmpty()) {
                    map.current.fitBounds(bounds, { padding: 50, maxZoom: 14 });
                }
            }
        });

        return () => map.current?.remove();
    }, [loc, events, radiusKm, showNearby]);

    return <div ref={mapContainer} style={{ width: "100%", height: 300, borderRadius: 12 }} />;
};

const NativeMap = ({ loc, events, radiusKm, showNearby }: { loc: Coords | null; events: EventItem[]; radiusKm: number; showNearby?: boolean }) => {
    if (!MapboxGL) {
        return (
            <View style={mapStyles.fallback}>
                <Text>Map not available on this platform</Text>
            </View>
        );
    }

    const centerLng = loc?.lng ?? 138.6007;
    const centerLat = loc?.lat ?? -34.9285;

    // Create circle GeoJSON for native only if showNearby is true
    const circleGeoJSON = loc && showNearby ? createCircle(loc.lng, loc.lat, radiusKm) : null;
    const eventsWithCoords = events.filter(e => e.coordinates);
    const lons = eventsWithCoords.map(e => e.coordinates![0]);
    const lats = eventsWithCoords.map(e => e.coordinates![1]);

    if (loc) {
        lons.push(loc.lng);
        lats.push(loc.lat);
    }

    let cameraBounds = null;
    if (lons.length && lats.length) {
        cameraBounds = {
            ne: [Math.max(...lons), Math.max(...lats)],
            sw: [Math.min(...lons), Math.min(...lats)],
            paddingLeft: 50,
            paddingRight: 50,
            paddingTop: 50,
            paddingBottom: 50
        };
    }
    return (
        <MapboxGL.MapView style={mapStyles.map}>
            {cameraBounds ? <MapboxGL.Camera bounds={cameraBounds} /> : <MapboxGL.Camera zoomLevel={12} centerCoordinate={[centerLng, centerLat]} />}
            {/* Radius circle */}
            {circleGeoJSON && (
                <MapboxGL.ShapeSource id="radius-circle" shape={circleGeoJSON}>
                    <MapboxGL.FillLayer
                        id="radius-fill"
                        style={{
                            fillColor: "#4F46E5",
                            fillOpacity: 0.1
                        }}
                    />
                    <MapboxGL.LineLayer
                        id="radius-outline"
                        style={{
                            lineColor: "#4F46E5",
                            lineWidth: 2,
                            lineOpacity: 0.5
                        }}
                    />
                </MapboxGL.ShapeSource>
            )}

            {/* User location marker */}
            {loc && (
                <MapboxGL.PointAnnotation id="user-location" coordinate={[loc.lng, loc.lat]}>
                    <View style={mapStyles.userMarker}>
                        <MaterialIcons name="place" size={24} color="red" />
                    </View>
                </MapboxGL.PointAnnotation>
            )}

            {/* Event markers */}
            {events.map((event, idx) => {
                if (!event.coordinates) return null;
                const [lng, lat] = event.coordinates;
                return (
                    <MapboxGL.PointAnnotation key={event.id} id={`event-${idx}`} coordinate={[lng, lat]} title={event.title}>
                        <View style={mapStyles.eventMarker}>
                            <Text style={mapStyles.markerText}>
                                {event.category === "Library"
                                    ? "📚"
                                    : event.category === "Fitness"
                                        ? "🏃"
                                        : event.category === "Health"
                                            ? "🩺"
                                            : "📍"}
                            </Text>
                        </View>
                    </MapboxGL.PointAnnotation>
                );
            })}
        </MapboxGL.MapView>
    );
};

// Helper function to create a circle polygon
function createCircle(lng: number, lat: number, radiusKm: number) {
    const points = 64;
    const coords = [];
    const distanceX = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
    const distanceY = radiusKm / 110.574;

    for (let i = 0; i < points; i++) {
        const theta = (i / points) * (2 * Math.PI);
        const x = distanceX * Math.cos(theta);
        const y = distanceY * Math.sin(theta);
        coords.push([lng + x, lat + y]);
    }
    coords.push(coords[0]); // Close the circle

    return {
        type: "Feature",
        geometry: {
            type: "Polygon",
            coordinates: [coords]
        },
        properties: {}
    };
}

// ---------------- Screen ----------------
export default function EventsScreen() {
    const [query, setQuery] = React.useState("");
    const [cat, setCat] = React.useState<CategoryFilter>("All");
    // REMOVED: freeOnly state

    const [interested, setInterested] = React.useState<Record<string, boolean>>({});
    const [going, setGoing] = React.useState<Record<string, boolean>>({});

    const [radiusKm, setRadiusKm] = React.useState<number>(25);
    const [allEvents, setAllEvents] = React.useState<EventItem[] | null>(null); // NEW
    const [nearbyEvents, setNearbyEvents] = React.useState<EventItem[] | null>(null); // NEW
    const [showNearby, setShowNearby] = React.useState<boolean>(false); // NEW
    const [loadingAll, setLoadingAll] = React.useState<boolean>(false); // NEW
    const [loadingNearby, setLoadingNearby] = React.useState<boolean>(false); // NEW
    const [errAll, setErrAll] = React.useState<string | null>(null); // NEW
    const [errNearby, setErrNearby] = React.useState<string | null>(null); // NEW

    // remote events state
    const [remote, setRemote] = React.useState<EventItem[] | null>(null);
    const [loading, setLoading] = React.useState<boolean>(false);
    const [fetchErr, setFetchErr] = React.useState<string | null>(null);

    // location state
    const [loc, setLoc] = React.useState<Coords | null>(null);
    const [locState, setLocState] = React.useState<LocState>("idle");

    const [interestLoading, setInterestLoading] = React.useState<Record<string, boolean>>({});

    // ask on first mount
    React.useEffect(() => {
        let cancelled = false;
        (async () => {
            const stored = await loadInterested();
            if (!cancelled && stored) setInterested(stored);
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    React.useEffect(() => {
        (async () => {
            setLocState("asking");
            const res = await getLocationOnce();
            setLocState(res.state);
            if (res.coords) setLoc(res.coords);
            // wire 'loc' into your scraper when ready
        })();
    }, []);

    const requestLocationAgain = React.useCallback(async () => {
        setLocState("asking");
        const res = await getLocationOnce();
        setLocState(res.state);
        if (res.coords) setLoc(res.coords);
    }, []);

    //   React.useEffect(() => {
    //   let cancelled = false;
    //   (async () => {
    //     try {
    //       setLoadingAll(true); setErrAll(null);
    //       const data: ApiEvent[] = await api.get(makeAllPath());
    //       const mapped = data.map(d => normalizeApiEvent(d)).filter((x): x is EventItem => !!x);
    //       if (!cancelled) setAllEvents(mapped);
    //     } catch (e: any) {
    //       if (!cancelled) setErrAll(e?.message ?? "Failed to load events");
    //     } finally {
    //       if (!cancelled) setLoadingAll(false);
    //     }
    //   })();
    //   return () => { cancelled = true; };
    // }, []);

    //   // NEW: fetch NEARBY whenever we have location or radius changes
    // React.useEffect(() => {
    //   if (!loc) { setNearbyEvents(null); setErrNearby(null); return; }
    //   let cancelled = false;
    //   (async () => {
    //     try {
    //       setLoadingNearby(true); setErrNearby(null);
    //       const data: ApiEvent[] = await api.get(makeNearbyPath(loc.lat, loc.lng, radiusKm));
    //       const mapped = data.map(d => normalizeApiEvent(d, loc)).filter((x): x is EventItem => !!x);
    //       if (!cancelled) setNearbyEvents(mapped);
    //     } catch (e: any) {
    //       if (!cancelled) setErrNearby(e?.message ?? "Failed to load nearby");
    //     } finally {
    //       if (!cancelled) setLoadingNearby(false);
    //     }
    //   })();
    //   return () => { cancelled = true; };
    // }, [loc, radiusKm]);

    React.useEffect(() => {
        let cancelled = false;
        (async () => {
            await authReady(); // ← wait for Firebase init once
            try {
                setLoadingAll(true);
                setErrAll(null);
                const data: ApiEvent[] = await api.get(makeAllPath());
                const mapped = data.map(normalizeApiEvent).filter((x): x is EventItem => !!x);
                if (!cancelled) setAllEvents(mapped);
            } catch (e: any) {
                if (!cancelled) setErrAll(e?.message ?? "Failed to load events");
            } finally {
                if (!cancelled) setLoadingAll(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    React.useEffect(() => {
        if (!loc) {
            setNearbyEvents(null);
            setErrNearby(null);
            return;
        }
        let cancelled = false;
        (async () => {
            await authReady(); // ← also before nearby fetch
            try {
                setLoadingNearby(true);
                setErrNearby(null);
                const data: ApiEvent[] = await api.get(makeNearbyPath(loc.lat, loc.lng, radiusKm));
                const mapped = data.map((d) => normalizeApiEvent(d, loc)).filter((x): x is EventItem => !!x);
                if (!cancelled) setNearbyEvents(mapped);
            } catch (e: any) {
                if (!cancelled) setErrNearby(e?.message ?? "Failed to load nearby");
            } finally {
                if (!cancelled) setLoadingNearby(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [loc, radiusKm]);

    const sourceEvents = React.useMemo<EventItem[]>(() => {
        if (showNearby) return nearbyEvents || [];
        return allEvents ?? []; // API-only; if you still want seeds, swap [] for SEED
    }, [showNearby, nearbyEvents, allEvents]);

    const filtered = React.useMemo(() => {
        return sourceEvents.filter((e) => {
            if (cat !== "All" && e.category !== cat) return false;
            if (query.trim()) {
                const q = query.toLowerCase();
                const blob = [e.title, e.description, e.locationName, e.address, e.category, e.source].filter(Boolean).join(" ").toLowerCase();
                if (!blob.includes(q)) return false;
            }
            return true;
        });
    }, [cat, query, sourceEvents]);

    // const filtered = React.useMemo(() => {
    //   return SEED.filter((e) => {
    //     if (cat !== "All" && e.category !== cat) return false;
    //     // REMOVED: price == "free" filter
    //     if (query.trim()) {
    //       const q = query.toLowerCase();
    //       const blob = [e.title, e.description, e.locationName, e.address, e.category, e.source]
    //         .filter(Boolean).join(" ").toLowerCase();
    //       if (!blob.includes(q)) return false;
    //     }
    //     return true;
    //   });
    // }, [cat, query]); // REMOVED freeOnly from deps

    // const toggleInterested = (id: string) =>
    //   setInterested((m) => ({ ...m, [id]: !m[id] }));

    const toggleInterested = (id: string) => {
        // optimistic flip
        // setInterested((m) => ({ ...m, [id]: !m[id] }));
        setInterested((m) => {
            const next = { ...m, [id]: !m[id] };
            saveInterested(next); // ← persist locally
            return next;
        });
        setInterestLoading((m) => ({ ...m, [id]: true }));

        (async () => {
            try {
                const res = await toggleInterestOnServer(id);
                // Reconcile with server truth:
                const serverIsInterested = res.status === "added";
                setInterested((m) => ({ ...m, [id]: serverIsInterested }));
            } catch (e: any) {
                // Roll back optimistic change on error
                setInterested((m) => ({ ...m, [id]: !m[id] }));
                Alert.alert("Couldn’t update interest", e?.message ?? "Please try again.");
            } finally {
                setInterestLoading((m) => {
                    const { [id]: _, ...rest } = m;
                    return rest;
                });
            }
        })();
    };

    const toggleGoing = (id: string) => setGoing((m) => ({ ...m, [id]: !m[id] }));

    const localWeekLabel = React.useMemo(() => {
        const d = new Date();
        const day = d.getDay();
        const diffToMon = (day + 6) % 7;
        const monday = new Date(d);
        monday.setDate(d.getDate() - diffToMon);
        const sunday = new Date(monday);
        sunday.setDate(monday.getDate() + 6);
        const fmt = (x: Date) => x.toLocaleDateString([], { month: "short", day: "numeric" });
        return `Week of ${fmt(monday)}–${fmt(sunday)}`;
    }, []);

    const locBadge = React.useMemo(() => {
        switch (locState) {
            case "asking":
                return "Locating…";
            case "granted":
                return loc ? `Near ${loc.lat.toFixed(3)}, ${loc.lng.toFixed(3)}` : "Location ready";
            case "denied":
                return "Location denied";
            case "error":
                return "Location error";
            default:
                return "Location";
        }
    }, [locState, loc]);

    const [mapScrollEnabled, setMapScrollEnabled] = React.useState(true);
    const scrollViewRef = React.useRef<ScrollView>(null);
    const mapInteractionTimer = React.useRef<NodeJS.Timeout | null>(null);
    const handleMapTouchStart = () => {
        // Clear any existing timer
        if (mapInteractionTimer.current) {
            clearTimeout(mapInteractionTimer.current);
        }
        setMapScrollEnabled(false);
    };

    const handleMapTouchEnd = () => {
        // Re-enable scroll after a short delay
        mapInteractionTimer.current = setTimeout(() => {
            setMapScrollEnabled(true);
        }, 100);
    };

    // Cleanup on unmount
    React.useEffect(() => {
        return () => {
            if (mapInteractionTimer.current) {
                clearTimeout(mapInteractionTimer.current);
            }
        };
    }, []);

    return (
        <ScrollView
            ref={scrollViewRef}
            style={styles.screen}
            contentContainerStyle={styles.container}
            scrollEnabled={mapScrollEnabled}
            nestedScrollEnabled={false}
        >
            {/* Header */}
            <View style={styles.headerRow}>
                {/* Left: Back */}
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Go back"
                    onPress={() => router.back()}
                    style={styles.backBtn}
                    // hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                    <Text style={styles.backTxt}>← Back</Text>
                </Pressable>

                {/* Center: Title */}
                <Text style={styles.title} >
                    Stay Active in Your Community!
                </Text>

                {/* Right: Spacer to balance back button width */}
                <View style={styles.headerSpacer} />
            </View>

            {/* // NEW nearby toggle */}
            <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                <Pressable
                    onPress={() => setShowNearby((v) => !v)}
                    style={[styles.chip, showNearby && styles.chipActive, { paddingVertical: 8, paddingHorizontal: 12 }]}
                >
                    <Ionicons name="navigate-outline" size={14} color={showNearby ? "#fff" : "#111827"} />
                    <Text style={[styles.chipText, showNearby && styles.chipTextActive]}>{showNearby ? "Nearby" : "All events"}</Text>
                </Pressable>
                <Text style={{ fontSize: 12, color: "#6b7280" }}>
                    {showNearby ? (loc ? `Within ~${Math.round(radiusKm)} km` : "Location needed for nearby") : "Showing all"}
                </Text>
            </View>

            {/* Subheader + status */}
            <View style={{ alignItems: "center", marginBottom: 8 }}>
                <Text style={styles.sub1}>Discover what’s on and plan your week</Text>
                <Text style={styles.sub2}>Use filters on the left; events appear on the right</Text>
                {/* <Text style={{ fontSize: 12, color: fetchErr ? "#b91c1c" : "#6b7280", marginTop: 4 }}>
          {loading
            ? "Loading events…"
            : fetchErr
              ? `Couldn’t load events: ${fetchErr}`
              : remote && remote.length
                ? (loc ? `Live events loaded within ~${Math.round(radiusKm)} km` : "Live events loaded (global)")
                : "No events yet"}
        </Text> */}
                <Text style={{ fontSize: 12, color: errAll || errNearby ? "#b91c1c" : "#6b7280", marginTop: 4 }}>
                    {loadingAll
                        ? "Loading all events…"
                        : errAll
                            ? `All events error: ${errAll}`
                            : showNearby
                                ? loadingNearby
                                    ? "Loading nearby…"
                                    : errNearby
                                        ? `Nearby error: ${errNearby}`
                                        : nearbyEvents?.length
                                            ? `Nearby events loaded (~${Math.round(radiusKm)} km)`
                                            : "No nearby events — showing All"
                                : "All events loaded"}
                </Text>
            </View>

            {/* Grid: Filters LEFT, Events RIGHT */}
            {/* Grid: Filters LEFT, Events RIGHT */}
            <View style={styles.grid}>
                {/* LEFT COLUMN: Filters + Map */}
                <View style={styles.col}>
                    {/* Filters Card */}
                    <View style={styles.card}>
                        <Text style={styles.sectionTitle}>Filters</Text>

                        {/* Search */}
                        <View style={styles.searchRow}>
                            <Ionicons name="search" size={18} color="#6b7280" />
                            <TextInput
                                value={query}
                                onChangeText={setQuery}
                                placeholder="Search events, places, topics…"
                                placeholderTextColor="#6b7280"
                                style={styles.input}
                            />
                        </View>

                        {/* Category chips (Free filter removed) */}
                        <View style={styles.chipsRow}>
                            {CATEGORIES.map((c) => (
                                <Pressable key={c} onPress={() => setCat(c)} style={[styles.chip, cat === c && styles.chipActive]}>
                                    <Text style={[styles.chipText, cat === c && styles.chipTextActive]}>{c}</Text>
                                </Pressable>
                            ))}
                        </View>

                        {/* NEW: Radius slider */}
                        <View style={{ marginTop: 16 }}>
                            <Text style={{ fontSize: 13, fontWeight: "700", color: "#111827", marginBottom: 6 }}>
                                Search radius {loc ? `(~${Math.round(radiusKm)} km)` : "(global mode)"}
                            </Text>

                            {Slider ? (
                                <Slider
                                    minimumValue={5}
                                    maximumValue={200}
                                    step={5}
                                    value={radiusKm}
                                    onValueChange={(v: number) => setRadiusKm(v)}
                                    minimumTrackTintColor="#4F46E5"
                                    maximumTrackTintColor="#e5e7eb"
                                    thumbTintColor="#4F46E5"
                                />
                            ) : (
                                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                                    <Pressable
                                        onPress={() => setRadiusKm((r) => Math.max(5, r - 5))}
                                        style={[styles.secondaryBtn, { paddingVertical: 6, paddingHorizontal: 12 }]}
                                    >
                                        <Text style={styles.secondaryText}>–</Text>
                                    </Pressable>
                                    <Text style={{ width: 64, textAlign: "center" }}>{Math.round(radiusKm)} km</Text>
                                    <Pressable
                                        onPress={() => setRadiusKm((r) => Math.min(200, r + 5))}
                                        style={[styles.secondaryBtn, { paddingVertical: 6, paddingHorizontal: 12 }]}
                                    >
                                        <Text style={styles.secondaryText}>+</Text>
                                    </Pressable>
                                </View>
                            )}

                            <Text style={{ fontSize: 12, color: "#6b7280", marginTop: 6 }}>
                                {loc
                                    ? "Drag to widen/narrow the nearby search area."
                                    : "Location not granted — showing global events. You can still adjust radius for later."}
                            </Text>
                        </View>

                        {/* Location status + retry */}
                        <View style={{ marginTop: 16, gap: 8 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                                <View style={[styles.badge, { backgroundColor: "#e5e7eb", borderColor: "#d1d5db" }]}>
                                    <Ionicons name="locate-outline" size={14} color="#111827" />
                                    <Text style={[styles.badgeTxt, { color: "#111827", marginLeft: 6 }]}>{locBadge}</Text>
                                </View>
                                <Pressable
                                    onPress={requestLocationAgain}
                                    style={[styles.secondaryBtn, { paddingVertical: 8, paddingHorizontal: 12 }]}
                                >
                                    <Ionicons name="navigate-outline" size={14} color="#4F46E5" />
                                    <Text style={[styles.secondaryText, { marginLeft: 6 }]}>Use my location</Text>
                                </Pressable>
                            </View>
                            {(locState === "denied" || locState === "error") && (
                                <Text style={{ fontSize: 12, color: "#6b7280" }}>
                                    We'll still show global events. Allow location for nearby results.
                                </Text>
                            )}
                        </View>

                        {/* Tip */}
                        <View style={styles.notice}>
                            <Text style={styles.noticeTitle}>Tip</Text>
                            <Text style={styles.noticeBody}>Select a category or search by place and topic.</Text>
                        </View>
                    </View>

                    {/* Map Card */}
                    <View style={styles.card}>
                        <Text style={styles.sectionTitle}>Event Locations</Text>
                        <View
                            style={mapStyles.container}
                            onTouchStart={handleMapTouchStart}
                            onTouchEnd={handleMapTouchEnd}
                            onTouchCancel={handleMapTouchEnd}
                        >
                            {Platform.OS === "web" ? (
                                <WebMap loc={loc} events={filtered} radiusKm={radiusKm} showNearby={showNearby} />
                            ) : (
                                <NativeMap loc={loc} events={filtered} radiusKm={radiusKm} showNearby={showNearby} />
                            )}
                        </View>
                        <Text style={{ fontSize: 12, color: "#6b7280", marginTop: 8 }}>
                            {loc
                                ? `Blue marker is your location. Circle shows ${radiusKm} km search radius. Colored markers show events.`
                                : "Enable location to see your position and search radius on the map."}
                        </Text>
                    </View>
                </View>

                {/* RIGHT COLUMN: Events list */}
                <View style={styles.col}>
                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <Text style={styles.cardTitle}>What's On</Text>
                            <View style={styles.badge}>
                                <Text style={styles.badgeTxt}>{localWeekLabel}</Text>
                            </View>
                        </View>

                        <View style={{ gap: 12 }}>
                            {filtered.map((item, idx) => {
                                const isInterested = !!interested[item.id];
                                const isGoing = !!going[item.id];
                                const avatarBg =
                                    item.category === "Library"
                                        ? "#eef2ff"
                                        : item.category === "Fitness"
                                            ? "#dcfce7"
                                            : item.category === "Health"
                                                ? "#fee2e2"
                                                : "#e0f2fe";
                                return (
                                    <View
                                        key={item.id}
                                        style={[styles.rowCard, idx % 2 === 0 ? styles.rowCardDefault : styles.rowCardAlt]}
                                        accessibilityLabel={`${item.title}, ${fmtRange(item.start, item.end)}`}
                                    >
                                        <View style={styles.rowLeft}>
                                            <View style={[styles.avatarCircle, { backgroundColor: avatarBg }]}>
                                                <Text style={{ fontSize: 22 }}>
                                                    {item.category === "Library"
                                                        ? "📚"
                                                        : item.category === "Fitness"
                                                            ? "🏃"
                                                            : item.category === "Health"
                                                                ? "🩺"
                                                                : "👥"}
                                                </Text>
                                            </View>
                                            <View style={{ flex: 1 }}>
                                                <Text style={styles.itemTitle}>{item.title}</Text>
                                                <Text style={styles.meta}>{fmtRange(item.start, item.end)}</Text>
                                                <Text style={styles.meta}>{[item.locationName, item.address].filter(Boolean).join(" • ")}</Text>

                                                <View style={styles.badgesRow}>
                                                    <View style={[styles.smallBadge, { backgroundColor: "#f2f2f7", borderColor: "#e5e7eb" }]}>
                                                        <Text style={[styles.smallBadgeTxt, { color: "#0f172a" }]}>{item.category}</Text>
                                                    </View>
                                                    {item.price === "free" && (
                                                        <View style={[styles.smallBadge, { backgroundColor: "#dcfce7", borderColor: "#bbf7d0" }]}>
                                                            <Ionicons name="pricetag" size={12} color="#065f46" />
                                                            <Text style={[styles.smallBadgeTxt, { color: "#065f46", marginLeft: 4 }]}>Free</Text>
                                                        </View>
                                                    )}
                                                    {loc && (
                                                        <View style={[styles.smallBadge, { backgroundColor: "#e0f2fe", borderColor: "#bae6fd" }]}>
                                                            <Ionicons name="navigate" size={12} color="#075985" />
                                                            <Text style={[styles.smallBadgeTxt, { color: "#075985", marginLeft: 4 }]}>
                                                                Using your location
                                                            </Text>
                                                        </View>
                                                    )}
                                                </View>

                                                <Text style={styles.desc} numberOfLines={2} ellipsizeMode="tail">
                                                    {makeSummary(item)}
                                                </Text>
                                            </View>
                                        </View>

                                        {/* Actions */}
                                        <View style={styles.rowRight}>
                                            <Pressable
                                                onPress={() => toggleInterested(item.id)}
                                                disabled={!!interestLoading[item.id]}
                                                style={[styles.pillBtn, isInterested && styles.pillOn, interestLoading[item.id] && { opacity: 0.6 }]}
                                                accessibilityRole="button"
                                            >
                                                <Ionicons
                                                    name={isInterested ? "heart" : "heart-outline"}
                                                    size={16}
                                                    color={isInterested ? "#4F46E5" : "#111827"}
                                                />
                                                <Text style={[styles.pillTxt, isInterested && styles.pillTxtOn]}>
                                                    {isInterested ? "Interested" : "Interested?"}
                                                </Text>
                                            </Pressable>

                                            <Pressable onPress={() => addToCalendar(item)} style={styles.primaryBtn} accessibilityRole="button">
                                                <Ionicons name="calendar" size={16} color="#fff" />
                                                <Text style={styles.primaryText}>Add to calendar</Text>
                                            </Pressable>
                                        </View>
                                    </View>
                                );
                            })}

                            {filtered.length === 0 && (
                                <View style={{ padding: 12 }}>
                                    <Text style={{ color: "#6b7280" }}>No events match your filters.</Text>
                                </View>
                            )}
                        </View>
                    </View>
                </View>
            </View>
        </ScrollView>
    );
}

// ---------------- Styles ----------------
const styles = StyleSheet.create({
    headerSpacer: {
        width: 64, // mirrors backBtn width to keep title centered
    },
    backBtn: { paddingVertical: 8, paddingHorizontal: 4 },
    backTxt: { fontSize: 18, color: "#4b5563" },
    screen: { flex: 1, backgroundColor: "#f9fafb" },
    container: { padding: 16, gap: 16, alignItems: "center" },

    headerRow: {
        width: "100%",
        maxWidth: 1100,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between"
    },
    title: { fontSize: 24, fontWeight: "700", textAlign: "center", color: "#111827" },
    sub1: { fontSize: 16, color: "#374151" },
    sub2: { fontSize: 14, color: "#6b7280" },

    grid: {
        width: "100%",
        maxWidth: 1100,
        flexDirection: "row",
        gap: 16,
        flexWrap: "wrap"
    },
    col: { flex: 1, minWidth: 320, gap: 12 },

    card: {
        width: "100%",
        backgroundColor: "#ffffff",
        borderColor: "#e5e7eb",
        borderWidth: 1,
        borderRadius: 16,
        padding: 12
    },

    cardHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
    cardTitle: { fontSize: 18, fontWeight: "700", color: "#111827" },
    sectionTitle: { fontSize: 16, fontWeight: "700", marginBottom: 8, color: "#111827" },

    badge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "#dcfce7",
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: "#bbf7d0"
    },
    badgeTxt: { color: "#166534", fontSize: 12, fontWeight: "600" },

    // Filters
    searchRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: "#fff",
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: "#e5e7eb"
    },
    input: { flex: 1, paddingVertical: 6, color: "#111827" },

    chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
    chip: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 999,
        backgroundColor: "#fff",
        borderWidth: 1,
        borderColor: "#e5e7eb"
    },
    chipText: { fontSize: 13, color: "#111827", fontWeight: "600" },
    chipActive: { backgroundColor: "#4F46E5", borderColor: "#4F46E5" },
    chipTextActive: { color: "#fff", fontWeight: "700" },

    notice: { marginTop: 12, backgroundColor: "#eef2ff", borderColor: "#c7d2fe", borderWidth: 1, padding: 12, borderRadius: 12 },
    noticeTitle: { fontSize: 14, fontWeight: "700", color: "#3730a3", marginBottom: 4 },
    noticeBody: { fontSize: 13, color: "#4338ca" },

    // Event rows
    rowCard: { borderRadius: 14, borderWidth: 1, padding: 12 },
    rowCardDefault: { backgroundColor: "#ffffff", borderColor: "#e5e7eb" },
    rowCardAlt: { backgroundColor: "#f9fafb", borderColor: "#e5e7eb" },

    rowLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
    rowRight: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 25, flexWrap: "wrap", marginLeft: 10 },

    avatarCircle: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
    itemTitle: { fontSize: 16, fontWeight: "600", color: "#111827" },
    meta: { color: "#6b7280", fontSize: 13, marginTop: 2 },

    badgesRow: { flexDirection: "row", gap: 8, marginTop: 8, flexWrap: "wrap" },
    smallBadge: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 999,
        borderWidth: 1
    },
    smallBadgeTxt: { fontSize: 12, fontWeight: "600" },

    desc: { marginTop: 8, color: "#4b5563", fontSize: 13, lineHeight: 18 },

    pillBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 12,
        backgroundColor: "#F5F5FC",
        borderWidth: 1,
        borderColor: "#e5e7eb"
    },
    pillOn: { backgroundColor: "#E1E0FF", borderColor: "#4F46E5" },
    pillTxt: { fontWeight: "600", color: "#111827" },
    pillTxtOn: { color: "#4F46E5" },

    primaryBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: "#4F46E5"
    },
    primaryText: { color: "#fff", fontWeight: "700" },

    secondaryBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        backgroundColor: "#EEF2FF",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#C7D2FE"
    },
    secondaryText: { color: "#4F46E5", fontWeight: "600" }
});

const mapStyles = StyleSheet.create({
    container: {
        width: "100%",
        height: 300,
        borderRadius: 12,
        overflow: "hidden",
        backgroundColor: "#f3f4f6"
    },
    map: {
        flex: 1
    },
    fallback: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f3f4f6"
    },
    userMarker: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: "#4F46E5",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 3,
        borderColor: "#fff"
    },
    eventMarker: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#fff",
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 2,
        borderColor: "#e5e7eb"
    },
    markerText: {
        fontSize: 16
    }
});
