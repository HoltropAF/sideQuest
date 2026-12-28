import { describe, expect, it } from "vitest";
import { emptyLines } from "./fun/phrases";
import { accentChoices, lockedAccents, knownAccent } from "./theme";

describe("empty pages", () => {
  it("have a few ways to say each, in the voice of the app", () => {
    for (const lines of Object.values(emptyLines)) {
      expect(lines.length).toBeGreaterThanOrEqual(3);
      for (const [title, text] of lines) {
        expect(title.length).toBeGreaterThan(5);
        expect(text.endsWith(".")).toBe(true);
      }
    }
    expect(emptyLines.nothingMatches[0][0]).toBe("No side quests match");
  });
});

describe("accent colours", () => {
  it("offers three Aurora colours beside the four others, and Treasure as a locked prize", () => {
    expect(accentChoices.map(([id]) => id)).toEqual(["forest", "ocean", "plum", "clay", "aurora-teal", "aurora-dusk", "aurora-emerald", "solarized", "treasure"]);
    expect(lockedAccents).toEqual(["treasure"]);
  });

  it("keeps an accent from an earlier build and falls back to forest for anything else", () => {
    expect(knownAccent("aurora")).toBe("aurora-teal");
    expect(knownAccent("aurora-dusk")).toBe("aurora-dusk");
    expect(knownAccent("nonsense")).toBe("forest");
  });
});
