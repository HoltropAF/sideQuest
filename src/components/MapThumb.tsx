// Stands in for a photo: the streets around an idea, with a pin, or its town without one.
// It lies over the usual icon, so without a connection that icon simply shows.
import { itemLocations } from "../data/places";
import { tilesAround } from "../mapTiles";
import { type Item } from "../types";

export const hasPlace = (item: Item) => itemLocations(item).length > 0;

export function MapThumb({ item, width, height, credit = false }: { item: Item; width: number; height: number; credit?: boolean }) {
  const places = itemLocations(item);
  const exact = places.find((place) => place.kind === "exact"), place = exact || places[0];
  if (!place) return null;
  return (
    <i className="map-thumb" aria-hidden={credit ? undefined : true}>
      <i className="map-thumb-tiles">
        {tilesAround(place.latitude, place.longitude, exact ? 15 : 11, width, height).map((tile) => (
          <img key={tile.key} src={tile.src} alt="" loading="lazy" draggable={false} style={{ left: tile.left, top: tile.top }} onError={(event) => { event.currentTarget.hidden = true; }} />
        ))}
      </i>
      {exact && <i className={`map-thumb-pin ${item.kind}`} />}
      {credit && <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>}
    </i>
  );
}
