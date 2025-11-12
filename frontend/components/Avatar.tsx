import React, { useRef, useEffect } from "react";
import { Platform } from "react-native";

let Lottie: any;
// if (Platform.OS === "web") {
//   Lottie = require("lottie-react").default;
// } else {
//   Lottie = require("lottie-react-native").default;
// }

type AvatarProps = {
    state: "idle" | "speaking";
};

export default function Avatar({ state }: AvatarProps) {
    const animationRef = useRef<any>(null);

    useEffect(() => {
        animationRef.current?.play?.();
    }, [state]);

    return <></>;
}
