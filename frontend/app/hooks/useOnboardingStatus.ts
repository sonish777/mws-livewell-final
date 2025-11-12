import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { authReady } from "../../lib/authReady";
import { useAuth } from "../../providers/AuthProvider";

export type OnboardingState = "loading" | "needsProfile" | "needsFrailty" | "ready" | "completed";

type OnboardingStatusAPI = {
  current_stage:
  | "signup"
  | "profile_update"
  | "frailty_assessment"
  | "goal_selection"
  | "completed";
  completed: boolean;
  completed_at?: string | null;
};

function mapApiToState(status: OnboardingStatusAPI): OnboardingState {
  console.log("🚀 ~ mapApiToState ~ status:", status)
  if (status.completed || status.current_stage === "completed") return "ready";
  switch (status.current_stage) {
    case "signup":
    case "profile_update":
      return "needsProfile";
    case "frailty_assessment":
      return "needsFrailty";
    case "goal_selection":
      return "ready";
    default:
      return "needsProfile";
  }
}

export function useOnboardingStatus() {
  const [state, setState] = useState<OnboardingState>("loading");
  const [status, setStatus] = useState<OnboardingStatusAPI | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    // Don't fetch if no user
    if (!user) {
      setState("loading");
      setStatus(null);
      return;
    }

    let mounted = true;
    const ac = new AbortController();

    (async () => {
      try {
        await authReady();
        const res = await api.get<OnboardingStatusAPI>("/onboarding/status");

        if (!mounted) return;
        setStatus(res);
        const mappedState = mapApiToState(res);
        console.log("🚀 ~ useOnboardingStatus ~ mappedState:", mappedState);
        setState(mappedState);
      } catch (e: any) {
        if (!mounted) return;
        if (e?.name === "AbortError") return;
        
        // ✅ FIX: Only set to needsProfile if we get a 401/403 (unauthenticated)
        // Otherwise, stay in loading state to avoid premature redirects
        console.log("Failed to fetch onboarding status:", e);
        
        if (e?.status === 401 || e?.status === 403) {
          setState("needsProfile");
        } else {
          // Keep loading state for other errors to avoid bad redirects
          // The user will see a loading spinner until the request succeeds
          setState("loading");
        }
      }
    })();

    return () => {
      mounted = false;
      try { ac.abort(); } catch { }
    };
  }, [user?.uid]);

  return { state, status };
}