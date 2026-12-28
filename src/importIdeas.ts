// "Import ideas from a file": only ever adds. Nothing here replaces or removes anything that
// was there before, and nothing is sent: added ideas follow the same road as the Add form.
import { activityAddCategories } from "./data/builtIn";
import { rowToItem } from "./data/places";
import { read, write } from "./storage";
import type { Item } from "./types";
import { isVisit, type StoredVisit } from "./visits";

export const MAX_FILE_BYTES = 1024 * 1024;
export const MAX_IDEAS = 500;
export const IMPORT_UNDO_MS = 10_000;

export class ImportRefused extends Error {}

const TOP = ["app", "type", "version", "ideas"];
const TEXT: Record<string, { max: number; required?: boolean }> = {
  id: { max: 36, required: true },
  kind: { max: 10, required: true },
  name: { max: 120, required: true },
  category: { max: 60, required: true },
  area: { max: 60, required: true },
  note: { max: 1000 },
  icon: { max: 8 },
  website: { max: 500 },
  price: { max: 40 },
  tags: { max: 200 },
};
const FLAGS = ["recommended", "draft", "syncPending"];
// Background notes in the file. Checked, then left behind.
const RESEARCH = ["why", "price", "region", "setting", "season", "who", "booking", "status", "verified"];

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Characters that have no place in a name or a note. A note may hold new lines.
// eslint-disable-next-line no-control-regex
const control = /[\u0000-\u0008\u000b-\u001f\u007f\u202A-\u202E\u2066-\u2069]/;

function webAddress(value: string) {
  if (!value) return true;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password && /^https?:\/\//i.test(value);
  } catch {
    return false;
  }
}

function parseIdea(value: unknown, number: number): Item {
  const refuse = (why: string): never => { throw new ImportRefused(`Idea ${number} ${why}. Nothing was added.`); };
  if (!isObject(value)) refuse("is not an idea");
  const raw = value as Record<string, unknown>;
  const unknown = Object.keys(raw).find((key) => !Object.prototype.hasOwnProperty.call(TEXT, key) && !FLAGS.includes(key) && key !== "locations" && key !== "research");
  if (unknown !== undefined) refuse(`has a field SideQuest does not know (“${unknown.slice(0, 30)}”)`);
  const text: Record<string, string> = {};
  for (const [key, { max, required }] of Object.entries(TEXT)) {
    const field = raw[key] ?? "";
    if (typeof field !== "string") refuse(`has a ${key} that is not text`);
    const clean = (field as string).replace(/\r\n/g, "\n").trim();
    if (required && !clean) refuse(`has no ${key}`);
    if (clean.length > max) refuse(`has a ${key} that is too long`);
    if (control.test(clean) || (key !== "note" && /[\n\t]/.test(clean))) refuse(`has a ${key} with characters that are not allowed`);
    text[key] = clean;
  }
  if (!uuid.test(text.id)) refuse("has no usable id");
  if (text.kind !== "activity") refuse("is not an activity; only activities can be imported");
  if (!activityAddCategories.includes(text.category)) refuse("has a category the Add form does not offer");
  if (!webAddress(text.website)) refuse("has a link that is not a normal web address");
  if (FLAGS.some((key) => raw[key] !== undefined && typeof raw[key] !== "boolean")) refuse("has a yes-or-no field that is neither");
  if (raw.draft === true) refuse("is a draft");
  if (raw.locations !== undefined && !(Array.isArray(raw.locations) && !raw.locations.length)) refuse("has map locations; only the town may be given");
  if (raw.research !== undefined) {
    const research = raw.research;
    const fine = (entry: unknown) => (typeof entry === "string" && entry.length <= 500) || (Array.isArray(entry) && entry.length <= 10 && entry.every((part) => typeof part === "string" && part.length <= 40));
    if (!isObject(research) || Object.entries(research).some(([key, entry]) => !RESEARCH.includes(key) || !fine(entry))) refuse("has background notes SideQuest does not know");
  }
  return {
    id: text.id.toLowerCase(),
    kind: "activity",
    name: text.name,
    category: text.category,
    area: text.area,
    // A price is not a number here, so it lives in the note and survives syncing.
    note: [text.note, text.price && !text.note.includes(text.price) ? `Price: ${text.price}` : ""].filter(Boolean).join("\n") || "Added by you.",
    icon: "✨",
    website: text.website,
    price: "",
    tags: keptTags(text.name, text.category, text.tags),
    recommended: raw.recommended !== false,
    draft: false,
    syncPending: true,
    locations: [],
  };
}

// After syncing, the app works out activity or food place from the category and tags. A tag
// such as "Food & drink workshops" must not turn an activity into a food place.
function keptTags(name: string, category: string, tags: string) {
  const list = tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  const staysActivity = rowToItem({ name, categories: [category, ...list] }).kind === "activity";
  return (staysActivity ? list : list.filter((tag) => !/eten|drinken|restaurant|bar|food/i.test(tag))).join(", ");
}

