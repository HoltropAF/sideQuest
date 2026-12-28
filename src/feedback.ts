// Feedback goes to the app_feedback table that MyRecipes already uses, marked as
// SideQuest's. It waits on the device until the server has it.
import { supabase } from "./supabase";
import { read, write } from "./storage";

export const QUEUE_KEY = "sq-feedback-queue";
export type FeedbackKind = "bug" | "looks_wrong" | "idea";
export type Feedback = { id: string; kind: FeedbackKind; message: string; page: string; app_version: string; context: Record<string, unknown> };

export function newFeedback(id: string, kind: FeedbackKind, message: string): Feedback {
  return {
    id, kind,
    message: message.trim().slice(0, 4000),
    page: "settings",
    app_version: __APP_VERSION__,
    context: { app: "sidequest", build: __APP_BUILD__, viewport: `${window.innerWidth}x${window.innerHeight}`, installed: window.matchMedia("(display-mode: standalone)").matches },
  };
}

let sending: Promise<number> | null = null;

// Sends what is waiting and says how many are left.
export function sendFeedback(): Promise<number> {
  sending ??= (async () => {
    const queue = read<Feedback[]>(QUEUE_KEY, []);
    if (!queue.length) return 0;
    const user = (await supabase.auth.getSession()).data.session?.user.id;
    if (!user || !navigator.onLine) return queue.length;
    for (const item of queue) {
      const { error } = await supabase.from("app_feedback").insert({ ...item, user_id: user });
      // 23505: an earlier attempt got through but its answer was lost.
      if (error && error.code !== "23505") break;
      write({ [QUEUE_KEY]: read<Feedback[]>(QUEUE_KEY, []).filter((other) => other.id !== item.id) });
    }
    return read<Feedback[]>(QUEUE_KEY, []).length;
  })().finally(() => { sending = null; });
  return sending;
}
