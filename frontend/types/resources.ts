export type ResourceType = "EXTERNAL" | "INTERNAL" | "CURATED";

export interface Resource {
  _id: string;
  resourceType: ResourceType;       // "EXTERNAL"
  category: string;                 // e.g. "Unknown" (can change later)
  title: string;
  summary: string;
  content: string | null;           // null for external summaries
  imageUrl?: string | null;
  url?: string | null;              // external link
  source?: string | null;           // e.g. "Healthdirect Australia"
  createdAt: string;                // ISO
  updatedAt: string;                // ISO
  __v?: number;
}
