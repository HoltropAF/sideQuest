// Finding a photo for an idea on Google, and reading what was pasted back.
import { type Item } from "./types";

const noPlace = /^(thuis|location needed|at home|home)$/i;

// The name with the town, so "Moco" finds the museum and not something else.
export function photoSearchUrl(name: string, area = "") {
  const town = noPlace.test(area.trim()) || name.toLowerCase().includes(area.trim().toLowerCase()) ? "" : area.trim();
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent([name.replace(/[()]/g, " ").replace(/\s+/g, " ").trim(), town].filter(Boolean).join(" "))}`;
}
export const searchPhotoOf = (item: Pick<Item, "name" | "area">) => photoSearchUrl(item.name, item.area);

// A usable https link, or "". A link to a Google result page holds the picture's own
// address. Brackets and quotes are escaped, because the link is used in a style.
export function cleanPhotoLink(text: string): string {
  try {
    let url = new URL(text.trim());
    const inner = /(^|\.)google\.[a-z.]+$/.test(url.hostname) ? url.searchParams.get("imgurl") : null;
    if (inner) url = new URL(inner);
    if (url.protocol === "http:") url.protocol = "https:";
    return url.protocol === "https:" ? url.href.replace(/[()'"\\]/g, (sign) => `%${sign.charCodeAt(0).toString(16).toUpperCase()}`) : "";
  } catch { return ""; }
}

// The photo links of a stored idea. Old Notion files are not in the app, so they do not count.
export const webPhotos = (urls: unknown): string[] => (Array.isArray(urls) ? urls : []).filter((url): url is string => typeof url === "string" && /^https?:\/\//.test(url));
export const withPhoto = (urls: unknown, photo: string): string[] => {
  const rest = (Array.isArray(urls) ? urls : []).filter((url): url is string => typeof url === "string" && url !== webPhotos(urls)[0]);
  return photo ? [photo, ...rest] : rest;
};

// A small picture copied from Google's results is sometimes the picture itself, as text.
export function pictureFromText(text: string): Blob | null {
  const match = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(text.trim());
  if (!match) return null;
  try { return new Blob([Uint8Array.from(atob(match[2]), (sign) => sign.charCodeAt(0))], { type: match[1] }); } catch { return null; }
}
