import { useEffect, useState } from "react";
import { MapThumb, hasPlace } from "../components/MapThumb";
import { Scene } from "../components/Scene";
import { SearchField } from "../components/SearchField";
import { SelectBar } from "../components/SelectBar";
import { SwipeRow } from "../components/SwipeRow";
import { useTabSwipe } from "../components/useTabSwipe";
import { useLongPress } from "../components/useLongPress";
import { say } from "../fun/bus";
import { buzz } from "../fun/haptics";
import { Empty } from "../components/Empty";
import { ActiveFilters, FilterButton } from "../components/FilterPopup";
import { FilterSheet, WhatRows, WhereRows } from "../components/FilterSheet";
import { Segmented } from "../components/Choice";
import { flip, matches, nothingPicked, options } from "../filters";
import { builtInIds } from "../data/demo";
import { useExtras, setPriorities, setPriority } from "../extras";
import { emptyText, type EmptyKey } from "../fun/phrases";
import { type AppModel } from "../useApp";
import { Icon } from "../components/Icon";
import { visitPhotos, visitsTo } from "../visits";
import { type Item, type Kind, type ListTab, type SortMode } from "../types";

const tabs: Array<[ListTab, string]> = [["all", "All"], ["favourites", "Favourites"], ["done", "Done"], ["priority", "Priority"]];
const tabEmpty: Record<ListTab, EmptyKey> = { all: "nothingMatches", favourites: "noFavourites", done: "nothingDone", priority: "noPriority" };

