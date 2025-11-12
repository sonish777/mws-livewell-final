// // app/(tabs)/chat.tsx
// import React, { useState, useCallback, useEffect, useRef } from "react";
// import {
//   View,
//   Text,
//   TextInput,
//   TouchableOpacity,
//   ScrollView,
//   StyleSheet,
//   Platform,
//   Alert,
//   KeyboardAvoidingView,
// } from "react-native";
// import * as Speech from "expo-speech";
// import { Audio } from "expo-av";
// import Avatar from "../../components/Avatar";
// import { useNavigation } from '@react-navigation/native';

// interface Message {
//   id: string;
//   text: string;
//   isUser: boolean;
//   timestamp: Date;
// }

// // Change this when running on mobile (LAN IP or ngrok)
// const API_BASE_URL = "https://b14a6ec1705f.ngrok-free.app";

// function ChatScreen() {
//   const navigation = useNavigation<any>(); // add <any> if TypeScript complains
//   const [messages, setMessages] = useState<Message[]>([]);
//   const [inputText, setInputText] = useState("");
//   const [isListening, setIsListening] = useState(false);
//   const [isSpeaking, setIsSpeaking] = useState(false);
//   const [isRecording, setIsRecording] = useState(false);
//   const [recording, setRecording] = useState<Audio.Recording | null>(null);
//   const recognitionRef = useRef<any>(null);
//   const scrollViewRef = useRef<ScrollView>(null);

//   // Initialize with welcome message
//   useEffect(() => {
//     const welcomeMessage: Message = {
//       id: "welcome",
//       text: "Hello! I'm your AI assistant. You can type or use voice to chat with me on both mobile and web!",
//       isUser: false,
//       timestamp: new Date(),
//     };
//     setMessages([welcomeMessage]);
//   }, []);

//   // Auto-scroll to bottom when new messages arrive
//   useEffect(() => {
//     setTimeout(() => {
//       scrollViewRef.current?.scrollToEnd({ animated: true });
//     }, 100);
//   }, [messages]);

//  // Smart Text-to-Speech cleaner for dynamic AI responses
// const cleanTextForTTS = (text: string): string => {
//   let cleanedText = text;

//   // Step 1: Remove emojis
//   cleanedText = cleanedText.replace(/[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F900}-\u{1F9FF}]|[\u{1F018}-\u{1F270}]/gu, '');

//   // Step 2: Detect and remove markdown tables completely
//   // Remove table separator lines (|---|---|)
//   cleanedText = cleanedText.replace(/^\s*\|[\s\-:=\|]*\|[\s\-:=\|]*$/gm, '');

//   // Remove any line that looks like a table row (starts and ends with |)
//   cleanedText = cleanedText.replace(/^\s*\|.*\|$/gm, '');

//   // Remove any remaining pipe-heavy content
//   cleanedText = cleanedText.replace(/\|[^|\n]*\|[^|\n]*\|/g, ' ');

//   // Step 3: Remove structured data patterns
//   // Remove markdown formatting
//   cleanedText = cleanedText.replace(/\*\*(.*?)\*\*/g, '$1'); // Bold
//   cleanedText = cleanedText.replace(/\*(.*?)\*/g, '$1'); // Italic
//   cleanedText = cleanedText.replace(/__(.*?)__/g, '$1'); // Underline
//   cleanedText = cleanedText.replace(/`([^`]*)`/g, '$1'); // Code blocks

//   // Remove lines that are mostly symbols/separators
//   cleanedText = cleanedText.replace(/^[\s\-=_*|+#]{3,}$/gm, '');

//   // Remove bullet points and numbered lists formatting
//   cleanedText = cleanedText.replace(/^\s*[-*+•]\s+/gm, '');
//   cleanedText = cleanedText.replace(/^\s*\d+\.\s+/gm, '');

//   // Step 4: Smart content extraction
//   // Split into lines and analyze each line
//   const lines = cleanedText.split('\n').map(line => line.trim()).filter(line => line.length > 0);

//   const meaningfulLines = lines.filter(line => {
//     // Skip lines that are mostly symbols, numbers, or very short
//     if (line.length < 10) return false;
//     if (line.match(/^[\s\-=_*|+#:;.,()[\]{}]+$/)) return false;

//     // Skip lines that look like headers (ALL CAPS, or mostly symbols)
//     if (line === line.toUpperCase() && line.length < 50) return false;

//     // Skip lines that are mostly technical specs/numbers
//     const wordCount = line.split(/\s+/).length;
//     const numberCount = (line.match(/\b\d+/g) || []).length;
//     const symbolCount = (line.match(/[|$%#@^&*()[\]{}]/g) || []).length;

//     // If more than 50% numbers/symbols, likely not good for speech
//     if ((numberCount + symbolCount) / wordCount > 0.5) return false;

//     // Keep lines that look like natural sentences
//     const hasVerb = line.match(/\b(is|are|was|were|have|has|had|can|could|will|would|do|does|did|get|got|make|made|know|known)\b/i);
//     const hasArticle = line.match(/\b(the|a|an|this|that|these|those)\b/i);

//     return hasVerb || hasArticle || wordCount > 5;
//   });

