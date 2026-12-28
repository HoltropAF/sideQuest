// Which drawing stands for an idea that has no photo and no place. The name says most,
// in Dutch or English; then where it is, then its category.
import { type Item } from "./types";

export type SceneKind = "house" | "glass" | "brush" | "puzzle" | "waves" | "museum" | "mic" | "plate" | "mountain" | "wheel" | "flag";

const byName: Array<[RegExp, SceneKind]> = [
  [/puzz|escape|quiz|\bvr\b|game|spel|ping ?pong|\bcards?\b|kaart/i, "puzzle"],
  [/schilder|paint|pyrogra|houtbrand|keramiek|clay|klei|pottery|coaster|string|creati/i, "brush"],
  [/cocktail|proever|tasting|\bbier|beer|wijn|wine|whisk|likeur|limoncel/i, "glass"],
  [/strand|beach|surf|boarden|vaart|\bboat|\bboot|zwem|swim/i, "waves"],
  [/museum|expo|gallery|galerie/i, "museum"],
  [/musical|karaoke|theater|theatre|concert|film|bioscoop|comedy|\bshow/i, "mic"],
];
const byCategory: Array<[RegExp, SceneKind]> = [
  [/games/i, "puzzle"], [/workshop|creative/i, "brush"], [/culture|museum/i, "museum"], [/shows/i, "mic"],
  [/active|adventure/i, "mountain"], [/attraction/i, "wheel"], [/home/i, "house"], [/food|drink/i, "plate"],
];

export function sceneFor(item: Pick<Item, "name" | "area" | "category" | "kind">): SceneKind {
  const named = byName.find(([words]) => words.test(`${item.name} ${/^(location needed)$/i.test(item.area) ? "" : item.area}`));
  if (named) return named[1];
  if (/^(thuis|at home|home)$/i.test(item.area.trim())) return "house";
  if (item.kind === "food") return "plate";
  return byCategory.find(([words]) => words.test(item.category))?.[1] ?? "flag";
}
