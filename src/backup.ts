// A backup holds everything, including photos that only exist in Supabase. Those
// are stored beside the visits, which keep referring to them, so restoring one
// does not upload it again.
import { PHOTO_BUCKET } from "./sync/remote";
import { supabase } from "./supabase";
import { REMOTE_PHOTO, type StoredVisit } from "./visits";

type CloudPhotos = Record<string, string>;

const cloudPaths = (visits: StoredVisit[]) => [...new Set(visits.flatMap((visit) => visit.photos || []).filter((photo) => photo.startsWith(REMOTE_PHOTO)).map((photo) => photo.slice(REMOTE_PHOTO.length)))];

async function asDataUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(path, 300);
  if (error || !data) throw new Error("no link");
  const response = await fetch(data.signedUrl);
  if (!response.ok) throw new Error("not fetched");
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// A photo that cannot be fetched is counted, never a reason to make no backup.
export async function fetchCloudPhotos(visits: StoredVisit[], signedIn: boolean) {
  const cloudPhotos: CloudPhotos = {};
  let missing = 0;
  for (const path of cloudPaths(visits)) {
    try {
      if (!signedIn) throw new Error("signed out");
      cloudPhotos[path] = await asDataUrl(path);
    } catch {
      missing += 1;
    }
  }
  return { cloudPhotos, missing };
}

// Keep the reference where Supabase still has the photo; otherwise put the copy
// from the backup back. The same picture uploads to the same place.
export function withCloudCopies(visits: StoredVisit[], copies: CloudPhotos, present: ReadonlySet<string>): StoredVisit[] {
  return visits.map((visit) => (visit.photos?.some((photo) => photo.startsWith(REMOTE_PHOTO))
    ? { ...visit, photos: visit.photos.map((photo) => {
      const path = photo.slice(REMOTE_PHOTO.length);
      return photo.startsWith(REMOTE_PHOTO) && !present.has(path) && copies[path] ? copies[path] : photo;
    }) }
    : visit));
}

export async function restoreCloudPhotos(visits: StoredVisit[], copies: CloudPhotos, signedIn: boolean) {
  const present = new Set<string>();
  if (signedIn) {
    const paths = cloudPaths(visits);
    if (paths.length) {
      const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls(paths, 60);
      // If it cannot be checked, keep the references rather than making copies.
      if (!data) return visits;
      for (const entry of data) if (entry.path && entry.signedUrl && !entry.error) present.add(entry.path);
    }
  }
  return withCloudCopies(visits, copies, present);
}