//   // Step 5: Reconstruct meaningful content
//   if (meaningfulLines.length > 0) {
//     cleanedText = meaningfulLines.join('. ');
//   } else {
//     // Fallback: try to extract any readable sentences from the original
//     const sentences = cleanedText.match(/[^.!?]*[.!?]/g) || [];
//     const goodSentences = sentences.filter(sentence => {
//       const words = sentence.trim().split(/\s+/).length;
//       return words >= 4 && words <= 30 && !sentence.match(/^\s*[|*-]/);
//     });

//     if (goodSentences.length > 0) {
//       cleanedText = goodSentences.slice(0, 3).join(' ');
//     } else {
//       // Last resort: create a generic summary
//       return "I've provided some information for you.";
//     }
//   }

//   // Step 6: Final cleanup
//   // Remove any remaining symbols and clean whitespace
//   cleanedText = cleanedText.replace(/[|#@$%^&*()_+=\[\]{}\\;:"<>?/~`]/g, ' ');
//   cleanedText = cleanedText.replace(/\s+/g, ' ');
//   cleanedText = cleanedText.replace(/\.\s*\./g, '.');
//   cleanedText = cleanedText.trim();

//   // Remove leading/trailing periods
//   cleanedText = cleanedText.replace(/^\.+|\.+$/g, '');

//   // Ensure it ends with a period for natural speech
//   if (cleanedText && !cleanedText.match(/[.!?]$/)) {
//     cleanedText += '.';
//   }

//   // Step 7: Length and quality check
//   if (cleanedText.length < 5) {
//     return "Response received.";
//   }

//   // Limit length for TTS (find a good breaking point)
//   if (cleanedText.length > 400) {
//     cleanedText = cleanedText.substring(0, 400);
//     const lastSentenceEnd = Math.max(
//       cleanedText.lastIndexOf('.'),
//       cleanedText.lastIndexOf('!'),
//       cleanedText.lastIndexOf('?')
//     );

//     if (lastSentenceEnd > 200) {
//       cleanedText = cleanedText.substring(0, lastSentenceEnd + 1);
//     } else {
//       cleanedText = cleanedText.trim() + '.';
//     }
//   }

//   return cleanedText;
// };

//   // Handle sending text messages (calls FastAPI backend)
//   const handleSendMessage = useCallback(async (text: string) => {
//     if (!text.trim()) return;

//     const intentResult = await detectIntentWithAI(text.trim());
//   if (intentResult.intent === "Navigate" && intentResult.screen) {
//     navigation.navigate(intentResult.screen);
//     return;
//   }

//     const userMessage: Message = {
//       id: Date.now().toString(),
//       text: text.trim(),
//       isUser: true,
//       timestamp: new Date(),
//     };

//     setMessages(prev => [...prev, userMessage]);
//     setInputText("");

//     try {
//       const response = await fetch(`${API_BASE_URL}/chat`, {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           uid: "user_123", // Replace with real user_id if needed
//           text: text.trim(),
//         }),
//       });

//       if (!response.ok) {
//         throw new Error(`HTTP error! Status: ${response.status}`);
//       }

//       const data = await response.json();
//       const aiText = data.response || "Sorry, I didn't understand that.";

//       const aiMessage: Message = {
//         id: (Date.now() + 1).toString(),
//         text: aiText,
//         isUser: false,
//         timestamp: new Date(),
//       };

//       setMessages(prev => [...prev, aiMessage]);

//       // Clean text before speaking
//       const cleanedText = cleanTextForTTS(aiText);
//       if (cleanedText.length > 0) {
//         speakText(cleanedText);
//       }
//     } catch (error) {
//       console.log("Chat API error:", error);

//       const errorMessage: Message = {
//         id: (Date.now() + 2).toString(),
//         text: "⚠️ Failed to reach AI service. Please try again.",
//         isUser: false,
//         timestamp: new Date(),
//       };

//       setMessages(prev => [...prev, errorMessage]);
//       speakText("Failed to reach AI service. Please try again.");
//     }
//   }, []);

// const detectIntentWithAI = async (text: string) => {
//   try {
//     const response = await fetch(`${API_BASE_URL}/intent`, { // create a new backend endpoint for intent
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ text }),
//     });

//     if (!response.ok) throw new Error("Intent API failed");

//     const data = await response.json();
//     // Example return: { intent: "Navigate", screen: "Dashboard" } or { intent: "Chat" }
//     return data;
//   } catch (error) {
//     console.log("AI intent detection error:", error);
//     return { intent: "Chat" };
//   }
// };

//   // Enhanced Text-to-Speech
//   const speakText = (text: string) => {
//     if (isSpeaking) {
//       Speech.stop();
//     }

//     setIsSpeaking(true);

//     const speechOptions = {
//       language: "en-US",
//       pitch: 0.95,
//       rate: 0.75,
//       quality: "enhanced" as const,
//       voice: Platform.OS === "ios"
//         ? "com.apple.ttsbundle.Samantha-compact"
//         : undefined,
//       onStart: () => setIsSpeaking(true),
//       onDone: () => setIsSpeaking(false),
//       onStopped: () => setIsSpeaking(false),
//       onError: () => setIsSpeaking(false),
//     };

//     Speech.speak(text, speechOptions);
//   };

//   const stopSpeaking = () => {
//     Speech.stop();
//     setIsSpeaking(false);
//   };

