import type { SupabaseClient } from "@supabase/supabase-js";
import { PhotoRefused, Unreachable, type Remote } from "./engine";
import type { Row } from "./merge";
import type { VisitRemote, VisitRow } from "./visitSync";

export const PHOTO_BUCKET = "sidequest-photos";
const PAGE = 1000;

// The bucket's own limits.
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
const accepted = (blob: Blob) => blob.size <= MAX_PHOTO_BYTES && PHOTO_TYPES.includes(blob.type);

// Re-encodes a photo the bucket would turn down as a smaller JPEG.
async function shrink(blob: Blob): Promise<Blob> {
  const image = await createImageBitmap(blob);
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((result) => (result ? resolve(result) : reject(new Error("no image"))), "image/jpeg", 0.8));
}

export async function preparePhoto(blob: Blob, reencode: (blob: Blob) => Promise<Blob> = shrink): Promise<Blob> {
  if (accepted(blob)) return blob;
  const smaller = await reencode(blob).catch(() => null);
  if (smaller && accepted(smaller)) return smaller;
  throw new PhotoRefused(blob.size > MAX_PHOTO_BYTES ? "it is over 10 MB" : "this kind of image is not accepted");
}

function toBlob(dataUrl: string): Blob {
  const [head, body] = dataUrl.split(",");
  const bytes = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: /data:([^;]+)/.exec(head)?.[1] || "image/jpeg" });
}

export function supabaseRemote(client: SupabaseClient, uid: string): Remote & VisitRemote {
  const bucket = () => client.storage.from(PHOTO_BUCKET);
  async function photoExists(path: string) {
    const slash = path.lastIndexOf("/");
    const name = path.slice(slash + 1);
    const { data, error } = await bucket().list(path.slice(0, slash), { search: name });
    if (error) throw error;
    return data.some((file) => file.name === name);
  }
  async function all<T>(table: string, columns: string, order: string): Promise<T[]> {
    const rows: T[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error, status } = await client.from(table).select(columns).order(order, { ascending: false }).range(from, from + PAGE - 1);
      // 0: nothing came back. 5xx, including 540 for a paused project: it cannot serve.
      if (error && (status === 0 || status >= 500)) throw new Unreachable(error.message);
      if (error) throw error;
      rows.push(...(data as T[]));
      if (data.length < PAGE) return rows;
    }
  }
  // Without a session Supabase answers with an empty list instead of an error,
  // which would look as if every idea had been deleted.
  async function signedIn() {
    const { data } = await client.auth.getSession();
    if (data.session?.user.id !== uid) throw new Error("Your sign-in token has expired");
  }
  return {
    photoExists,
    async listPhotos(id) {
      const folder = `${uid}/${id}`;
      const { data, error } = await bucket().list(folder, { limit: 1000 });
      if (error) throw error;
      return data.map((file) => `${folder}/${file.name}`);
    },
    async deleteActivity(id) {
      const { data, error } = await client.from("sidequest_activities").delete().eq("id", id).eq("owner_id", uid).select();
      if (error) throw error;
      if (data?.length) return;
      // Nothing deleted: either it was gone already or the server refused.
      const left = await client.from("sidequest_activities").select("id").eq("id", id);
      if (left.error) throw left.error;
      if (left.data.length) throw new Error("Supabase did not delete the idea");
    },
    async deletePhoto(path) {
      if (!path.startsWith(`${uid}/`)) throw new Error("That photo is not in your folder");
      const { data, error } = await bucket().remove([path]);
      if (error) throw error;
      // A refused delete reports no error, only nothing removed.
      if (!data?.length && await photoExists(path)) throw new Error("Supabase did not delete the photo");
    },
    async listActivities() {
      await signedIn();
      const rows = await all<Row>("sidequest_activities", "*", "created_at");
      await signedIn();
      return rows;
    },
    listSaved: async () => (await all<{ activity_id: string }>("sidequest_saved", "activity_id", "saved_at")).map((row) => row.activity_id),
    async insertActivity(row) {
      const { data, error } = await client.from("sidequest_activities").insert(row).select().single();
      if (!error) return data as Row;
      // 23505: an earlier attempt got through but its answer was lost.
      if (error.code !== "23505") throw error;
      const existing = await client.from("sidequest_activities").select("*").eq("id", String(row.id)).single();
      if (existing.error) throw existing.error;
      return existing.data as Row;
    },
    async updateActivity(id, patch) {
      const { data, error } = await client.from("sidequest_activities")
        .update({ ...patch, updated_at: new Date().toISOString() }).eq("id", id).eq("owner_id", uid).select();
      if (error) throw error;
      // Row-level security turns a refused update into "no rows", not an error.
      if (!data?.length) throw new Error("Supabase did not accept the change");
      return data[0] as Row;
    },
    async listVisits() {
      await signedIn();
      try {
        return await all<VisitRow>("sidequest_visits", "id,item_id,data,deleted", "updated_at");
      } catch (error) {
        // A project of an older version has no such table: then visits stay as they were.
        if (["42P01", "PGRST205"].includes(String((error as { code?: string }).code))) return null;
        throw error;
      }
    },
    async putVisit(id, data, itemId) {
      const { data: rows, error } = await client.from("sidequest_visits")
        .upsert({ owner_id: uid, id, item_id: itemId, data: data || {}, deleted: !data, updated_at: new Date().toISOString() }, { onConflict: "owner_id,id" }).select("id");
      if (error) throw error;
      if (!rows?.length) throw new Error("Supabase did not accept a visit");
    },
    async setSaved(id, saved) {
      const table = () => client.from("sidequest_saved");
      if (!saved) {
        const { error } = await table().delete().eq("owner_id", uid).eq("activity_id", id);
        if (error) throw error;
        return;
      }
      const existing = await table().select("activity_id").eq("owner_id", uid).eq("activity_id", id);
      if (existing.error) throw existing.error;
      if (existing.data.length) return;
      const { error } = await table().insert({ owner_id: uid, activity_id: id, saved_at: new Date().toISOString() });
      if (error && error.code !== "23505") throw error;
    },
    async uploadPhoto(path, dataUrl) {
      let photo: Blob;
      try {
        photo = toBlob(dataUrl);
      } catch {
        throw new PhotoRefused("the stored photo is damaged");
      }
      const blob = await preparePhoto(photo);
      const { error } = await client.storage.from(PHOTO_BUCKET).upload(path, blob, { contentType: blob.type, upsert: false });
      if (!error) return;
      // The path comes from the photo's content, so "already exists" means done.
      if (/exists|duplicate/i.test(error.message)) return;
      if (/mime type|maximum allowed size|too large/i.test(error.message)) throw new PhotoRefused(error.message);
      throw error;
    },
  };
}
