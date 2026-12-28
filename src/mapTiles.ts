// The street-map squares around a point, for a still map without the map library.
type Tile = { key: string; src: string; left: number; top: number };

const SIZE = 256;

// `width` and `height` are what has to be covered, with the point in the middle; `left`
// and `top` are measured from that point.
export function tilesAround(latitude: number, longitude: number, zoom: number, width: number, height: number): Tile[] {
  const count = 2 ** zoom, angle = (latitude * Math.PI) / 180;
  const x = ((longitude + 180) / 360) * count * SIZE;
  const y = ((1 - Math.asinh(Math.tan(angle)) / Math.PI) / 2) * count * SIZE;
  const tiles: Tile[] = [];
  for (let row = Math.floor((y - height / 2) / SIZE); row * SIZE < y + height / 2; row += 1) {
    if (row < 0 || row >= count) continue;
    for (let column = Math.floor((x - width / 2) / SIZE); column * SIZE < x + width / 2; column += 1) {
      const wrapped = ((column % count) + count) % count;
      tiles.push({ key: `${zoom}/${column}/${row}`, src: `https://tile.openstreetmap.org/${zoom}/${wrapped}/${row}.png`, left: Math.round(column * SIZE - x), top: Math.round(row * SIZE - y) });
    }
  }
  return tiles;
}
