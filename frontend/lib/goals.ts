// // lib/goals.ts
// import { api } from "./api";

// export type Suggestion = {
//   _id: string;
//   title: string;
//   description: string;
//   category: string;
//   target_value?: string;
//   target_unit?: string;
//   frequency?: string;
//   difficulty_level?: string;
//   selected?: boolean;
//   createdAt?: string;
//   updatedAt?: string;
// };

// // GET /actions/suggestions
// export async function fetchSuggestions(p0: { responseId: string | undefined; category: string | undefined; }): Promise<Suggestion[]> {
//   return api.get<Suggestion[]>("/actions/suggestions");
// }

// /**
//  * Best-guess update call. If your API uses a different route/body,
//  * tweak here (e.g., PUT instead of PATCH, or a bulk endpoint).
//  */
// // PATCH /actions/suggestions/:id  { selected: boolean }
// // 
// export async function selectSuggestions(ids: string[]): Promise<Suggestion[]> {
//   return api.post<Suggestion[]>("/actions/suggestions/select", { suggestedActionIds: ids });
// }
// lib/goals.ts
import { api } from "./api";

export type Suggestion = {
  _id: string;
  title: string;
  description: string;
  category: string;
  target_value?: string;
  target_unit?: string;
  frequency?: string;
  difficulty_level?: string;
  selected?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type SuggestionsResponse = {
  suggestions: Suggestion[];
  minimum_required?: number;
  message?: string;
};

/** Build a query string safely */
function qs(params?: Record<string, string | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([k, v]) => {
    if (typeof v === "string" && v.trim()) sp.set(k, v);
  });
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/**
 * GET /onboarding/goals/suggestions
 * Accepts optional query params (responseId, category)
 * Normalizes both the wrapped and bare-array API shapes.
 */
export async function fetchSuggestions(params?: {
  responseId?: string;
  category?: string;
}): Promise<Suggestion[]> {
  const resp = await api.get<any>(
    `/onboarding/goals/suggestions${qs({
      responseId: params?.responseId,
      category: params?.category,
    })}`
  );

  // API returns { suggestions: [...] } — but be resilient to a bare array.
  if (Array.isArray(resp)) return resp as Suggestion[];
  return (resp?.suggestions ?? []) as Suggestion[];
}

/**
 * Same as fetchSuggestions but exposes minimum_required/message too.
 */
export async function fetchSuggestionsFull(params?: {
  responseId?: string;
  category?: string;
}): Promise<SuggestionsResponse> {
  const resp = await api.get<any>(
    `/onboarding/goals/suggestions${qs({
      responseId: params?.responseId,
      category: params?.category,
    })}`
  );

  if (Array.isArray(resp)) {
    return { suggestions: resp as Suggestion[] };
  }
  return {
    suggestions: (resp?.suggestions ?? []) as Suggestion[],
    minimum_required: resp?.minimum_required,
    message: resp?.message,
  };
}

/**
 * POST /onboarding/goals/select
 * Body: { suggestedActionIds: string[] }
 * Returns updated suggestions (selected flags) or a bare array.
 * Includes a fallback to the old route if your backend still uses it.
 */
export async function selectSuggestions(ids: string[]): Promise<Suggestion[]> {
  try {
    const resp = await api.post<any>("/onboarding/goals/select", {
      suggestedActionIds: ids,
    });
    return Array.isArray(resp) ? (resp as Suggestion[]) : (resp?.suggestions ?? []);
  } catch (e) {
    // Fallback for older path
    const resp2 = await api.post<any>("/actions/suggestions/select", {
      suggestedActionIds: ids,
    });
    return Array.isArray(resp2) ? (resp2 as Suggestion[]) : (resp2?.suggestions ?? []);
  }
}
