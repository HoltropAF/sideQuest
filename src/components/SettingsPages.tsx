import { useEffect, useRef, useState, type ReactNode } from "react";
import { buzz } from "../fun/haptics";
import { read, write } from "../storage";
import { SearchField } from "./SearchField";
import { useTabSwipe } from "./useTabSwipe";

// The ids are the stored ones; the names follow MyRecipes and SetTracker.
const settingsPages = [["general", "General"], ["account", "Profile"], ["look", "Look"], ["adding", "Ideas"], ["data", "Data"]] as const;
type SettingsPageId = (typeof settingsPages)[number][0];

// What search can find. The list is read from the settings as they are drawn,
// so it cannot fall behind them.
const FINDABLE = ".settings-row, .settings-choice, .fold, .sync-help, .privacy-note";
type Found = { label: string; page: SettingsPageId; element: HTMLElement };

function findIn(root: HTMLElement, query: string): Found[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return [];
  return [...root.querySelectorAll<HTMLElement>(FINDABLE)].flatMap((element) => {
    const heading = element.closest("section")?.querySelector("h2")?.textContent || "";
    const label = element.querySelector("b, summary")?.textContent || heading;
    // A switch inside a folded row is found by its own name; the row itself by its title.
    const page = element.closest<HTMLElement>("[data-page]")?.dataset.page as SettingsPageId | undefined;
    return page && `${heading} ${element.textContent}`.toLowerCase().includes(wanted) ? [{ label, page, element }] : [];
  });
}

// `lead` is drawn first on the General tab, above the search, which lives there too.
export function SettingsPages({ pages, lead }: { pages: Record<SettingsPageId, ReactNode>; lead?: ReactNode }) {
  const [page, setPage] = useState<SettingsPageId>(() => {
    const stored = read<string>("sq-settings-page", "general");
    return settingsPages.some(([id]) => id === stored) ? (stored as SettingsPageId) : "general";
  });
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Found[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const goTo = useRef<HTMLElement | null>(null);

  useEffect(() => setFound(root.current ? findIn(root.current, query) : []), [query]);
  useEffect(() => {
    const element = goTo.current;
    if (!element) return;
    goTo.current = null;
    // A setting inside a folded row: open the row first.
    const fold = element.closest("details");
    if (fold) fold.open = true;
    element.scrollIntoView({ block: "center" });
    (element.matches("button, summary") ? element : element.querySelector<HTMLElement>("select, button, summary, input"))?.focus({ preventScroll: true });
  });

  const open = (id: SettingsPageId) => {
    setPage(id);
    write({ "sq-settings-page": id });
  };
  const swipe = useTabSwipe((by) => {
    const next = settingsPages[settingsPages.findIndex(([id]) => id === page) + by];
    if (next) { buzz("tap"); open(next[0]); }
  });
  const arrows = (key: string) => {
    const at = settingsPages.findIndex(([id]) => id === page);
    const step = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = settingsPages[(at + step + settingsPages.length) % settingsPages.length][0];
    open(next);
    document.getElementById(`settings-tab-${next}`)?.focus();
  };

  const search = (
    <>
      <SearchField className="settings-search" value={query} onChange={setQuery} label="Search settings" />
      {query.trim() && (
        <ul className="settings-results" aria-label="Matching settings">
          {found.map((result, index) => <li key={index}><button type="button" onClick={() => { goTo.current = result.element; open(result.page); setQuery(""); }}><b>{result.label}</b><small>{settingsPages.find(([id]) => id === result.page)![1]}</small></button></li>)}
          {!found.length && <li className="settings-empty">No setting matches. Try another word.</li>}
        </ul>
      )}
    </>
  );

  return (
    <div className="settings-pages" ref={root} {...swipe}>
      <div className="settings-tabs" role="tablist" aria-label="Settings pages" onKeyDown={(event) => arrows(event.key)}>
        {settingsPages.map(([id, label]) => <button type="button" role="tab" id={`settings-tab-${id}`} aria-selected={page === id} aria-controls={`settings-page-${id}`} tabIndex={page === id ? 0 : -1} key={id} onClick={() => open(id)}>{label}</button>)}
      </div>
      {settingsPages.map(([id]) => <div role="tabpanel" id={`settings-page-${id}`} aria-labelledby={`settings-tab-${id}`} data-page={id} hidden={page !== id} key={id}>{id === "general" && <>{lead}{search}</>}{pages[id]}</div>)}
    </div>
  );
}
