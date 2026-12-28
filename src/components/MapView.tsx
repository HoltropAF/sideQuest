import { Dialog } from "./Dialog";
import { Segmented } from "./Choice";
import { FilterSheet, TickRow, WhatRows, WhereRows } from "./FilterSheet";
import { matches, nothingPicked, options, type Picked } from "../filters";
import { spotsOf } from "../homePlace";
import { Icon } from "./Icon";
import { type Item, type ItemLocation, type Kind } from "../types";
import L from "leaflet";
import { itemLocations } from "../data/places";
import { useEffect, useRef, useState, type ReactNode } from "react";
import "leaflet/dist/leaflet.css";
import { read, write } from "../storage";
import { motionOn } from "../fun/prefs";

// `focus` is the idea Home is suggesting: the map moves to it and gives it a large pin.
// `header` is drawn above the search and the legend, in one card at the top of the
// map. `footer` is a second card at the bottom.
// `top` and `bottom` say how much of the map's height Home covers, so pins stay in the free part.
export function MapView({ items, favoriteItemIds, loggedItemIds, open, focus, top = 0, bottom = 0, header, footer, onLook, wears = "", treasure, treasureSide = 0, start, home = null }: { items: Item[]; favoriteItemIds: string[]; loggedItemIds: string[]; open: (x: Item) => void; focus?: Item; top?: number; bottom?: number; header?: ReactNode; footer?: ReactNode; onLook?: (latitude: number, longitude: number) => void; wears?: string; treasure?: () => void; treasureSide?: number; home?: ItemLocation | null; start?: { latitude: number; longitude: number } | null }) {
  const mapElement = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const markerLayer = useRef<L.LayerGroup | null>(null);
  const [mapQuery, setMapQuery] = useState("");
  const [mapFilter, setMapFilter] = useState<Kind | "all">("all");
  const [mapPicked, setMapPicked] = useState<Picked>(nothingPicked);
  const [mapFavoritesOnly, setMapFavoritesOnly] = useState(false);
  const [mapLoggedOnly, setMapLoggedOnly] = useState(false);
  const [mapLocationType, setMapLocationType] = useState<"all" | "exact" | "city">("all");
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [cityGroup, setCityGroup] = useState<{ city: string; items: Item[] } | null>(null);
  const openItem = useRef(open);
  openItem.current = open;
  const look = useRef(onLook);
  look.current = onLook;
  // Whether the map has been put on a suggestion before.
  const placed = useRef(false);
  const lastPin = useRef<{ id: string; latitude: number; longitude: number } | null>(null);
  const treasureFound = useRef(treasure);
  treasureFound.current = treasure;

  const loggedIds = new Set(loggedItemIds);
  const normalizedQuery = mapQuery.trim().toLowerCase();
  // What the search, the kind and the ticks under Show leave; What and Where narrow it further.
  const openItems = items.filter((item) => {
    const matchesFilter = mapFilter === "all" || mapFilter === item.kind;
    const searchable = [item.name, item.category, item.area, item.note, item.tags, ...itemLocations(item).flatMap((location) => [location.label, location.address, location.city])].join(" ").toLowerCase();
    const matchesLocation = mapLocationType === "all" || itemLocations(item).some((location) => location.kind === mapLocationType);
    return matchesFilter && matchesLocation && (!mapFavoritesOnly || favoriteItemIds.includes(item.id)) && (!mapLoggedOnly || loggedIds.has(item.id)) && (!normalizedQuery || searchable.includes(normalizedQuery));
  });
  const filteredItems = openItems.filter((item) => matches(item, mapPicked));
  const filteredLocations = filteredItems.flatMap(itemLocations);
  const searching = Boolean(normalizedQuery) || mapFilter !== "all" || mapPicked.what.length > 0 || mapPicked.where.length > 0 || mapFavoritesOnly || mapLoggedOnly || mapLocationType !== "all";
  const shown = items.map((item) => item.id).join(",");

  useEffect(() => {
    if (!mapElement.current || mapInstance.current) return;
    const map = L.map(mapElement.current, { attributionControl: false, zoomControl: false, minZoom: 5, maxZoom: 19 }).setView([52.2, 5.3], 7);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);
    map.on("dragend", () => { const middle = map.getCenter(); look.current?.(middle.lat, middle.lng); });
    mapInstance.current = map;
    markerLayer.current = L.layerGroup().addTo(map);
    // The map fills the space above the bottom bar, so it follows its size.
    const watch = new ResizeObserver(() => map.invalidateSize());
    watch.observe(mapElement.current);
    return () => {
      watch.disconnect();
      map.remove();
      mapInstance.current = null;
      markerLayer.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstance.current;
    const layer = markerLayer.current;
    if (!map || !layer) return;
    layer.clearLayers();
    // Pins earned since the map was last seen pop in. A first visit to the map pops nothing.
    const seenPins = read<string[] | null>("sq-pins-seen", null);
    const fresh = new Set(seenPins && motionOn() ? loggedItemIds.filter((id) => !seenPins.includes(id)) : []);
    const points: L.LatLngExpression[] = [];
    const generalCities = new Map<string, ItemLocation>();
    // The green of the chosen colour, as the legend shows it.
    const green = getComputedStyle(document.documentElement).getPropertyValue("--bg-173f2c").trim() || "#173f2c";
    filteredItems.forEach((item) => {
      itemLocations(item).forEach((location) => {
        const point: L.LatLngExpression = [location.latitude, location.longitude];
        const isCity = location.kind === "city";
        if (isCity) {
          generalCities.set(location.city, location);
          return;
        }
        points.push(point);
        const color = item.kind === "food" ? "#d95f2d" : green;
        const marker = loggedIds.has(item.id)
          ? L.marker(point, { icon: L.divIcon({ className: `logged-place-marker${fresh.has(item.id) ? " unlock" : ""}`, html: `<span style="--logged-color:${color}"><b>✓</b></span>`, iconSize: [24, 24], iconAnchor: [12, 12] }) })
          : L.circleMarker(point, { radius: 8, color: "#ffffff", weight: 3, fillColor: color, fillOpacity: 1 });
        marker.bindTooltip(`${item.name} · ${location.label}`, { direction: "top", offset: [0, -7] });
        marker.on("click", () => openItem.current(item));
        marker.addTo(layer);
      });
    });
    generalCities.forEach((location, city) => {
      const point: L.LatLngExpression = [location.latitude, location.longitude];
      points.push(point);
      const cityItems = filteredItems.filter((item) => itemLocations(item).some((candidate) => candidate.city === city));
      const loggedCount = cityItems.filter((item) => loggedIds.has(item.id)).length;
      const marker = L.marker(point, { icon: L.divIcon({ className: `city-star-marker${loggedCount ? " has-logged" : ""}`, html: `<span>★${loggedCount ? `<i><b>✓</b></i>` : ""}</span>`, iconSize: [24, 24], iconAnchor: [12, 12] }) });
      marker.bindTooltip(`${city} · ${cityItems.length} SideQuests`, { direction: "top", offset: [0, -7] });
      marker.on("click", () => setCityGroup({ city, items: cityItems }));
      marker.addTo(layer);
    });
    const room = { paddingTopLeft: [28, top + 28] as L.PointTuple, paddingBottomRight: [28, bottom + 28] as L.PointTuple, animate: motionOn() };
    // Nothing searched or filtered: show the suggested idea. Otherwise show what was found.
    // An idea with only a town is shown at that town, a little further out, and something
    // you do at home at your home, if you set it. One without
    // any place leaves the map where it is.
    const spots = focus && !searching ? spotsOf(focus, home) : [];
    const exactSpots = spots.filter((location) => location.kind === "exact");
    const here = exactSpots.length ? exactSpots : spots;
    here.forEach((location) => {
      const pin = L.marker([location.latitude, location.longitude], { zIndexOffset: 1000, icon: L.divIcon({ className: "home-street-pin", html: `<span class="${focus!.kind}"><b>${focus!.icon || ""}</b></span>${wears ? `<i class="pin-wears">${wears}</i>` : ""}`, iconSize: [48, 48], iconAnchor: [24, 50] }) });
      pin.on("click", () => openItem.current(focus!));
      pin.addTo(layer);
    });
    // The treasure lies a short walk from the suggestion, inside the view.
    const dig = treasureFound.current;
    if (dig && exactSpots.length) {
      const turn = treasureSide * 2 * Math.PI;
      const x = L.marker([here[0].latitude + 0.0042 * Math.sin(turn), here[0].longitude + 0.0075 * Math.cos(turn)], { zIndexOffset: 900, icon: L.divIcon({ className: "home-treasure", html: "<span>✕</span>", iconSize: [34, 34], iconAnchor: [17, 17] }) });
      x.on("click", () => treasureFound.current?.());
      x.addTo(layer);
    }
    if (here.length) {
const target = L.latLngBounds(here.map((location) => [location.latitude, location.longitude] as L.LatLngTuple));
      const view = { ...room, maxZoom: exactSpots.length ? 14 : 12 };
      const from = lastPin.current, to = here[0];
      // The dice: a dotted trail from the last idea, and the map travels along it.
      if (from && from.id !== focus!.id && motionOn() && (Math.abs(from.latitude - to.latitude) > 0.0005 || Math.abs(from.longitude - to.longitude) > 0.0005)) {
        const trail = L.polyline([[from.latitude, from.longitude], [to.latitude, to.longitude]], { color: "#d95f2d", weight: 4, dashArray: "1 10", lineCap: "round", interactive: false, className: "home-trail" }).addTo(layer);
        window.setTimeout(() => trail.remove(), 2600);
        map.flyToBounds(target, { ...view, duration: 1 });
      } else map.fitBounds(target, view);
      lastPin.current = { id: focus!.id, latitude: to.latitude, longitude: to.longitude };
      placed.current = true;
    } else if (focus && !searching) {
      // No place: stay on the last one, or start near you rather than on the whole country.
      if (!placed.current) map.setView(start ? [start.latitude, start.longitude] : [52.3676, 4.9041], start ? 12 : 11);
    } else if (points.length) {
      map.fitBounds(L.latLngBounds(points), { ...room, maxZoom: 13 });
    } else {
      // Nothing to show yet: where you are, or Amsterdam.
      map.setView(start ? [start.latitude, start.longitude] : [52.3676, 4.9041], start ? 12 : 11);
    }
    write({ "sq-pins-seen": loggedItemIds });
    // Redrawn when what is shown changes, not on every render: a redraw moves the map.
  }, [shown, loggedItemIds.join(","), favoriteItemIds.join(","), mapQuery, mapFilter, JSON.stringify(mapPicked), mapFavoritesOnly, mapLoggedOnly, mapLocationType, focus?.id, top, bottom, wears, Boolean(treasure), treasureSide, start?.latitude, start?.longitude, home?.latitude, home?.longitude]);

  const exact = filteredLocations.filter((location) => location.kind === "exact").length;
  const general = new Set(filteredLocations.filter((location) => location.kind === "city").map((location) => location.city)).size;
  const activeFilterCount = Number(mapFilter !== "all") + mapPicked.what.length + mapPicked.where.length + Number(mapFavoritesOnly) + Number(mapLoggedOnly) + Number(mapLocationType !== "all");
  return (
    <div className="real-map-shell">
      <div className="map-tools">
        {header}
        <div className="map-search-capsule"><Icon name="search" size={18}/><input value={mapQuery} onChange={(event) => { setMapQuery(event.target.value); setCityGroup(null); }} placeholder="Search your places" aria-label="Search the map" />{mapQuery && <button className="map-search-clear" type="button" onClick={() => { setMapQuery(""); setCityGroup(null); }} aria-label="Clear map search"><Icon name="close" size={18} /></button>}<button className="map-filter-trigger" type="button" onClick={() => setFilterSheetOpen(true)} aria-label={`Map filters${activeFilterCount ? `, ${activeFilterCount} active` : ""}`}><Icon name="sliders" size={17}/>{activeFilterCount > 0 && <span>{activeFilterCount}</span>}</button></div>
        <div className="map-key"><span><i className="activity" />Activities</span><span><i className="food" />Food</span><span><b className="logged-key"><span>✓</span></b>Logged</span><span><b className="star-key">★</b>City</span></div>
      </div>
      {footer && <div className="map-top">{footer}</div>}
      <a className="map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
      <div className="map-frame">
        <div ref={mapElement} className="leaflet-map" aria-label="Interactive map of SideQuest locations" />
        <p className="map-count" title="Items without a location are hidden">{exact} places{general ? ` · ${general} city marker${general === 1 ? "" : "s"}` : ""}</p>
      </div>
      {filterSheetOpen && <FilterSheet onClose={() => { setFilterSheetOpen(false); setCityGroup(null); }} canClear={activeFilterCount > 0} clear={() => { setMapFilter("all"); setMapPicked(nothingPicked); setMapFavoritesOnly(false); setMapLoggedOnly(false); setMapLocationType("all"); }} result={`Show ${filteredItems.length} ${filteredItems.length === 1 ? "idea" : "ideas"}`} tabs={[
        { id: "what", label: "What", count: mapPicked.what.length + Number(mapFilter !== "all"), content: <><Segmented label="Show" value={mapFilter} onChange={setMapFilter} options={[{ value: "all", label: "All" }, { value: "activity", label: "Activities" }, { value: "food", label: "Food" }]} /><WhatRows rows={options(openItems, mapPicked, "what")} picked={mapPicked} kindOf={(category) => items.find((item) => item.category === category)?.kind || "activity"} onChange={setMapPicked} /></> },
        { id: "where", label: "Where", count: mapPicked.where.length, content: <WhereRows rows={options(openItems, mapPicked, "where")} picked={mapPicked} onChange={setMapPicked} /> },
        { id: "show", label: "Show", count: Number(mapFavoritesOnly) + Number(mapLoggedOnly) + Number(mapLocationType !== "all"), content: <><Segmented label="Location type" value={mapLocationType} onChange={setMapLocationType} options={[{ value: "all", label: "All" }, { value: "exact", label: "Addresses" }, { value: "city", label: "Towns" }]} /><TickRow label="Favourites only" checked={mapFavoritesOnly} icon={<Icon name="saved" size={21} />} onChange={() => setMapFavoritesOnly(!mapFavoritesOnly)} /><TickRow label="Done only" checked={mapLoggedOnly} icon={<Icon name="check" size={21} />} onChange={() => setMapLoggedOnly(!mapLoggedOnly)} /></> },
      ]} />}
      {cityGroup && <div className="city-group-backdrop" onClick={() => setCityGroup(null)}><Dialog className="city-group" onClose={() => setCityGroup(null)} aria-label={cityGroup.city}><button className="city-group-close" onClick={() => setCityGroup(null)} aria-label="Close city list"><Icon name="close" size={18} /></button><span className="eyebrow">GENERAL CITY MARKER</span><h2>{cityGroup.city}</h2><p>{cityGroup.items.length} SideQuests in this city</p><div>{cityGroup.items.map((item) => <button className={`city-group-item${loggedIds.has(item.id) ? " is-logged" : ""}`} key={item.id} onClick={() => { setCityGroup(null); openItem.current(item); }}><span className={item.kind}>{item.kind === "food" ? <Icon name="food" size={19} /> : <Icon name="explore" size={19} />}</span><b>{item.name}</b><small>{item.category}{loggedIds.has(item.id) ? " · Logged" : ""}</small>{loggedIds.has(item.id) && <i className="city-logged-shape" aria-label="Logged"><span>✓</span></i>}<strong>›</strong></button>)}</div></Dialog></div>}
    </div>
  );
}
