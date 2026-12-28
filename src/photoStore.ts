// A second home for photos, in IndexedDB, which holds far more than browser
// storage. In this release nothing is moved: every photo already in browser
// storage stays there and is also copied here. Only a new photo that no longer
// fits is kept here alone, referred to as "idb:<name>".
import { hashPhoto } from "./photoHash";
import { read, write } from "./storage";
import type { StoredVisit } from "./visits";

export const LOCAL_PHOTO = "idb:";
export const MIRROR_KEY = "sq-photo-copy";
export type MirrorStatus = { count: number; bytes: number; checked: string; error?: string };

// The same name as the photo gets in Supabase, so it is uploaded to one path.
const photoName = (data: string) => {
  const type = /^data:image\/(\w+)/.exec(data)?.[1];
  return `${hashPhoto(data)}.${type === "jpeg" || !type ? "jpg" : type}`;
};

// Photos referred to by name, loaded so that they can be shown at once.
const loaded = new Map<string, string>();
export const photoData = (photo: string) => (photo.startsWith(LOCAL_PHOTO) ? loaded.get(photo.slice(LOCAL_PHOTO.length)) : photo);

let database: Promise<IDBDatabase> | null = null;
function open(): Promise<IDBDatabase> {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open("sidequest", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("photos");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("The photo store is busy in another tab"));
  });
  database.catch(() => { database = null; });
  return database;
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("photos", mode);
    const request = work(transaction.objectStore("photos"));
    // Only a finished transaction means it is on disk.
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = transaction.onabort = () => reject(transaction.error || new Error("The photo store refused"));
  });
}

const getPhoto = (name: string) => run<string | undefined>("readonly", (store) => store.get(name) as IDBRequest<string | undefined>);

// Small things that only live on this device, such as an idea's own cover picture.
// They share the store but are kept under their own names, apart from visit photos.
export const getStored = (name: string) => getPhoto(name);
export const putStored = async (name: string, data: string) => {
  await run("readwrite", (store) => store.put(data, name));
  if ((await getPhoto(name)) !== data) throw new Error("A picture did not arrive whole");
};
export const deleteStored = (name: string) => run("readwrite", (store) => store.delete(name));

// Stores a photo and reads it back before saying it is kept.
async function keep(data: string): Promise<string> {
  const name = photoName(data);
  if ((await getPhoto(name)) !== data) {
    await run("readwrite", (store) => store.put(data, name));
    if ((await getPhoto(name)) !== data) throw new Error("A photo did not arrive whole");
  }
  loaded.set(name, data);
  return name;
}

const photosIn = (visits: StoredVisit[]) => visits.flatMap((visit) => [...(visit.photos || []), ...(visit.photo ? [visit.photo] : [])]);

// Copies every photo in browser storage, and checks count and size. Safe to run
// again and again; an interrupted copy carries on where it stopped.
export async function copyPhotos(): Promise<MirrorStatus> {
  const inline = [...new Set(photosIn(read<StoredVisit[]>("sq-visits", [])).filter((photo) => photo.startsWith("data:")))];
  let count = 0, bytes = 0, status: MirrorStatus;
  try {
    for (const data of inline) {
      await keep(data);
      count += 1;
      bytes += data.length;
    }
    if (count !== inline.length) throw new Error(`${inline.length - count} photos were not copied`);
    status = { count, bytes, checked: new Date().toISOString() };
  } catch (error) {
    status = { count, bytes, checked: new Date().toISOString(), error: error instanceof Error ? error.message : String(error) };
  }
  write({ [MIRROR_KEY]: status });
  return status;
}

// Before the first screen: fetch the photos that only live here.
export async function loadPhotos() {
  const names = photosIn(read<StoredVisit[]>("sq-visits", [])).filter((photo) => photo.startsWith(LOCAL_PHOTO)).map((photo) => photo.slice(LOCAL_PHOTO.length));
  await Promise.all(names.map(async (name) => {
    const data = await getPhoto(name).catch(() => undefined);
    if (data) loaded.set(name, data);
  }));
}

// Puts these photos here only and returns the references to store instead.
async function offload(photos: string[]): Promise<Map<string, string>> {
  const references = new Map<string, string>();
  for (const data of photos) references.set(data, LOCAL_PHOTO + (await keep(data)));
  void navigator.storage?.persist?.();
  return references;
}

// Every photo written out in full, for backups.
export async function withPhotos(visits: StoredVisit[]): Promise<StoredVisit[]> {
  const full = async (photo: string) => (photo.startsWith(LOCAL_PHOTO) ? photoData(photo) || (await getPhoto(photo.slice(LOCAL_PHOTO.length)).catch(() => undefined)) || photo : photo);
  return Promise.all(visits.map(async (visit) => (visit.photos?.length ? { ...visit, photos: await Promise.all(visit.photos.map(full)) } : visit)));
}

// Saves visits, moving photos that will not fit into the photo store. Photos
// already in browser storage are left where they are. false: nothing was saved.
export async function saveVisits(visits: StoredVisit[], alsoWrite: Record<string, unknown>): Promise<StoredVisit[] | false> {
  if (write({ ...alsoWrite, "sq-visits": visits })) return visits;
  const stored = new Set(photosIn(read<StoredVisit[]>("sq-visits", [])));
  const fresh = [...new Set(photosIn(visits).filter((photo) => photo.startsWith("data:") && !stored.has(photo)))];
  if (!fresh.length) return false;
  try {
    const references = await offload(fresh);
    const swap = (photo: string) => references.get(photo) || photo;
    const compact = visits.map((visit) => (visit.photos?.some((photo) => references.has(photo)) || (visit.photo && references.has(visit.photo))
      ? { ...visit, photos: visit.photos?.map(swap), photo: visit.photo && swap(visit.photo) }
      : visit));
    return write({ ...alsoWrite, "sq-visits": compact }) ? compact : false;
  } catch {
    return false;
  }
}
