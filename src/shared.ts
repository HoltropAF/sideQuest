// Something shared to SideQuest from another app: a link, a title, some text. The
// installed app is started with these three in its address (share_target in the manifest).
import { type Item, type Kind } from "./types";

export type Shared = { name: string; website: string; note: string };

const link = /https?:\/\/[^\s<>"']+/i;
// Marks that only say where a click came from.
const tracking = /^(utm_\w+|igsh|igshid|fbclid|gclid|si|ref|srsltid)$/i;

function cleanLink(text: string): string {
  try {
    const url = new URL(text.replace(/[).,!]+$/, ""));
    if (!/^https?:$/.test(url.protocol)) return "";
    for (const key of [...url.searchParams.keys()]) if (tracking.test(key)) url.searchParams.delete(key);
    return url.href;
  } catch { return ""; }
}

export function readShared(search: string): Shared | null {
  const query = new URLSearchParams(search);
  const field = (key: string) => (query.get(key) || "").trim().slice(0, 2000);
  const title = field("shared_title"), text = field("shared_text"), url = field("shared_url");
  if (!title && !text && !url) return null;
  const website = cleanLink(link.exec(url)?.[0] || link.exec(text)?.[0] || link.exec(title)?.[0] || "");
  const words = (value: string) => value.replace(new RegExp(link, "gi"), "").replace(/\s+/g, " ").trim();
  const rest = words(text), host = website ? new URL(website).hostname.replace(/^www\./, "") : "";
  const name = (words(title) || (rest.length <= 80 ? rest : "") || (host ? `Idea from ${host}` : rest)).slice(0, 80);
  return { name: name || "Shared idea", website, note: rest && rest !== name ? rest.slice(0, 1000) : "" };
}

export const sharedDraft = (shared: Shared, kind: Kind, id: string): Item => ({
  id, kind, name: shared.name, category: "Other", area: "Location needed", note: shared.note || "Added by you.", icon: kind === "food" ? "🍽️" : "✨", website: shared.website, recommended: true, draft: true, locationLines: [],
});