//   // Web Speech Recognition
//   const startWebSpeechRecognition = () => {
//     if (Platform.OS !== "web") return;

//     const SpeechRecognition =
//       (window as any).SpeechRecognition ||
//       (window as any).webkitSpeechRecognition;

//     if (!SpeechRecognition) {
//       Alert.alert("Not Supported", "Speech recognition is not supported in this browser");
//       return;
//     }

//     const recognition = new SpeechRecognition();
//     recognitionRef.current = recognition;

//     recognition.continuous = false;
//     recognition.interimResults = false;
//     recognition.lang = "en-US";

//     recognition.onstart = () => {
//       setIsListening(true);
//     };

//     recognition.onresult = (event: any) => {
//       const transcript = event.results[0][0].transcript;
//       handleSendMessage(transcript);
//       setIsListening(false);
//     };

//     recognition.onerror = (event: any) => {
//       console.log("Speech recognition error:", event.error);
//       setIsListening(false);
//       Alert.alert("Error", "Speech recognition failed. Please try again.");
//     };

//     recognition.onend = () => {
//       setIsListening(false);
//     };

//     recognition.start();
//   };

//   // Mobile Audio Recording for STT (still calls Groq Whisper if enabled)
//   const startRecording = async () => {
//     try {
//       const { status } = await Audio.requestPermissionsAsync();
//       if (status !== 'granted') {
//         Alert.alert("Permission Required", "Microphone permission is needed for voice input");
//         return;
//       }

//       await Audio.setAudioModeAsync({
//         allowsRecordingIOS: true,
//         playsInSilentModeIOS: true,
//         shouldDuckAndroid: true,
//         playThroughEarpieceAndroid: false,
//       });

//       const recordingInstance = new Audio.Recording();
//       await recordingInstance.prepareToRecordAsync({
//         android: {
//           extension: '.wav',
//           outputFormat: Audio.AndroidOutputFormat.DEFAULT,
//           audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
//           sampleRate: 16000,
//           numberOfChannels: 1,
//           bitRate: 128000,
//         },
//         ios: {
//           extension: '.wav',
//           audioQuality: Audio.IOSAudioQuality.HIGH,
//           sampleRate: 16000,
//           numberOfChannels: 1,
//           bitRate: 128000,
//           linearPCMBitDepth: 16,
//           linearPCMIsBigEndian: false,
//           linearPCMIsFloat: false,
//         },
//         web: {
//           mimeType: 'audio/webm',
//           bitsPerSecond: 128000,
//         },
//       });

//       await recordingInstance.startAsync();
//       setRecording(recordingInstance);
//       setIsRecording(true);
//       setIsListening(true);
//     } catch (error) {
//       console.log("Failed to start recording:", error);
//       Alert.alert("Error", "Failed to start recording. Please try again.");
//     }
//   };

//   const stopRecording = async () => {
//     if (!recording) return;

//     try {
//       setIsListening(false);
//       setIsRecording(false);

//       await recording.stopAndUnloadAsync();
//       const uri = recording.getURI();
//       setRecording(null);

//       if (uri) {
//         await processAudioFile(uri);
//       }
//     } catch (error) {
//       console.log("Failed to stop recording:", error);
//     }
//   };

//  // Process recorded audio file with Groq Whisper API
//   const processAudioFile = async (uri: string) => {
//     try {
//       // ADD YOUR GROQ API KEY HERE
//       const GROQ_API_KEY = "test";

//       // CHOOSE YOUR WHISPER MODEL:

//       const WHISPER_MODEL = "whisper-large-v3-turbo";

//       if (!GROQ_API_KEY || GROQ_API_KEY === "YOUR_GROQ_API_KEY_HERE") {
//         // Fallback to demo transcription if no API key
//         setTimeout(() => {
//           const demoTranscriptions = [
//             "Hello, how are you today?",
//             "What's the weather like?",
//             "Can you help me with something?",
//             "Tell me a joke",
//             "What time is it?",
//           ];

//           const randomTranscription = demoTranscriptions[
//             Math.floor(Math.random() * demoTranscriptions.length)
//           ];

//           handleSendMessage(`[Demo Voice] ${randomTranscription}`);
//         }, 1500);
//         return;
//       }

//       // Real Groq Whisper API integration
//       const formData = new FormData();
//       formData.append('file', {
//         uri,
//         name: 'audio.wav',
//         type: 'audio/wav',
//       } as any);

//       formData.append('model', WHISPER_MODEL);
//       formData.append('language', 'en'); // Optional: specify language for better accuracy
//       formData.append('response_format', 'json'); // Get structured response

//       const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
//         method: 'POST',
//         headers: {
//           'Authorization': `Bearer ${GROQ_API_KEY}`,
//         },
//         body: formData,
//       });

//       if (!response.ok) {
//         throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
//       }

//       const data = await response.json();
//       if (data.text) {
//         handleSendMessage(data.text);
//       } else {
//         throw new Error('No transcription received from Groq');
//       }

//     } catch (error) {
//       console.log("Groq transcription failed:", error);
//       Alert.alert("Error", "Failed to transcribe audio with Groq. Please check your API key and try again.");

//       // Fallback to demo on error
//       setTimeout(() => {
//         handleSendMessage("[Error - Demo] Could not transcribe audio");
//       }, 500);
//     }
//   };

