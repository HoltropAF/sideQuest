import { type ChangeEvent, useState } from "react";
import { MAX_FILE_BYTES, parseIdeas, planImport, ImportRefused, type ImportPlan } from "../importIdeas";
import { aiPrompt, parseAiIdeas, type AiResult } from "../aiImport";
import skillFile from "../../skills/sidequest-ideas/SKILL.md?raw";
import { read } from "../storage";
import type { Item } from "../types";
import { Popup } from "./Popup";

type Props = {
  // Everything already on the lists, and ids that are spoken for without being shown.
  existing: () => { items: Item[]; ids: string[] };
  signedIn: boolean;
  backup: () => Promise<void>;
  add: (ideas: Item[]) => boolean;
};

type State = { plan: ImportPlan; problems: string[] } | { error: string } | null;

const many = (count: number) => `${count} ${count === 1 ? "idea" : "ideas"}`;

// What was found, and what is already there, before anything is added.
function Preview({ state, signedIn, backup, confirm, close }: { state: State; signedIn: boolean; backup: () => Promise<void>; confirm: (ideas: Item[]) => void; close: () => void }) {
  const [saved, setSaved] = useState(false);
  const plan = state && "plan" in state ? state.plan : null;
  const count = plan ? `${plan.fresh.length} new, ${plan.skipped.length} already there` : "";

  return (
    <>
      {state && "error" in state && (
        <Popup title="Nothing was added" onClose={close} className="import-pop">
          <p className="pop-error" role="alert">{state.error}</p>
          <div className="pop-actions"><button type="button" className="primary" onClick={close}>Close</button></div>
        </Popup>
      )}
      {plan && (
        <Popup title={plan.fresh.length ? `Add ${many(plan.fresh.length)}?` : "All of these are already there"} onClose={close} className="import-pop">
          <p className="import-count" role="status">{count}</p>
          {plan.fresh.length > 0 && (
            <ul className="import-list" aria-label="Ideas that will be added" tabIndex={0}>
              {plan.fresh.map((idea) => <li key={idea.id}><b>{idea.name}</b><small>{[idea.kind === "food" ? "Food" : "", idea.area, idea.category].filter(Boolean).join(" · ")}</small></li>)}
            </ul>
          )}
          {plan.skipped.length > 0 && (
            <details className="import-skipped">
              <summary>{plan.skipped.length} skipped, because you have {plan.skipped.length === 1 ? "it" : "them"}</summary>
              <ul className="import-list" tabIndex={0}>{plan.skipped.map((idea, index) => <li key={`${idea.id}-${index}`}><b>{idea.name}</b><small>{idea.area}</small></li>)}</ul>
            </details>
          )}
          {state && "problems" in state && state.problems.length > 0 && <p className="pop-error">{state.problems.slice(0, 5).join(" ")}</p>}
          {plan.fresh.length > 0 && <p>They are added beside what you have. Undo stays on screen for a few seconds.</p>}
          {plan.fresh.length > 0 && signedIn && (
            <div className="import-backup">
              <p>You are signed in, so these are also sent to Supabase. There, ideas can only be removed one at a time.</p>
              <button type="button" onClick={() => void backup().then(() => setSaved(true))}>{saved ? "Backup downloaded — download again" : "Download a backup first"}</button>
            </div>
          )}
          <div className="pop-actions">
            <button type="button" onClick={close}>{plan.fresh.length ? "Cancel" : "Close"}</button>
            {plan.fresh.length > 0 && <button type="button" className="primary" onClick={() => confirm(plan.fresh)}>Add {many(plan.fresh.length)}</button>}
          </div>
        </Popup>
      )}
    </>
  );
}

function useImport({ existing, add }: Pick<Props, "existing" | "add">, done?: () => void) {
  const [state, setState] = useState<State>(null);
  const close = () => setState(null);
  // `find` reads the ideas, or refuses with a reason.
  const check = async (find: () => Item[] | AiResult | Promise<Item[] | AiResult>) => {
    try {
      const found = await find(), ideas = Array.isArray(found) ? found : found.ideas;
      const { items, ids } = existing();
      // Drafts and ideas waiting on this device count too.
      setState({ plan: planImport(ideas, [...items, ...read<Item[]>("sq-items", [])], ids), problems: Array.isArray(found) ? [] : found.problems });
    } catch (error) {
      setState({ error: error instanceof ImportRefused ? error.message : "That file could not be read." });
    }
  };
  const confirm = (ideas: Item[]) => {
    if (add(ideas)) { close(); done?.(); }
    else setState({ error: "Couldn’t add them: this browser’s storage is full or blocked. Nothing was added." });
  };
  return { state, close, check, confirm };
}

