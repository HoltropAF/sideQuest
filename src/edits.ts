// Editing and deleting ideas and visits. Pure functions: the app stores the
// result in one write, and sync sends what has to reach Supabase.
import { webPhotos, withPhoto } from "./photoLink";
import { cleanImportedNote, visitPhotos, type StoredVisit } from "./visits";
import { removalEntry, type Row } from "./sync/merge";

export type RowPatch = Record<string, unknown>;
export type IdeaForm = {
  name: string;
  category: string;
  tags: string;
  lines: string[];
  website: string;
  price: string;
  photo: string;
  note: string;
};

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const splitTags = (tags: string) => tags.split(",").map((value) => value.trim()).filter(Boolean);
const priceNumber = (price: string) => Number(price.replace(",", ".").match(/\d+(?:\.\d+)?/)?.[0]) || null;

// What the person sees for one stored location: the text they typed, or the match.
export function locationLabel(entry: unknown): string {
  let value: any = entry;
  if (typeof value === "string" && value.startsWith("{")) {
    try { value = JSON.parse(value); } catch { /* plain text */ }
  }
  return typeof value === "string" ? value : String(value?.label || value?.address || value?.city || value?.name || "");
}

export function rowForm(row: Row): IdeaForm {
  const categories = list(row.categories) as string[];
  return {
    name: row.name,
    category: categories[0] || "Other",
    tags: categories.slice(1).join(", "),
    lines: list(row.locations).map(locationLabel).filter(Boolean),
    website: String(row.website_url || ""),
    price: row.price ? String(row.price) : "",
    photo: webPhotos(row.notion_photo_urls)[0] || "",
    note: String(row.remark || ""),
  };
}

// Only the columns the person changed, so nothing else in the row is rewritten.
// entries holds what to store for each line of form.lines.
export function rowPatch(row: Row, form: IdeaForm, entries: string[], food: boolean): RowPatch {
  const before = rowForm(row);
  const patch: RowPatch = {};
  if (form.name !== before.name) patch.name = form.name;
  if (form.note !== before.note) patch.remark = form.note;
  if (form.website !== before.website) patch.website_url = form.website || null;
  if (form.photo !== before.photo) patch.notion_photo_urls = withPhoto(row.notion_photo_urls, form.photo);
  if (form.lines.join("\n") !== before.lines.join("\n")) patch.locations = entries;
  if (form.price !== before.price) {
    const price = priceNumber(form.price);
    patch.price = price;
    patch.price_unit = price === null ? null : row.price_unit || "person";
  }
  if (form.category !== before.category || splitTags(form.tags).join() !== splitTags(before.tags).join()) {
    const categories = [form.category, ...splitTags(form.tags)];
    if (food && !categories.some((value) => /food|drink|restaurant|bar/i.test(value))) categories.push("Food & drink");
    patch.categories = categories;
  }
  return patch;
}

type Records = {
  visits: StoredVisit[];
  removals: string[];
  edits: Record<string, RowPatch>;
};

const photosOf = (visit: StoredVisit) => visitPhotos(visit)
  .filter((photo) => /^(sb|data|idb):/.test(photo));

// Removes one visit. row is the stored idea it belongs to, if there is one;
// builtIn ideas never reach Supabase.
export function removeVisit(records: Records, visit: StoredVisit, row: Row | undefined, builtIn: boolean): Records {
  const visits = records.visits.filter((other) => other.id !== visit.id);
  if (builtIn) return { ...records, visits };
  const removals = [...new Set([...records.removals, ...photosOf(visit).map((photo) => removalEntry(visit.itemId, photo))])];
  let edits = records.edits;
  // If Supabase holds this very visit it has to be cleared there, or it would
  // come back. An earlier visit, if any, is then sent in its place.
  const clear: RowPatch | null = !row ? null
    : row.visited_at
      ? (String(row.visited_at).slice(0, 10) === visit.date ? { visited_at: null, personal_note: null, photo_paths: [] } : null)
      : (!visit.date && visit.note && cleanImportedNote(row.personal_note) === cleanImportedNote(visit.note) ? { personal_note: null } : null);
  if (clear) edits = { ...edits, [visit.itemId]: { ...edits[visit.itemId], ...clear } };
  return { visits, removals, edits };
}

// Removes an idea's visits and queues their photos.
export function removeIdeaRecords(records: Records, id: string): Records {
  const gone = records.visits.filter((visit) => visit.itemId === id);
  const edits = { ...records.edits };
  delete edits[id];
  return {
    visits: records.visits.filter((visit) => visit.itemId !== id),
    removals: [...new Set([...records.removals, ...gone.flatMap((visit) => photosOf(visit).map((photo) => removalEntry(id, photo)))])],
    edits,
  };
}
