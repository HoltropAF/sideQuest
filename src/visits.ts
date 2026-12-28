export type StoredVisit = {
  id: string;
  itemId: string;
  date: string;
  rating: number;
  note: string;
  companions?: string;
  photo?: string;
  photos?: string[];
  wouldAgain?: string;
  actualSpend?: string;
  highlight?: string;
  privateNote?: string;
  visitStatus?: string;
  // Kept on this device only: its copy in Supabase was removed elsewhere.
  localOnly?: boolean;
};

// Calendar date on this device. toISOString() gives the UTC date, which is
// yesterday for the first hours after midnight in the Netherlands.
export const localDate = (date: Date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// Older versions could store "planned" or "cancelled" entries. They are kept in
// storage and backups, but they are not visits.
export const isVisit = (visit: { visitStatus?: string }) =>
  !visit.visitStatus || visit.visitStatus === "visited";

export const cleanImportedNote = (value: unknown) => String(value || "")
  .replace(/<empty-block\s*\/>/gi, "")
  .replace(/^!\[[^\]]*\]\(file:\/\/.*$/gmi, "")
  .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
  .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
  .replace(/^\s*[|\t]+\s*$/gm, "")
  .replace(/\n{3,}/g, "\n\n")
  .trim();

type VisitRecord = { id: string; visited_at?: string | null; personal_note?: string | null; remark?: string | null; photo_paths?: string[] | null };

// Marks a photo held in Supabase, followed by its path in the bucket.
export const REMOTE_PHOTO = "sb:";

// A stored note without a date is listed as an undated visit, unless it only
// repeats the idea's description: older versions copied a new idea's note into both.
function isUndatedNote(record: VisitRecord): boolean {
  const note = cleanImportedNote(record.personal_note);
  return Boolean(note) && note !== cleanImportedNote(record.remark) && note !== "Added by you.";
}

// Stored ideas with a note of their own but no date are listed in Logged; the
// sync merge adds the dated ones. Removes the entries older versions made out of
// a copied description, but only while they are still exact copies.
export function reconcileImportedVisits<T extends StoredVisit>(current: T[], records: VisitRecord[]): T[] {
  const byId = new Map(records.map((record) => [`imported-${record.id}`, record]));
  const photosOf = (record: VisitRecord) => (record.photo_paths || []).map((path) => REMOTE_PHOTO + path);
  const kept = current.flatMap((visit): T[] => {
    const record = byId.get(visit.id);
    if (!record || visit.date) return [visit];
    const unedited = !visit.rating && !visit.photo && !visit.companions && !visit.wouldAgain
      && !visit.actualSpend && !visit.highlight && !visit.privateNote
      && visit.note === cleanImportedNote(record.personal_note);
    if (record.visited_at) {
      // The date belongs to this note only if no other visit here already has it.
      const own = visit.note === cleanImportedNote(record.personal_note)
        && !current.some((other) => other.itemId === visit.itemId && other.date === record.visited_at);
      return [own ? { ...visit, date: record.visited_at } : visit];
    }
    if (!unedited) return [visit];
    if (!isUndatedNote(record) && !visit.photos?.length) return [];
    return [!visit.photos?.length && record.photo_paths?.length ? { ...visit, photos: photosOf(record) } : visit];
  });
  const known = new Set(kept.map((visit) => visit.id));
  const added = records
    .filter((record) => !record.visited_at && isUndatedNote(record) && !known.has(`imported-${record.id}`))
    .map((record) => ({ id: `imported-${record.id}`, itemId: record.id, date: "", rating: 0, note: cleanImportedNote(record.personal_note), photos: photosOf(record), visitStatus: "visited" }) as StoredVisit as T);
  return [...kept, ...added];
}

// The photos of a visit; older ones hold a single link.
export const visitPhotos = (visit: { photos?: string[]; photo?: string }) => visit.photos?.length ? visit.photos : visit.photo ? [visit.photo] : [];

// The visits to one idea, newest first; undated ones come last.
export const visitsTo = <T extends StoredVisit>(visits: T[], itemId: string): T[] =>
  visits.filter((visit) => visit.itemId === itemId).sort((a, b) => b.date.localeCompare(a.date));

// "5 Dec 2026", as a visit is dated everywhere.
export const shortDate = (date?: string): string => (date ? new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "Undated");
