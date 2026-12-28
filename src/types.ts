import { type StoredVisit } from "./visits";

export type Kind = "activity" | "food";
export type ActivityAddMode = "guided" | "steps";
export type Tab = Kind | "home" | "saved" | "map" | "settings";
export type LoggedView = "list" | "feed" | "timeline" | "scrapbook" | "chapters" | "deck";
export type ListTab = "all" | "favourites" | "done" | "priority";
export type SortMode = "recommended" | "az" | "za";
export type WeatherInfo = { label: string; temperature: number; icon: "sun" | "cloud" | "rain"; snow?: boolean };
export type ItemLocation = {
  label: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  kind: "exact" | "city";
};
export type Item = {
  id: string;
  kind: Kind;
  name: string;
  category: string;
  area: string;
  note: string;
  icon: string;
  recommended?: boolean;
  website?: string;
  price?: string;
  // How long it takes, as typed: "1-2 uur", "Dag".
  duration?: string;
  photo?: string;
  address?: string;
  tags?: string;
  latitude?: number;
  longitude?: number;
  locationAccuracy?: "verified" | "approximate";
  locations?: ItemLocation[];
  draft?: boolean;
  uploadAnyway?: boolean;
  // Every location line as typed, and what is sent for each: a match or the text.
  locationLines?: string[];
  locationEntries?: string[];
  syncPending?: boolean;
  // Just imported: not sent before this time, so Undo never has to reach the server.
  holdUntil?: number;
};
export type Visit = StoredVisit;
export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
export type IconName = "food" | "explore" | "relax" | "surprise" | "saved" | "home" | "outdoors" | "social" | "cosy" | "map" | "sun" | "cloud" | "rain" | "settings" | "plus" | "close" | "search" | "chevron-down" | "compass" | "sliders" | "check" | "pin" | "star" | "flag" | "trash" | "share" | "more" | "image" | "globe";
