import { type Item, type ItemLocation } from "../types";
import { builtInIds } from "./demo";
import { centralStations } from "./stations";
import { webPhotos } from "../photoLink";
import { cleanImportedNote } from "../visits";
import { placeEnrichment } from "../place-enrichment";

export { centralStations };
const cityKey = (value: string) => value.toLowerCase().replace(/[^a-z]/g, "");
const cityFromText = (value: string) => ["Alphen aan den Rijn", "Anna Paulowna", "Amstelveen", "Amsterdam", "Antwerpen", "Den Haag", "Den Bosch", "Geldermalsen", "Nieuwegein", "Kaatsheuvel", "Biddinghuizen", "Diemen", "Eindhoven", "Groningen", "Hoogeveen", "Zoetermeer", "Oisterwijk", "Rotterdam", "Utrecht", "Haarlem", "Alkmaar", "Breda", "Gouda", "Leiden", "Lelystad", "Tilburg", "Woerden"].find((city) => value.toLowerCase().includes(city.toLowerCase())) || "Other";
export const itemLocations = (item: Item): ItemLocation[] => {
  if (item.locations?.length) return item.locations.map((location) => ({ ...location, city: location.city || cityFromText(`${location.address} ${item.area}`) }));
  if (typeof item.latitude === "number" && typeof item.longitude === "number") {
    return [{ label: item.address || item.name, address: item.address || item.name, city: cityFromText(`${item.address} ${item.area}`), latitude: item.latitude, longitude: item.longitude, kind: "exact" }];
  }
  if (!item.address) {
    const station = centralStations[cityKey(item.area)];
    if (station) return [station];
  }
  return [];
};
// What a typed address or city can be, best match first. OpenStreetMap does not correct typos.
export async function findAddresses(value: string, limit: number): Promise<ItemLocation[]> {
  const station = centralStations[cityKey(value)];
  if (station) return [station];
  const query = new URLSearchParams({ q: value, format: "jsonv2", limit: String(limit), addressdetails: "1" });
  const response = await fetch(`https://nominatim.openstreetmap.org/search?${query}`);
  if (!response.ok) return [];
  const matches = await response.json() as Array<{ display_name: string; lat: string; lon: string; address?: { city?: string; town?: string; village?: string; municipality?: string } }>;
  const places = matches.map((match): ItemLocation => ({ label: value, address: match.display_name, city: match.address?.city || match.address?.town || match.address?.village || match.address?.municipality || cityFromText(match.display_name), latitude: Number(match.lat), longitude: Number(match.lon), kind: "exact" }));
  // One street can come back in several pieces.
  return places.filter((place, index) => places.findIndex((other) => other.address === place.address) === index);
}
export const locateAddress = async (value: string): Promise<ItemLocation | null> => (await findAddresses(value, 1))[0] || null;
export function rowToItem(r: any): Item {
  const cats: string[] = r.categories || [],
    activityText = `${r.name || ""} ${cats.join(" ")}`,
    activityMainCategories = new Set(["Workshops & tastings", "Active & adventure", "Culture & museums", "Games & challenges", "Shows & nights out", "Food & drink experiences", "At home", "Attractions & day trips"]),
    isExperience = activityMainCategories.has(cats[0]) || /festival|workshop|class|cursus|proeverij|tasting|tour|trip|escape|museum|karaoke|bowling|spel|game|activiteit|cooking|koken/i.test(activityText),
    isFood = !isExperience && cats.some((c: string) => /eten|drinken|restaurant|bar|food/i.test(c)),
    rawLocations: unknown[] = Array.isArray(r.locations) ? r.locations : [],
    locationNames = rawLocations.map((location) => {
      // Locations added in the app are stored as JSON text.
      let value: any = location;
      if (typeof value === "string" && value.startsWith("{")) {
        try { value = JSON.parse(value); } catch { /* keep the text */ }
      }
      return typeof value === "string" ? value : String(value?.city || value?.address || value?.name || "");
    }).filter(Boolean),
    syncedLocations: ItemLocation[] = rawLocations.flatMap((location) => {
      if (typeof location === "string") {
        try {
          const parsed = JSON.parse(location) as ItemLocation;
          if (Number.isFinite(parsed.latitude) && Number.isFinite(parsed.longitude)) return [parsed];
        } catch {
          // Older records store a plain city or address string.
        }
        const station = centralStations[cityKey(location)];
        return station ? [station] : [];
      }
      const candidate = location as any;
      const latitude = Number(candidate.latitude ?? candidate.lat);
      const longitude = Number(candidate.longitude ?? candidate.lng ?? candidate.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
      const address = String(candidate.address || candidate.name || candidate.city || r.name);
      return [{ label: String(candidate.name || address), address, city: String(candidate.city || cityFromText(address)), latitude, longitude, kind: "exact" as const }];
    });
  return {
    id: r.id,
    kind: isFood ? "food" : "activity",
    name: r.name,
    category: cats[0] || "Other",
    area: locationNames[0] || "Location needed",
    locations: syncedLocations,
    // Without a visit date a stored note still belongs to the idea, so show it too.
    note: [r.remark, !r.visited_at && r.personal_note !== r.remark ? cleanImportedNote(r.personal_note) : ""].filter(Boolean).join("\n\n")
      || r.personal_note || "From your original SideQuest collection.",
    icon: isFood ? "🍽️" : "✨",
    recommended:
      r.recommendation === "not-recommend"
        ? false
        : r.recommendation === "recommend"
          ? true
          : undefined,
    website: r.website_url || "",
    price: r.price ? (r.price_unit === "person" ? `€${r.price} p.p.` : `${r.price} ${r.price_unit || ""}`.trim()) : "",
    duration: r.duration || "",
    photo: webPhotos(r.notion_photo_urls)[0] || "",
    tags: cats.slice(1).join(", "),
  };
}
// Verified details matched by name. They replace what a built-in idea says, but
// only fill the gaps in the person's own ideas, so their edits show.
export const withPlace = (item: Item): Item => {
  const extra = placeEnrichment[item.name];
  if (!extra) return item;
  if (builtInIds.has(item.id)) return { ...item, ...extra };
  const own = Object.fromEntries(Object.entries(item).filter(([, value]) => value !== "" && value !== undefined));
  return { ...item, ...extra, ...own };
};
