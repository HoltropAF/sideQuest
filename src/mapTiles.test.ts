import { describe, expect, it } from "vitest";
import { tilesAround } from "./mapTiles";

describe("the still map", () => {
  it("picks the square that holds the point", () => {
    // Dam square in Amsterdam at zoom 14 is in square 8414, 5384.
    const [tile, ...rest] = tilesAround(52.3731, 4.8926, 14, 2, 2);
    expect(rest).toHaveLength(0);
    expect(tile.src).toMatch(/\/14\/8414\/5384\.png$/);
    expect(tile.left).toBeLessThanOrEqual(0);
    expect(tile.left).toBeGreaterThan(-256);
  });
  it("covers the whole width and height around the point", () => {
    const tiles = tilesAround(52.3731, 4.8926, 14, 480, 240);
    expect(Math.min(...tiles.map((tile) => tile.left))).toBeLessThanOrEqual(-240);
    expect(Math.max(...tiles.map((tile) => tile.left + 256))).toBeGreaterThanOrEqual(240);
    expect(Math.min(...tiles.map((tile) => tile.top))).toBeLessThanOrEqual(-120);
    expect(Math.max(...tiles.map((tile) => tile.top + 256))).toBeGreaterThanOrEqual(120);
  });
});