export function ImportIdeas({ signedIn, backup, ...rest }: Props) {
  const { state, close, check, confirm } = useImport(rest);
  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target, file = input.files?.[0];
    if (!file) return;
    await check(async () => {
      if (file.size > MAX_FILE_BYTES) throw new ImportRefused("That file is too large for an ideas file.");
      const source = await file.text();
      // The file an AI made with the skill has its own, looser reader.
      return /"type"\s*:\s*"ai-ideas"/.test(source) ? parseAiIdeas(source) : parseIdeas(source);
    });
    input.value = "";
  };
  return (
    <>
      <label className="settings-row import-row import-ideas"><span><b>Import ideas from a file</b><small>Adds new ideas. Nothing is replaced</small></span><strong>＋</strong><input type="file" accept="application/json,.json" onChange={(event) => void choose(event)} /></label>
      <Preview state={state} signedIn={signedIn} backup={backup} confirm={confirm} close={close} />
    </>
  );
}

// Ideas by way of your own AI: a prompt to give it, and a box for its answer.
export function AiImport({ signedIn, backup, onClose, ...rest }: Props & { onClose: () => void }) {
  const { state, close, check, confirm } = useImport(rest, onClose);
  const [wish, setWish] = useState("");
  const [answer, setAnswer] = useState("");
  const [note, setNote] = useState("");
  const prompt = aiPrompt(wish);
  const copy = () => navigator.clipboard.writeText(prompt).then(() => setNote("Copied. Paste it in your AI if it is not filled in.")).catch(() => setNote("Open “See the prompt” and copy it there."));
  const paste = async () => { try { setAnswer(await navigator.clipboard.readText()); setNote(""); } catch { setNote("Hold the box and choose Paste."); } };
  const skill = () => {
    const url = URL.createObjectURL(new Blob([skillFile], { type: "text/markdown" })), link = document.createElement("a");
    link.href = url; link.download = "SKILL.md"; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  };
  return (
    <>
      <Popup title="Add ideas with AI" onClose={onClose} className="ai-pop">
        <section>
          <h3><i>1</i>Ask your own AI</h3>
          <label>What are you looking for, or paste links<textarea rows={3} value={wish} onChange={(event) => { setWish(event.target.value); setNote(""); }} placeholder={"https://www.instagram.com/…\nor: rainy day ideas near Utrecht"} /></label>
          <div className="ai-open">
            <a href={`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`} target="_blank" rel="noreferrer" onClick={() => void copy()}>Open ChatGPT</a>
            <a href={`https://claude.ai/new?q=${encodeURIComponent(prompt)}`} target="_blank" rel="noreferrer" onClick={() => void copy()}>Open Claude</a>
            <button type="button" onClick={() => void copy()}>Copy prompt</button>
          </div>
          <details><summary>See the prompt</summary><textarea readOnly rows={7} value={prompt} aria-label="The prompt" onFocus={(event) => event.currentTarget.select()} /></details>
        </section>
        <section>
          <h3><i>2</i>Paste its answer</h3>
          <label className="ai-answer"><span>The whole answer is fine</span><textarea rows={4} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Paste here" aria-label="The answer of the AI" /></label>
          <div className="ai-open"><button type="button" onClick={() => void paste()}>Paste</button><button type="button" className="primary" disabled={!answer.trim()} onClick={() => void check(() => parseAiIdeas(answer))}>Check the ideas</button></div>
        </section>
        {note && <p role="status">{note}</p>}
        <details className="ai-skill"><summary>Use it often? Give your AI the skill</summary><p>A skill is a small file that teaches an AI these rules once. Add it to Claude or Claude Code, or upload it to a ChatGPT project. After that you only send links and ask for SideQuest ideas.</p><button type="button" onClick={skill}>Download the skill</button></details>
        <p className="ai-privacy">Your AI sees what you type and the links you give it, nothing from SideQuest. You check every idea before it is added.</p>
        <div className="pop-actions"><button type="button" onClick={onClose}>Close</button></div>
      </Popup>
      <Preview state={state} signedIn={signedIn} backup={backup} confirm={confirm} close={close} />
    </>
  );
}