export function Collection({ app }: { app: AppModel }) {
  const { setExamples, deleteIdea, deleteIdeas, setFavourites, activityItems, picked, categoryOrder, collectionLimits, foodItems, listTab, query, loggedVisits, photoUrl, saved, setArrangingFilters, setPicked, setCollectionLimits, setListTab, setQuery, setSelected, setSortMode, sortMode, tab, toggle, openIdeaForm, openLogForm } = app;
  const { cover, isPriority } = useExtras();
  const [filtering, setFiltering] = useState(false);
  // Holding a card starts selecting; null is the normal list.
  const [chosen, setChosen] = useState<string[] | null>(null);
  const pick = (id: string) => setChosen((current) => !current ? [id] : current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const hold = useLongPress((id) => { buzz("tap"); setChosen((current) => current?.includes(id) ? current : [...(current || []), id]); });
  useEffect(() => setChosen(null), [tab]);
  // Swiping sideways outside the cards moves between All, Favourites, Done and Priority.
  const swipe = useTabSwipe((by) => {
    const next = tabs[tabs.findIndex(([id]) => id === listTab) + by];
    if (next) { buzz("tap"); setListTab(next[0]); }
  }, ".item-card");
  const logVisit = (x: Item) => openLogForm(x);
  const doneIds = new Set(loggedVisits.map((visit) => visit.itemId));
  // The first photo of the newest visit that has one.
  const visitPhoto = (id: string) => visitsTo(loggedVisits, id).flatMap(visitPhotos).map(photoUrl).find(Boolean);
  const plainCard = (x: Item) => {
    const picture = (listTab === "done" && visitPhoto(x.id)) || cover(x.id) || x.photo;
    const marked = isPriority(x.id);
    return (
      <article className={`item-card ${x.recommended === false ? "avoid" : ""} ${chosen?.includes(x.id) ? "chosen" : ""}`} {...hold(x.id)}>
        <button className="card-main" onClick={() => (chosen ? pick(x.id) : setSelected(x))} aria-pressed={chosen ? chosen.includes(x.id) : undefined}>
          <span className={`item-icon ${x.kind}`} style={picture ? { backgroundImage: `url(${picture})` } : undefined}>{!picture && (hasPlace(x) ? <><Icon name={x.kind === "food" ? "food" : "explore"} /><MapThumb item={x} width={60} height={60} /></> : <Scene item={x} />)}</span>
          <span>
            <small>
              {[x.category, x.area].filter(Boolean).join(" · ")}
            </small>
            <strong>{x.name}</strong>
            <em>{x.note}</em>
          </span>
        </button>
        {chosen ? <span className="card-check" aria-hidden="true">{chosen.includes(x.id) ? "✓" : ""}</span> : <span className="card-actions">
          <button
            className={`flag ${marked ? "on" : ""}`}
            onClick={() => setPriority(x.id, !marked)}
            aria-pressed={marked}
            aria-label={marked ? `Remove ${x.name} from priority` : `Make ${x.name} a priority`}
            title={marked ? "Priority" : "Make priority"}
          >
            <Icon name="flag" size={18} />
          </button>
          <button
            className={`heart ${saved.includes(x.id) ? "on" : ""}`}
            onClick={() => toggle(x.id)}
            aria-label={saved.includes(x.id) ? `Remove ${x.name} from favourites` : `Add ${x.name} to favourites`}
            title={saved.includes(x.id) ? "Favourited" : "Add to favourites"}
          >
            {saved.includes(x.id) ? "♥" : "♡"}
          </button>
        </span>}
      </article>
    );
  };
  // Swiping right logs a visit, or another one. Your own ideas can be swiped away to the left; the
  // built-in ones stay. While selecting, cards do not swipe.
  const card = (x: Item) => chosen
    ? <div key={x.id}>{plainCard(x)}</div>
    : <SwipeRow key={x.id} right={doneIds.has(x.id) ? "✓ Log again" : undefined} onRight={() => logVisit(x)} onDelete={builtInIds.has(x.id) ? undefined : () => deleteIdea(x)}>{plainCard(x)}</SwipeRow>;
  const selectionBar = (items: Item[]) => {
    const ids = items.map((x) => x.id), own = items.filter((x) => !builtInIds.has(x.id));
    const allSaved = ids.length > 0 && ids.every((id) => saved.includes(id)), allFlagged = ids.length > 0 && ids.every(isPriority);
    const count = `${ids.length} ${ids.length === 1 ? "idea" : "ideas"}`;
    const done = (ok: boolean, text: string) => { if (ok) { setChosen(null); say(text); } };
    return (
      <SelectBar count={ids.length} label="Selected ideas" stop={() => setChosen(null)}>
        <button type="button" disabled={!ids.length} onClick={() => done(setFavourites(ids, !allSaved), allSaved ? `${count} removed from favourites` : `${count} added to favourites`)}><span aria-hidden="true">{allSaved ? "♥" : "♡"}</span><small>{allSaved ? "Unfavourite" : "Favourite"}</small></button>
        <button type="button" disabled={!ids.length} onClick={() => done(setPriorities(ids, !allFlagged), allFlagged ? `${count} no longer a priority` : `${count} marked as priority`)}><Icon name="flag" size={18} /><small>{allFlagged ? "Unflag" : "Priority"}</small></button>
        <button type="button" disabled={!own.length} title={own.length < ids.length ? "Starter ideas cannot be deleted" : undefined} onClick={async () => { if (await deleteIdeas(own)) setChosen(null); }}><Icon name="trash" size={18} /><small>{own.length && own.length < ids.length ? `Delete ${own.length}` : "Delete"}</small></button>
      </SelectBar>
    );
  };
  const clearFilters = () => { setPicked(nothingPicked); setSortMode("recommended"); };
  const collection = (kind: Kind) => {
    const base = kind === "food" ? foodItems : activityItems,
      inTab = (x: Item) => listTab === "all" || (listTab === "favourites" && saved.includes(x.id)) || (listTab === "done" && doneIds.has(x.id)) || (listTab === "priority" && isPriority(x.id)),
      searched = (x: Item) => inTab(x) && `${x.name} ${x.area} ${x.note}`.toLowerCase().includes(query.toLowerCase()),
      open = base.filter(searched),
      filtered = open.filter((x) => matches(x, picked)),
      shown = [...filtered].sort((a, b) => sortMode === "az" ? a.name.localeCompare(b.name) : sortMode === "za" ? b.name.localeCompare(a.name) : 0),
      displayed = shown.slice(0, collectionLimits[kind]),
      // A new person: nothing on this list at all.
      bare = !(kind === "food" ? foodItems : activityItems).length && !query,
      count = picked.what.length + picked.where.length + (sortMode !== "recommended" ? 1 : 0),
      sorts: Record<SortMode, string> = { recommended: "Recommended", az: "A–Z", za: "Z–A" },
      empty = emptyText(bare ? "nothingYet" : query || count || listTab === "all" ? "nothingMatches" : tabEmpty[listTab]);
    return (
      <section className="page collection-page" {...swipe}>
        <header className="collection-head">
          <div>
            <span className="eyebrow">Your collection</span>
            <h1>{kind === "food" ? "Food & drink" : "Activities"}</h1>
            <p>
              {kind === "food"
                ? "Places to eat, drink and remember."
                : "Things to do, including cooking classes."}
            </p>
          </div>
          <button className="round-add" onClick={() => openIdeaForm(kind)} aria-label={`Add ${kind === "food" ? "food place" : "activity"}`}><Icon name="plus" /></button>
        </header>
        <div className="search-row">
          <SearchField value={query} onChange={setQuery} label={`Search ${kind === "food" ? "places" : "activities"}`} />
          <FilterButton count={count} onClick={() => setFiltering(true)} />
        </div>
        <ActiveFilters chips={[...picked.what.map((value) => ({ label: value, clear: () => setPicked({ ...picked, what: flip(picked.what, value) }) })), ...picked.where.map((value) => ({ label: value, clear: () => setPicked({ ...picked, where: flip(picked.where, value) }) })), ...(sortMode !== "recommended" ? [{ label: sorts[sortMode], clear: () => setSortMode("recommended") }] : [])]} clearAll={clearFilters} />
        <div className="list-tabs" role="tablist" aria-label="Show">
          {tabs.map(([id, label]) => <button type="button" role="tab" aria-selected={listTab === id} className={listTab === id ? "active" : ""} key={id} onClick={() => setListTab(id)}>{label}</button>)}
        </div>
        <div className="result-row">
          <span>{shown.length} {kind === "food" ? (shown.length === 1 ? "place" : "places") : shown.length === 1 ? "idea" : "ideas"}</span>
          {shown.length > 0 && <button type="button" className="select-toggle" onClick={() => setChosen(chosen ? null : [])}>{chosen ? "Cancel" : "Select"}</button>}
        </div>
        <div className="item-list">{displayed.map(card)}</div>
        {!shown.length && <Empty art="search" title={empty[0]} text={empty[1]} />}
        {bare && <button type="button" className="load-more" onClick={() => setExamples(true)} aria-haspopup="dialog">Choose from example ideas</button>}
        {displayed.length < shown.length && <button className="load-more" onClick={() => setCollectionLimits((current) => ({ ...current, [kind]: current[kind] + 20 }))}>Show 20 more</button>}
        {chosen && selectionBar(base.filter((x) => chosen.includes(x.id)))}
        {filtering && (
          <FilterSheet onClose={() => setFiltering(false)} clear={clearFilters} canClear={count > 0} result={`Show ${shown.length} ${kind === "food" ? (shown.length === 1 ? "place" : "places") : shown.length === 1 ? "idea" : "ideas"}`} tabs={[
            { id: "what", label: "What", count: picked.what.length, content: <><WhatRows rows={options(open, picked, "what", categoryOrder[kind])} picked={picked} kindOf={() => kind} onChange={setPicked} /><button type="button" className="filter-link" onClick={() => setArrangingFilters(kind)}>Choose which come first</button></> },
            { id: "where", label: "Where", count: picked.where.length, content: <WhereRows rows={options(open, picked, "where")} picked={picked} onChange={setPicked} /> },
            { id: "sort", label: "Sort", count: sortMode === "recommended" ? 0 : 1, content: <Segmented label="Sort" value={sortMode} onChange={setSortMode} options={[{ value: "recommended", label: "For you" }, { value: "az", label: "A–Z" }, { value: "za", label: "Z–A" }]} /> },
          ]} />
        )}
      </section>
    );
  };
  return (
    <>
      {tab === "activity" && collection("activity")}
      {tab === "food" && collection("food")}
    </>
  );
}