//   const handleVoicePress = () => {
//     if (isListening) {
//       if (Platform.OS === "web" && recognitionRef.current) {
//         recognitionRef.current.stop();
//       } else if (Platform.OS !== "web" && isRecording) {
//         stopRecording();
//       }
//     } else {
//       if (Platform.OS === "web") {
//         startWebSpeechRecognition();
//       } else {
//         startRecording();
//       }
//     }
//   };

//   const handleSubmit = () => {
//     handleSendMessage(inputText);
//   };

//   return (
//     <KeyboardAvoidingView
//       style={styles.container}
//       behavior={Platform.OS === "ios" ? "padding" : "height"}
//     >

//     <View style={styles.avatarContainer}>
//   <Avatar state={isSpeaking ? "speaking" : "idle"} />
// </View>

//       {/* Messages Area */}
//       <ScrollView
//         ref={scrollViewRef}
//         style={styles.messagesContainer}
//         showsVerticalScrollIndicator={false}
//       >
//         {messages.map((message) => (
//           <View
//             key={message.id}
//             style={[
//               styles.messageContainer,
//               message.isUser ? styles.userMessage : styles.aiMessage,
//             ]}
//           >
//             <Text
//               style={[
//                 styles.messageText,
//                 message.isUser ? styles.userMessageText : styles.aiMessageText,
//               ]}
//             >
//               {message.text}
//             </Text>
//             <Text
//               style={[
//                 styles.timestamp,
//                 message.isUser ? styles.userTimestamp : styles.aiTimestamp,
//               ]}
//             >
//               {message.timestamp.toLocaleTimeString([], {
//                 hour: "2-digit",
//                 minute: "2-digit",
//               })}
//             </Text>
//           </View>
//         ))}
//       </ScrollView>

//       {/* Input Area */}
//       <View style={styles.inputContainer}>
//         <TextInput
//           style={styles.textInput}
//           value={inputText}
//           onChangeText={setInputText}
//           placeholder="Type your message..."
//           multiline
//           maxLength={500}
//           onSubmitEditing={handleSubmit}
//           returnKeyType="send"
//         />

//         <View style={styles.buttonContainer}>
//           {/* Voice Button */}
//           <TouchableOpacity
//             style={[
//               styles.voiceButton,
//               isListening && styles.listeningButton,
//             ]}
//             onPress={handleVoicePress}
//           >
//             <Text style={styles.buttonText}>
//               {isListening ? (isRecording ? "⏹️" : "🔴") : "🎤"}
//             </Text>
//           </TouchableOpacity>

//           {/* Send Button */}
//           <TouchableOpacity
//             style={[
//               styles.sendButton,
//               !inputText.trim() && styles.disabledButton,
//             ]}
//             onPress={handleSubmit}
//             disabled={!inputText.trim()}
//           >
//             <Text style={styles.buttonText}>📤</Text>
//           </TouchableOpacity>

//           {/* Stop Speaking Button */}
//           {isSpeaking && (
//             <TouchableOpacity style={styles.stopButton} onPress={stopSpeaking}>
//               <Text style={styles.buttonText}>🔇</Text>
//             </TouchableOpacity>
//           )}
//         </View>
//       </View>

//       {/* Status Indicator */}
//       {(isListening || isSpeaking) && (
//         <View style={styles.statusContainer}>
//           <Text style={styles.statusText}>
//             {isListening
//               ? Platform.OS === "web"
//                 ? "🎤 Listening..."
//                 : "🎤 Recording..."
//               : "🔊 Speaking..."}
//           </Text>
//         </View>
//       )}
//     </KeyboardAvoidingView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: "#f5f5f5",
//   },
//   messagesContainer: {
//     flex: 1,
//     padding: 16,
//   },
//   messageContainer: {
//     marginVertical: 4,
//     maxWidth: "80%",
//     padding: 12,
//     borderRadius: 16,
//   },
//   userMessage: {
//     alignSelf: "flex-end",
//     backgroundColor: "#007AFF",
//   },
//   aiMessage: {
//     alignSelf: "flex-start",
//     backgroundColor: "#FFFFFF",
//     borderWidth: 1,
//     borderColor: "#E1E1E1",
//   },
//   messageText: {
//     fontSize: 16,
//     lineHeight: 20,
//   },
//   userMessageText: {
//     color: "#FFFFFF",
//   },
//   aiMessageText: {
//     color: "#000000",
//   },
//   timestamp: {
//     fontSize: 12,
//     marginTop: 4,
//   },
//   userTimestamp: {
//     color: "#FFFFFF",
//     opacity: 0.8,
//   },
//   aiTimestamp: {
//     color: "#666666",
//   },
//   inputContainer: {
//     flexDirection: "row",
//     padding: 16,
//     backgroundColor: "#FFFFFF",
//     alignItems: "flex-end",
//     borderTopWidth: 1,
//     borderTopColor: "#E1E1E1",
//   },
//   textInput: {
//     flex: 1,
//     borderWidth: 1,
//     borderColor: "#E1E1E1",
//     borderRadius: 20,
//     paddingHorizontal: 16,
//     paddingVertical: 12,
//     fontSize: 16,
//     maxHeight: 100,
//     marginRight: 8,
//   },
//   buttonContainer: {
//     flexDirection: "row",
//     alignItems: "flex-end",
//   },
//   voiceButton: {
//     backgroundColor: "#34C759",
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     justifyContent: "center",
//     alignItems: "center",
//     marginHorizontal: 4,
//   },
//   listeningButton: {
//     backgroundColor: "#FF3B30",
//   },
//   sendButton: {
//     backgroundColor: "#007AFF",
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     justifyContent: "center",
//     alignItems: "center",
//     marginHorizontal: 4,
//   },
//   stopButton: {
//     backgroundColor: "#FF9500",
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     justifyContent: "center",
//     alignItems: "center",
//     marginHorizontal: 4,
//   },
//   disabledButton: {
//     backgroundColor: "#C7C7CC",
//   },
//   buttonText: {
//     fontSize: 18,
//   },
//   statusContainer: {
//     position: "absolute",
//     top: 50,
//     left: 16,
//     right: 16,
//     backgroundColor: "#000000",
//     opacity: 0.8,
//     paddingVertical: 8,
//     paddingHorizontal: 16,
//     borderRadius: 20,
//     alignItems: "center",
//   },
//   avatarContainer: {
//   position: "absolute",
//   top: 50,
//   left: 16,
//   zIndex: 10,
// },

