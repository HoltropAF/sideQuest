import { type AppModel } from "../useApp";
import { Empty } from "../components/Empty";
import { GroupIcon, Icon } from "../components/Icon";
import { ActiveFilters, FilterButton } from "../components/FilterPopup";
import { FilterSheet, WhatRows, WhereRows } from "../components/FilterSheet";
import { flip, nothingPicked, options, type Picked } from "../filters";
import { Popup } from "../components/Popup";
import { emptyText } from "../fun/phrases";
import { useEffect, useState } from "react";
import { SearchField } from "../components/SearchField";
import { SelectBar } from "../components/SelectBar";
import { SwipeRow } from "../components/SwipeRow";
import { useLongPress } from "../components/useLongPress";
import { useTabSwipe } from "../components/useTabSwipe";
import { say } from "../fun/bus";
import { buzz } from "../fun/haptics";
import { shortDate, visitPhotos } from "../visits";
import { Segmented } from "../components/Choice";
import { read, write } from "../storage";
import { Badges } from "./Badges";
import { type Item, type LoggedView, type SortMode, type Visit } from "../types";

export function Logged({ app }: { app: AppModel }) {
  const { compactLogs, deleteVisit, deleteVisits, editLog, saved, setFavourites, favoritesOnly, filteredLoggedVisits, findItem, logPhotoIndexes, loggedDeckIndex, loggedFilter, loggedPicked, loggedQuery, loggedView, loggedVisits, orderedLoggedVisits, photoUrl, setCompactLogs, setFavoritesOnly, setLogPhotoIndexes, setLoggedDeckIndex, setLoggedFilter, setLoggedPicked, setLoggedQuery, setSelected, setSortMode, sortMode, tab } = app;
  const [filtering, setFiltering] = useState(false);
  const [part, setPart] = useState<"visits" | "badges">(() => (read<string>("sq-memories-part", "visits") === "badges" ? "badges" : "visits"));
  const [menu, setMenu] = useState<Visit | null>(null);
  // Holding a memory starts selecting, as in the lists; null is the normal page. While
  // selecting, every view is the plain list, where the rows can be ticked.
  const [chosen, setChosen] = useState<string[] | null>(null);
  const pick = (id: string) => setChosen((current) => !current ? [id] : current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const hold = useLongPress((id) => { buzz("tap"); setChosen((current) => current?.includes(id) ? current : [...(current || []), id]); });
  useEffect(() => setChosen(null), [tab, part]);
  const showPart = (next: "visits" | "badges") => { setPart(next); write({ "sq-memories-part": next }); };
  const showFavourites = (on: boolean) => { setFavoritesOnly(on); setLoggedDeckIndex(0); };
  // Swiping goes along All, Favourites and Badges.
  const swipe = useTabSwipe((by) => {
    if (chosen) return;
    const at = (part === "badges" ? 2 : favoritesOnly ? 1 : 0) + by;
    if (at < 0 || at > 2) return;
    buzz("tap");
    if (at < 2) showFavourites(at === 1);
    if ((at === 2) !== (part === "badges")) showPart(at === 2 ? "badges" : "visits");
  }, ".quiet-row, .memory-entry");
  const pickLogged = (next: Picked) => { setLoggedPicked(next); setLoggedDeckIndex(0); };
  const reset = () => { setLoggedFilter("all"); setLoggedPicked(nothingPicked); setSortMode("recommended"); setLoggedDeckIndex(0); };
  const filterLabel = loggedFilter === "activity" ? "Activities" : "Food";
  const sorts: Record<SortMode, string> = { recommended: "Newest first", az: "A–Z", za: "Z–A" };
  const filterCount = (loggedFilter !== "all" ? 1 : 0) + loggedPicked.what.length + loggedPicked.where.length + (sortMode !== "recommended" ? 1 : 0);
  // One entry per visit, so the numbers count memories.
  const doneItems = loggedVisits.map((visit) => findItem(visit.itemId)).filter((item): item is Item => Boolean(item) && (loggedFilter === "all" || item?.kind === loggedFilter));
  const none = emptyText("logEmpty"), noMatch = emptyText(favoritesOnly && !filterCount && !loggedQuery ? "noFavourites" : "logNoMatch");
  const swipes = (visit: Visit, row: React.ReactNode) => <SwipeRow key={visit.id} right="✎ Edit" onRight={() => editLog(visit)} onDelete={() => deleteVisit(visit)}>{row}</SwipeRow>;
  const quietRow = (visit: Visit) => {
    const item = findItem(visit.itemId);
    const photo = visitPhotos(visit).map(photoUrl).find((value): value is string => Boolean(value));
    const ticked = chosen?.includes(visit.id);
    const row = <div className={`quiet-row ${ticked ? "chosen" : ""}`} {...hold(visit.id)}>
      <button type="button" className="quiet-main" aria-pressed={chosen ? ticked : undefined} onClick={() => (chosen ? pick(visit.id) : item ? setSelected(item) : editLog(visit))}>
        <span className={`quiet-thumb ${item?.kind || "activity"}`} style={photo ? { backgroundImage: `url(${photo})` } : undefined}>{!photo && <GroupIcon item={item} size={20} />}</span>
        <span className="quiet-text"><strong>{item?.name || "SideQuest"}</strong><small>{shortDate(visit.date)}{item?.area ? ` · ${item.area}` : ""}{visit.rating ? ` · ${visit.rating}/5` : ""}</small>{visit.note && <em>{visit.note}</em>}</span>
      </button>
      {chosen ? <span className="card-check" aria-hidden="true">{ticked ? "✓" : ""}</span> : <button type="button" className="quiet-more" onClick={() => setMenu(visit)} aria-label={`More for ${item?.name || "this memory"}`} aria-haspopup="dialog"><Icon name="more" size={20} /></button>}
    </div>;
    return <li key={visit.id}>{chosen ? row : swipes(visit, row)}</li>;
  };
  const quietList = () => {
    const months = sortMode === "recommended";
    const groups = new Map<string, Visit[]>();
    orderedLoggedVisits.forEach((visit) => { const key = !months ? "" : visit.date ? new Date(`${visit.date}T12:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "Undated"; groups.set(key, [...(groups.get(key) || []), visit]); });
    return <div className="quiet-list">{[...groups].map(([label, rows]) => <section key={label}>{label && <h2>{label}</h2>}<ul>{rows.map(quietRow)}</ul></section>)}</div>;
  };
  const loggedEntry = (visit: Visit, variant: LoggedView = "feed") => {
    const item = findItem(visit.itemId);
    const photos = visitPhotos(visit).map(photoUrl).filter((value): value is string => Boolean(value));
    const photoIndex = Math.min(logPhotoIndexes[visit.id] || 0, Math.max(photos.length - 1, 0));
    return <article className={`memory-entry ${variant}`} key={visit.id} {...hold(visit.id)}>
      <header className="memory-entry-head"><span className={`memory-group ${item?.kind || "activity"}`}><GroupIcon item={item} /></span><div><strong>{item?.name || "SideQuest"}</strong><small>{shortDate(visit.date)}{item?.area ? ` · ${item.area}` : ""}</small></div><button onClick={() => editLog(visit)}>Edit</button></header>
      {photos.length ? <div className="memory-carousel"><img src={photos[photoIndex]} alt={`${item?.name || "SideQuest"} memory ${photoIndex + 1}`} />{photos.length > 1 && <><button className="previous" onClick={() => setLogPhotoIndexes((current) => ({ ...current, [visit.id]: (photoIndex - 1 + photos.length) % photos.length }))} aria-label="Previous photo">‹</button><button className="next" onClick={() => setLogPhotoIndexes((current) => ({ ...current, [visit.id]: (photoIndex + 1) % photos.length }))} aria-label="Next photo">›</button><div className="memory-dots">{photos.map((_, index) => <i className={index === photoIndex ? "active" : ""} key={index} />)}</div></>}</div> : <div className="memory-placeholder"><span><GroupIcon item={item} size={48} /></span><small>{item?.category || "Activity"}</small></div>}
      <div className="memory-copy">{visit.note && <p>{visit.note}</p>}<small>{visit.rating ? `${visit.rating}/5` : "Not rated"}{visit.wouldAgain ? ` · ${visit.wouldAgain === "yes" ? "Would go again" : visit.wouldAgain === "maybe" ? "Maybe again" : "Would not repeat"}` : ""}</small></div>
    </article>;
  };
  return (
    <>
      {tab === "saved" && (
        <section className="page memories-page" {...swipe}>
          <header className="collection-head page-heading">
            <div><span className="eyebrow">What you have done</span><h1>Memories</h1><p>{part === "badges" ? "Little trophies for your side quests. They unlock as you go and add up to your level." : "Activities and food places you have done, with your notes and photos."}</p></div>
          </header>
          <Segmented className="memories-switch" label="Memories" value={part} onChange={showPart} options={[{ value: "visits", label: "Visits" }, { value: "badges", label: "Badges" }]} />
          {part === "badges" ? <Badges app={app} /> : <>
          <div className="search-row"><SearchField value={loggedQuery} onChange={(value) => { setLoggedQuery(value); setLoggedDeckIndex(0); }} label="Search your memories" /><FilterButton count={filterCount} onClick={() => setFiltering(true)} /></div>
          <ActiveFilters chips={[...(loggedFilter !== "all" ? [{ label: filterLabel, clear: () => { setLoggedFilter("all"); setLoggedDeckIndex(0); } }] : []), ...loggedPicked.what.map((value) => ({ label: value, clear: () => pickLogged({ ...loggedPicked, what: flip(loggedPicked.what, value) }) })), ...loggedPicked.where.map((value) => ({ label: value, clear: () => pickLogged({ ...loggedPicked, where: flip(loggedPicked.where, value) }) })), ...(sortMode !== "recommended" ? [{ label: sorts[sortMode], clear: () => setSortMode("recommended") }] : [])]} clearAll={reset} />
          <div className="list-tabs" role="tablist" aria-label="Show">
            {[["All", false], ["Favourites", true]].map(([label, on]) => <button type="button" role="tab" aria-selected={favoritesOnly === on} className={favoritesOnly === on ? "active" : ""} key={String(label)} onClick={() => showFavourites(Boolean(on))}>{label}</button>)}
          </div>
          <div className="result-row">
            <span>{filteredLoggedVisits.length} {filteredLoggedVisits.length === 1 ? "memory" : "memories"}</span>
            {loggedView !== "list" && !chosen && <label className="compact-toggle"><input type="checkbox" checked={compactLogs} onChange={(event) => setCompactLogs(event.target.checked)} /> Compact view</label>}
            {filteredLoggedVisits.length > 0 && <button type="button" className="select-toggle" onClick={() => setChosen(chosen ? null : [])}>{chosen ? "Cancel" : "Select"}</button>}
          </div>
          <div className={`logged-experience ${chosen ? "list" : loggedView} ${compactLogs ? "compact" : ""}`}>
            {!loggedVisits.length && <Empty title={none[0]} text={none[1]} />}
            {loggedVisits.length > 0 && !filteredLoggedVisits.length && <Empty art="search" title={noMatch[0]} text={noMatch[1]} />}
            {filteredLoggedVisits.length > 0 && (chosen || loggedView === "list") && quietList()}
            {filteredLoggedVisits.length > 0 && !chosen && loggedView === "feed" && orderedLoggedVisits.map((visit) => swipes(visit, loggedEntry(visit, "feed")))}
            {filteredLoggedVisits.length > 0 && !chosen && loggedView === "timeline" && <div className="memory-timeline">{orderedLoggedVisits.map((visit) => loggedEntry(visit, "timeline"))}</div>}
            {filteredLoggedVisits.length > 0 && !chosen && loggedView === "scrapbook" && <div className="memory-scrapbook">{orderedLoggedVisits.map((visit) => loggedEntry(visit, "scrapbook"))}</div>}
            {filteredLoggedVisits.length > 0 && !chosen && loggedView === "chapters" && (() => {
              const chapters = new Map<string, Visit[]>();
              orderedLoggedVisits.forEach((visit) => { const key = visit.date ? new Date(`${visit.date}T12:00:00`).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "Undated"; chapters.set(key, [...(chapters.get(key) || []), visit]); });
              return <div className="memory-chapters">{[...chapters].map(([label, chapterVisits]) => <section key={label}><header><h2>{label}</h2><small>{chapterVisits.length} memories</small></header><div>{chapterVisits.map((visit) => loggedEntry(visit, "chapters"))}</div></section>)}</div>;
            })()}
            {filteredLoggedVisits.length > 0 && !chosen && loggedView === "deck" && (() => { const index = Math.min(loggedDeckIndex, orderedLoggedVisits.length - 1); return <div className="memory-deck"><div className="memory-deck-stack">{loggedEntry(orderedLoggedVisits[index], "deck")}</div><footer><button onClick={() => setLoggedDeckIndex((index - 1 + orderedLoggedVisits.length) % orderedLoggedVisits.length)}>Previous</button><span>{index + 1} of {orderedLoggedVisits.length}</span><button onClick={() => setLoggedDeckIndex((index + 1) % orderedLoggedVisits.length)}>Next</button></footer></div>; })()}
          </div>
          {chosen && (() => {
            const picks = loggedVisits.filter((visit) => chosen.includes(visit.id)), ids = [...new Set(picks.map((visit) => visit.itemId))];
            const allSaved = ids.length > 0 && ids.every((id) => saved.includes(id));
            return (
              <SelectBar count={picks.length} label="Selected memories" stop={() => setChosen(null)}>
                <button type="button" disabled={!picks.length} onClick={() => { if (setFavourites(ids, !allSaved)) { setChosen(null); say(`${ids.length} ${ids.length === 1 ? "idea" : "ideas"} ${allSaved ? "removed from" : "added to"} favourites`); } }}><span aria-hidden="true">{allSaved ? "♥" : "♡"}</span><small>{allSaved ? "Unfavourite" : "Favourite"}</small></button>
                <button type="button" disabled={!picks.length} onClick={async () => { if (await deleteVisits(picks)) setChosen(null); }}><Icon name="trash" size={18} /><small>Delete</small></button>
              </SelectBar>
            );
          })()}
          {filtering && (
            <FilterSheet onClose={() => setFiltering(false)} clear={reset} canClear={filterCount > 0} result={`Show ${filteredLoggedVisits.length} ${filteredLoggedVisits.length === 1 ? "memory" : "memories"}`} tabs={[
              { id: "what", label: "What", count: loggedPicked.what.length + (loggedFilter !== "all" ? 1 : 0), content: <><Segmented label="Show" value={loggedFilter} onChange={(value) => { setLoggedFilter(value); setLoggedDeckIndex(0); }} options={[{ value: "all", label: "All" }, { value: "activity", label: "Activities" }, { value: "food", label: "Food" }]} /><WhatRows rows={options(doneItems, loggedPicked, "what")} picked={loggedPicked} kindOf={(category) => doneItems.find((item) => item.category === category)?.kind || "activity"} onChange={pickLogged} /></> },
              { id: "where", label: "Where", count: loggedPicked.where.length, content: <WhereRows rows={options(doneItems, loggedPicked, "where")} picked={loggedPicked} onChange={pickLogged} /> },
              { id: "sort", label: "Sort", count: sortMode !== "recommended" ? 1 : 0, content: <Segmented label="Sort" value={sortMode} onChange={(value) => { setSortMode(value); setLoggedDeckIndex(0); }} options={[{ value: "recommended", label: "Newest" }, { value: "az", label: "A–Z" }, { value: "za", label: "Z–A" }]} /> },
            ]} />
          )}
          {menu && (
            <Popup title={findItem(menu.itemId)?.name || "This memory"} onClose={() => setMenu(null)} className="add-choice">
              <button type="button" onClick={() => { const visit = menu; setMenu(null); editLog(visit); }}><Icon name="check" size={18} /><span><b>Edit this memory</b><small>Date, note, rating and photos</small></span></button>
              {findItem(menu.itemId) && <button type="button" onClick={() => { const item = findItem(menu.itemId)!; setMenu(null); setSelected(item); }}><Icon name="explore" size={18} /><span><b>Open the idea</b><small>See it, favourite it or log another visit</small></span></button>}
            </Popup>
          )}
          </>}
        </section>
      )}
    </>
  );
}