// The whole file or nothing: one unexpected thing refuses all of it.
export function parseIdeas(source: string): Item[] {
  if (source.length > MAX_FILE_BYTES) throw new ImportRefused("That file is too large for an ideas file.");
  let file: unknown;
  try {
    file = JSON.parse(source.replace(/^\uFEFF/, ""));
  } catch {
    throw new ImportRefused("That file could not be read. Choose an ideas file (.json).");
  }
  if (!isObject(file) || file.app !== "SideQuest" || file.type !== "ideas" || file.version !== 1 || !Array.isArray(file.ideas)) {
    throw new ImportRefused(isObject(file) && Array.isArray(file.customItems)
      ? "That is a backup, not an ideas file. Use Restore a backup for it."
      : "That is not a SideQuest ideas file.");
  }
  if (Object.keys(file).some((key) => !TOP.includes(key))) throw new ImportRefused("That ideas file holds more than ideas. Nothing was added.");
  if (!file.ideas.length) throw new ImportRefused("That ideas file is empty.");
  if (file.ideas.length > MAX_IDEAS) throw new ImportRefused(`That file holds more than ${MAX_IDEAS} ideas.`);
  return file.ideas.map((idea, index) => parseIdea(idea, index + 1));
}

const plain = (value: string) => value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const town = (value: string) => {
  const key = plain(value).replace(/ /g, "");
  return ({ thehague: "denhaag", sgravenhage: "denhaag", shertogenbosch: "denbosch" } as Record<string, string>)[key] || key;
};
type Known = Pick<Item, "id" | "name" | "area"> & { locations?: Array<{ city?: string }> };
const marks = (item: Known) => [item.area, ...(item.locations || []).map((place) => place.city || "")].filter(Boolean).map((place) => `${plain(item.name)}|${town(place)}`);

export type ImportPlan = { fresh: Item[]; skipped: Item[] };

// existing: everything the app holds, whatever list it is on. ids: also ones that are only known by id.
export function planImport(ideas: Item[], existing: Known[], ids: string[] = []): ImportPlan {
  const takenIds = new Set([...ids, ...existing.map((item) => item.id)].map((id) => id.toLowerCase()));
  const takenNames = new Set(existing.flatMap(marks));
  const plan: ImportPlan = { fresh: [], skipped: [] };
  for (const idea of ideas) {
    if (takenIds.has(idea.id) || marks(idea).some((mark) => takenNames.has(mark))) {
      plan.skipped.push(idea);
      continue;
    }
    plan.fresh.push(idea);
    takenIds.add(idea.id);
    marks(idea).forEach((mark) => takenNames.add(mark));
  }
  return plan;
}

// Appends to what is stored right now, in one write. Until holdUntil the sync leaves these
// alone, so undoing never has to reach the server. null when storage refuses.
export function addImported(ideas: Item[], now = Date.now()): { items: Item[]; ids: string[] } | null {
  const stored = read<Item[]>("sq-items", []);
  const have = new Set(stored.map((item) => item.id));
  const added = ideas.filter((idea) => !have.has(idea.id)).map((idea) => ({ ...idea, holdUntil: now + IMPORT_UNDO_MS }));
  const items = [...stored, ...added];
  return write({ "sq-items": items }) ? { items, ids: added.map((idea) => idea.id) } : null;
}

// The Undo time is over: let the sync have them.
export function releaseImported(ids: string[]): Item[] | null {
  const wanted = new Set(ids);
  const items = read<Item[]>("sq-items", []).map((item) => {
    if (!wanted.has(item.id)) return item;
    const rest = { ...item };
    delete rest.holdUntil;
    return rest;
  });
  return write({ "sq-items": items }) ? items : null;
}

// Takes back exactly what this import added. An idea that got a logged visit in the meantime
// stays, so the visit is never lost.
export function undoImported(ids: string[]): { items: Item[]; saved: string[]; removed: string[]; kept: number } | null {
  const visited = new Set(read<StoredVisit[]>("sq-visits", []).filter(isVisit).map((visit) => visit.itemId));
  const added = new Set(ids);
  const removed = ids.filter((id) => !visited.has(id));
  const gone = new Set(removed);
  const items = read<Item[]>("sq-items", []).filter((item) => !gone.has(item.id)).map((item) => {
    if (!added.has(item.id)) return item;
    const rest = { ...item };
    delete rest.holdUntil;
    return rest;
  });
  const saved = read<string[]>("sq-saved", []).filter((id) => !gone.has(id));
  return write({ "sq-items": items, "sq-saved": saved }) ? { items, saved, removed, kept: ids.length - removed.length } : null;
}
