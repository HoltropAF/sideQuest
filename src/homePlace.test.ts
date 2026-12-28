import { describe, expect, it } from "vitest";
import { spotsOf } from "./homePlace";
import { type Item, type ItemLocation } from "./types";

const home: ItemLocation = { label: "Utrecht", address: "Utrecht", city: "Utrecht", latitude: 52.09, longitude: 5.11, kind: "city" };
const idea = (more: Partial<Item>): Item => ({ id: "a", kind: "activity", name: "Kit", category: "Games & challenges", area: "", note: "", icon: "", ...more });

describe("the place of an idea on the Home map", () => {
  it("is your home for something you do at home", () => {
    expect(spotsOf(idea({ category: "At home" }), home)).toEqual([home]);
    expect(spotsOf(idea({ area: "Thuis" }), home)).toEqual([home]);
  });
  it("is nowhere without a home, or for an idea that only lacks a place", () => {
    expect(spotsOf(idea({ category: "At home" }), null)).toEqual([]);
    expect(spotsOf(idea({}), home)).toEqual([]);
  });
  it("is its own place when it has one", () => {
    expect(spotsOf(idea({ category: "At home", address: "Dam 1", latitude: 52.37, longitude: 4.89 }), home)[0].latitude).toBe(52.37);
  });
});
