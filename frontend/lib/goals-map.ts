// lib/goals-map.ts
import type { Suggestion } from "./goals";

export type ChecklistItem = { id: string; label: string; done: boolean };

// Very simple mapping. Adjust labels for your UX.
export function suggestionsToChecklist(sugs: Suggestion[]): ChecklistItem[] {
  return sugs.map(s => ({
    id: s._id,
    label: buildLabel(s),
    done: false,
  }));
}

function buildLabel(s: Suggestion) {
  const bits: string[] = [s.title];
  if (s.target_value && s.target_unit) bits.push(`${s.target_value} ${s.target_unit}`);
  if (s.frequency) bits.push(`(${s.frequency})`);
  return bits.join(" ");
}