//   statusText: {
//     color: "#FFFFFF",
//     fontSize: 14,
//     fontWeight: "600",
//   },
// });

// export default ChatScreen;

// app/(tabs)/chat.tsx
import { useNavigation } from "@react-navigation/native";
import { Audio } from "expo-av";
import * as Speech from "expo-speech";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
    Alert,
    KeyboardAvoidingView,
    NativeScrollEvent,
    NativeSyntheticEvent,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import Avatar from "../../components/Avatar";
import { api } from "../../lib/api"; // Ensure you have this file set up

interface Message {
    id: string;
    text: string;
    isUser: boolean;
    timestamp: Date;
}

// NOTE: This base URL is from the old code. Ensure it points to your running backend.
const API_BASE_URL = "https://6800877239eb.ngrok-free.app";

function ChatScreen() {
    const navigation = useNavigation<any>();
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const recognitionRef = useRef<any>(null);
    const scrollViewRef = useRef<ScrollView>(null);

    // Pagination state variables from the new code
    const [page, setPage] = useState(1);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [hasMore, setHasMore] = useState(true);

    // Initial welcome message & fetch first page of messages
    useEffect(() => {
        const welcomeMessage: Message = {
            id: "welcome",
            text: "Hello! I'm your Health coach. How can I help you? You can type or use voice to chat with me!",
            isUser: false,
            timestamp: new Date()
        };
        setMessages([welcomeMessage]);
        loadMessages(1, true);
    }, []);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        setTimeout(() => {
            scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
    }, [messages]);

    // ----------------------------
    // Fetch older messages (from new code)
    // ----------------------------
    const loadMessages = async (pageNumber: number, appendToEnd = false) => {
        if (loadingOlder || !hasMore) return;
        setLoadingOlder(true);

        try {
            const data = await api.get(`/chat?page=${pageNumber}&limit=20`);

            const newMessages: Message[] = data.data.flatMap((msg: any) => {
                const msgs: Message[] = [];
                if (msg.userMessage) {
                    msgs.push({
                        id: msg._id + "_user",
                        text: msg.userMessage,
                        isUser: true,
                        // timestamp: new Date(),
                        timestamp: new Date(msg.createdAt)
                    });
                }
                if (msg.aiMessage) {
                    msgs.push({
                        id: msg._id + "_ai",
                        text: msg.aiMessage,
                        isUser: false,
                        // timestamp: new Date(),
                        timestamp: new Date(msg.createdAt)
                    });
                }
                return msgs;
            });

            if (newMessages.length < 20) setHasMore(false);

            setMessages((prev) => (appendToEnd ? [...prev, ...newMessages] : [...newMessages, ...prev]));
            setPage(pageNumber);
        } catch (error) {
            console.log("Failed to fetch messages:", error);
        } finally {
            setLoadingOlder(false);
        }
    };

    // ----------------------------
    // Scroll handler (from new code)
    // ----------------------------
    const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (event.nativeEvent.contentOffset.y <= 20 && hasMore && !loadingOlder) {
            loadMessages(page + 1);
        }
    };

    // ----------------------------
    // Smart Text-to-Speech cleaner (from old code)
    // ----------------------------
    const cleanTextForTTS = (text: string): string => {
        let cleanedText = text;
        cleanedText = cleanedText.replace(
            /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F900}-\u{1F9FF}]|[\u{1F018}-\u{1F270}]/gu,
            ""
        );
        cleanedText = cleanedText.replace(/^\s*\|[\s\-:=\|]*\|[\s\-:=\|]*$/gm, "");
        cleanedText = cleanedText.replace(/^\s*\|.*\|$/gm, "");
        cleanedText = cleanedText.replace(/\|[^|\n]*\|[^|\n]*\|/g, " ");
        cleanedText = cleanedText.replace(/\*\*(.*?)\*\*/g, "$1");
        cleanedText = cleanedText.replace(/\*(.*?)\*/g, "$1");
        cleanedText = cleanedText.replace(/__(.*?)__/g, "$1");
        cleanedText = cleanedText.replace(/`([^`]*)`/g, "$1");
        cleanedText = cleanedText.replace(/^[\s\-=_*|+#]{3,}$/gm, "");
        cleanedText = cleanedText.replace(/^\s*[-*+•]\s+/gm, "");
        cleanedText = cleanedText.replace(/^\s*\d+\.\s+/gm, "");
        const lines = cleanedText
            .split("\n")
            .map((line) => line.trim())
            .filter((line) => line.length > 0);
        const meaningfulLines = lines.filter((line) => {
            if (line.length < 10 || line.match(/^[\s\-=_*|+#:;.,()[\]{}]+$/) || (line === line.toUpperCase() && line.length < 50)) return false;
            const wordCount = line.split(/\s+/).length;
            const numberCount = (line.match(/\b\d+/g) || []).length;
            const symbolCount = (line.match(/[|$%#@^&*()[\]{}]/g) || []).length;
            if ((numberCount + symbolCount) / wordCount > 0.5) return false;
            const hasVerb = line.match(/\b(is|are|was|were|have|has|had|can|could|will|would|do|does|did|get|got|make|made|know|known)\b/i);
            const hasArticle = line.match(/\b(the|a|an|this|that|these|those)\b/i);
            return hasVerb || hasArticle || wordCount > 5;
        });
        if (meaningfulLines.length > 0) {
            cleanedText = meaningfulLines.join(". ");
        } else {
            const sentences = cleanedText.match(/[^.!?]*[.!?]/g) || [];
            const goodSentences = sentences.filter((sentence) => {
                const words = sentence.trim().split(/\s+/).length;
                return words >= 4 && words <= 30 && !sentence.match(/^\s*[|*-]/);
            });
            if (goodSentences.length > 0) {
                cleanedText = goodSentences.slice(0, 3).join(" ");
            } else {
                return "I've provided some information for you.";
            }
        }
        cleanedText = cleanedText.replace(/[|#@$%^&*()_+=\[\]{}\\;:"<>?/~`]/g, " ");
        cleanedText = cleanedText.replace(/\s+/g, " ");
        cleanedText = cleanedText.replace(/\.\s*\./g, ".");
        cleanedText = cleanedText.trim();
        cleanedText = cleanedText.replace(/^\.+|\.+$/g, "");
        if (cleanedText && !cleanedText.match(/[.!?]$/)) {
            cleanedText += ".";
        }
        if (cleanedText.length < 5) {
            return "Response received.";
        }
        if (cleanedText.length > 400) {
            cleanedText = cleanedText.substring(0, 400);
            const lastSentenceEnd = Math.max(cleanedText.lastIndexOf("."), cleanedText.lastIndexOf("!"), cleanedText.lastIndexOf("?"));
            if (lastSentenceEnd > 200) {
                cleanedText = cleanedText.substring(0, lastSentenceEnd + 1);
            } else {
                cleanedText = cleanedText.trim() + ".";
            }
        }
        return cleanedText;
    };

    // ----------------------------
    // Text-to-Speech (from old code)
    // ----------------------------
    const speakText = (text: string) => {
        if (isSpeaking) {
            Speech.stop();
        }
        setIsSpeaking(true);
        const speechOptions = {
            language: "en-US",
            pitch: 0.95,
            rate: 0.75,
            quality: "enhanced" as const,
            voice: Platform.OS === "ios" ? "com.apple.ttsbundle.Samantha-compact" : undefined,
            onStart: () => setIsSpeaking(true),
            onDone: () => setIsSpeaking(false),
            onStopped: () => setIsSpeaking(false),
            onError: () => setIsSpeaking(false)
        };
        Speech.speak(text, speechOptions);
    };

    const stopSpeaking = () => {
        Speech.stop();
        setIsSpeaking(false);
    };

    // ----------------------------
    // Intent detection (from new code)
    // ----------------------------
    const detectIntentWithAI = async (text: string) => {
        try {
            const response = await fetch(`${API_BASE_URL}/intent`, {
                // create a new backend endpoint for intent
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text })
            });

            if (!response.ok) throw new Error("Intent API failed");

            const data = await response.json();
            // Example return: { intent: "Navigate", screen: "Dashboard" } or { intent: "Chat" }
            return data;
        } catch (error) {
            console.log("AI intent detection error:", error);
            return { intent: "Chat" };
        }
    };

    // ----------------------------
    // Send message with new payload (merged logic)
    // ----------------------------
    const handleSendMessage = useCallback(async (text: string) => {
        if (!text.trim()) return;

        const intentResult = await detectIntentWithAI(text.trim());
        if (intentResult.intent === "Navigate" && intentResult.screen) {
            navigation.navigate(intentResult.screen);
            return;
        }

        const userMessage: Message = {
            id: Date.now().toString(),
            text: text.trim(),
            isUser: true,
            timestamp: new Date()
        };
        setMessages((prev) => [...prev, userMessage]);
        setInputText("");

        try {
            const data = await api.post("/chat", {
                userMessage: text.trim()
            });

            const aiText = data.aiMessage || "Sorry, I didn't understand that.";
            const aiMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: aiText,
                isUser: false,
                timestamp: new Date()
            };
            setMessages((prev) => [...prev, aiMessage]);
            const cleanedText = cleanTextForTTS(aiText);
            if (cleanedText.length > 0) {
                speakText(cleanedText);
            }
        } catch (error) {
            console.log("Chat API error:", error);
            const errorMessage: Message = {
                id: (Date.now() + 2).toString(),
                text: "⚠️ Failed to reach AI service. Please try again.",
                isUser: false,
                timestamp: new Date()
            };
            setMessages((prev) => [...prev, errorMessage]);
            speakText("Failed to reach AI service. Please try again.");
        }
    }, []);

    const handleSubmit = () => handleSendMessage(inputText);

    // ----------------------------
    // Web Speech Recognition (from old code)
    // ----------------------------
    const startWebSpeechRecognition = () => {
        if (Platform.OS !== "web") return;
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
            Alert.alert("Not Supported", "Speech recognition is not supported in this browser");
            return;
        }
        const recognition = new SpeechRecognition();
        recognitionRef.current = recognition;
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = "en-US";
        recognition.onstart = () => {
            setIsListening(true);
        };
        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            handleSendMessage(transcript);
            setIsListening(false);
        };
        recognition.onerror = (event: any) => {
            console.log("Speech recognition error:", event.error);
            setIsListening(false);
            Alert.alert("Error", "Speech recognition failed. Please try again.");
        };
        recognition.onend = () => {
            setIsListening(false);
        };
        recognition.start();
    };

    // ----------------------------
    // Mobile Audio Recording (from old code)
    // ----------------------------
    const startRecording = async () => {
        try {
            const { status } = await Audio.requestPermissionsAsync();
            if (status !== "granted") {
                Alert.alert("Permission Required", "Microphone permission is needed for voice input");
                return;
            }
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
                shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false
            });
            const recordingInstance = new Audio.Recording();
            await recordingInstance.prepareToRecordAsync({
                android: {
                    extension: ".wav",
                    outputFormat: Audio.AndroidOutputFormat.DEFAULT,
                    audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
                    sampleRate: 16000,
                    numberOfChannels: 1,
                    bitRate: 128000
                },
                ios: {
                    extension: ".wav",
                    audioQuality: Audio.IOSAudioQuality.HIGH,
                    sampleRate: 16000,
                    numberOfChannels: 1,
                    bitRate: 128000,
                    linearPCMBitDepth: 16,
                    linearPCMIsBigEndian: false,
                    linearPCMIsFloat: false
                },
                web: { mimeType: "audio/webm", bitsPerSecond: 128000 }
            });
            await recordingInstance.startAsync();
            setRecording(recordingInstance);
            setIsRecording(true);
            setIsListening(true);
        } catch (error) {
            console.log("Failed to start recording:", error);
            Alert.alert("Error", "Failed to start recording. Please try again.");
        }
    };

    const stopRecording = async () => {
        if (!recording) return;
        try {
            setIsListening(false);
            setIsRecording(false);
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            setRecording(null);
            if (uri) {
                await processAudioFile(uri);
            }
        } catch (error) {
            console.log("Failed to stop recording:", error);
        }
    };

    // ----------------------------
    // Process audio file with Groq Whisper (from old code)
    // ----------------------------
    const processAudioFile = async (uri: string) => {
        try {
            const GROQ_API_KEY = "test";
            const WHISPER_MODEL = "whisper-large-v3-turbo";
            if (!GROQ_API_KEY || GROQ_API_KEY === "YOUR_GROQ_API_KEY_HERE") {
                setTimeout(() => {
                    const demoTranscriptions = ["Hello, how are you today?", "What's the weather like?", "Can you help me with something?"];
                    const randomTranscription = demoTranscriptions[Math.floor(Math.random() * demoTranscriptions.length)];
                    handleSendMessage(`[Demo Voice] ${randomTranscription}`);
                }, 1500);
                return;
            }
            const formData = new FormData();
            formData.append("file", { uri, name: "audio.wav", type: "audio/wav" } as any);
            formData.append("model", WHISPER_MODEL);
            formData.append("language", "en");
            formData.append("response_format", "json");
            const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
                method: "POST",
                headers: { Authorization: `Bearer ${GROQ_API_KEY}` },
                body: formData
            });
            if (!response.ok) {
                throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
            }
            const data = await response.json();
            if (data.text) {
                handleSendMessage(data.text);
            } else {
                throw new Error("No transcription received from Groq");
            }
        } catch (error) {
            console.log("Groq transcription failed:", error);
            Alert.alert("Error", "Failed to transcribe audio with Groq. Please check your API key and try again.");
            setTimeout(() => {
                handleSendMessage("[Error - Demo] Could not transcribe audio");
            }, 500);
        }
    };

    const handleVoicePress = () => {
        if (isListening) {
            if (Platform.OS === "web" && recognitionRef.current) {
                recognitionRef.current.stop();
            } else if (Platform.OS !== "web" && isRecording) {
                stopRecording();
            }
        } else {
            if (Platform.OS === "web") {
                startWebSpeechRecognition();
            } else {
                startRecording();
            }
        }
    };

    return (
        <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
            <View style={styles.avatarContainer}>
                <Avatar state={isSpeaking ? "speaking" : "idle"} />
            </View>

            {/* Messages Area with Pagination Scroll Handler */}
            <ScrollView
                ref={scrollViewRef}
                style={styles.messagesContainer}
                showsVerticalScrollIndicator={false}
                onScroll={handleScroll}
                scrollEventThrottle={200}
            >
                {messages.map((message) => {
                    const messageDate = message.timestamp;
                    const today = new Date();

                    // Check if the message is from a different day
                    const isDifferentDay =
                        messageDate.getDate() !== today.getDate() ||
                        messageDate.getMonth() !== today.getMonth() ||
                        messageDate.getFullYear() !== today.getFullYear();

                    const formattedTime = messageDate.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit"
                    });

                    const formattedDate = messageDate.toLocaleDateString([], {
                        month: "short",
                        day: "numeric"
                    });

                    return (
                        <View key={message.id} style={[styles.messageContainer, message.isUser ? styles.userMessage : styles.aiMessage]}>
                            <Text style={[styles.messageText, message.isUser ? styles.userMessageText : styles.aiMessageText]}>{message.text}</Text>
                            <Text style={[styles.timestamp, message.isUser ? styles.userTimestamp : styles.aiTimestamp]}>
                                {/* {message.timestamp.toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit"
                            })} */}
                                {isDifferentDay ? `${formattedDate}, ${formattedTime}` : formattedTime}
                            </Text>
                        </View>
                    );
                })}
            </ScrollView>

            {/* Input Area */}
            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.textInput}
                    value={inputText}
                    onChangeText={setInputText}
                    placeholder="Type your message..."
                    multiline
                    maxLength={500}
                    onSubmitEditing={handleSubmit}
                    returnKeyType="send"
                />

                <View style={styles.buttonContainer}>
                    {/* Voice Button */}
                    <TouchableOpacity style={[styles.voiceButton, isListening && styles.listeningButton]} onPress={handleVoicePress}>
                        {isListening ? (
                            <MaterialIcons name={isRecording ? "stop" : "mic"} size={24} color="#FFFFFF" />
                        ) : (
                            <MaterialIcons name="mic" size={24} color="#FFFFFF" />
                        )}
                    </TouchableOpacity>

                    {/* Send Button */}
                    <TouchableOpacity
                        style={[styles.sendButton, !inputText.trim() && styles.disabledButton]}
                        onPress={handleSubmit}
                        disabled={!inputText.trim()}
                    >
                        <Ionicons name="send" size={20} color="#FFFFFF" />
                    </TouchableOpacity>

                    {/* Stop Speaking Button */}
                    {isSpeaking && (
                        <TouchableOpacity style={styles.stopButton} onPress={stopSpeaking}>
                            <MaterialIcons name="volume-off" size={24} color="#FFFFFF" />
                        </TouchableOpacity>
                    )}
                </View>
            </View>

            {/* Status Indicator */}
            {(isListening || isSpeaking) && (
                <View style={styles.statusContainer}>
                    <Text style={styles.statusText}>
                        {isListening ? (Platform.OS === "web" ? "🎤 Listening..." : "🎤 Recording...") : "🔊 Speaking..."}
                    </Text>
                </View>
            )}
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#f5f5f5"
    },
    messagesContainer: {
        flex: 1,
        padding: 16
    },
    messageContainer: {
        marginVertical: 4,
        maxWidth: "80%",
        padding: 12,
        borderRadius: 16
    },
    userMessage: {
        alignSelf: "flex-end",
        backgroundColor: "#007AFF"
    },
    aiMessage: {
        alignSelf: "flex-start",
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#E1E1E1"
    },
    messageText: {
        fontSize: 16,
        lineHeight: 20
    },
    userMessageText: {
        color: "#FFFFFF"
    },
    aiMessageText: {
        color: "#000000"
    },
    timestamp: {
        fontSize: 12,
        marginTop: 4
    },
    userTimestamp: {
        color: "#FFFFFF",
        opacity: 0.8
    },
    aiTimestamp: {
        color: "#666666"
    },
    inputContainer: {
        flexDirection: "row",
        padding: 16,
        backgroundColor: "#FFFFFF",
        alignItems: "flex-end",
        borderTopWidth: 1,
        borderTopColor: "#E1E1E1"
    },
    textInput: {
        flex: 1,
        borderWidth: 1,
        borderColor: "#E1E1E1",
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        maxHeight: 100,
        marginRight: 8
    },
    buttonContainer: {
        flexDirection: "row",
        alignItems: "flex-end"
    },
    voiceButton: {
        backgroundColor: "#34C759",
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: "center",
        alignItems: "center",
        marginHorizontal: 4
    },
    listeningButton: {
        backgroundColor: "#FF3B30"
    },
    sendButton: {
        backgroundColor: "#007AFF",
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: "center",
        alignItems: "center",
        marginHorizontal: 4
    },
    stopButton: {
        backgroundColor: "#FF9500",
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: "center",
        alignItems: "center",
        marginHorizontal: 4
    },
    disabledButton: {
        backgroundColor: "#C7C7CC"
    },
    buttonText: {
        fontSize: 18
    },
    statusContainer: {
        position: "absolute",
        top: 50,
        left: 16,
        right: 16,
        backgroundColor: "#000000",
        opacity: 0.8,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
        alignItems: "center"
    },
    avatarContainer: {
        position: "absolute",
        top: 50,
        left: 16,
        zIndex: 10
    },
    statusText: {
        color: "#FFFFFF",
        fontSize: 14,
        fontWeight: "600"
    }
});

export default ChatScreen;
