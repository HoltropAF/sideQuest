import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aiFormat, aiPrompt, aiRules, parseAiIdeas } from "./aiImport";
import { rowToItem } from "./data/places";

const answer = (ideas: unknown) => `Sure! Here you go:\n\n\`\`\`json\n${JSON.stringify({ app: "SideQuest", type: "ai-ideas", ideas })}\n\`\`\`\n\nI could not open one link.`;

describe("ideas from an AI", () => {
  it("reads the block out of a chatty answer, for activities and food", () => {
    const { ideas, problems } = parseAiIdeas(answer([
      { name: "Mug painting", kind: "activity", category: "workshops and tastings", town: "Utrecht", address: "Oudegracht 1", price: 35, duration: "2-3 uur", note: "Book ahead.", website: "https://a.example/x" },
      { name: "Noodle bar", kind: "food", category: "Cafes & Bakeries", town: "Breda", price: "€ 12,50" },
      { name: "String art", category: "At home", town: "" },
    ]));
    expect(problems).toEqual([]);
    expect(ideas[0]).toMatchObject({ kind: "activity", category: "Workshops & tastings", area: "Utrecht", price: "€35", duration: "2-3 uur", note: "Book ahead.\nAddress: Oudegracht 1", website: "https://a.example/x" });
    expect(ideas[1]).toMatchObject({ kind: "food", category: "Cafés & bakeries", area: "Breda", price: "€12.5" });
    expect(ideas[2].area).toBe("Thuis");
    expect(new Set(ideas.map((idea) => idea.id)).size).toBe(3);
  });
  it("skips what has no name and says so, and drops links and words it does not trust", () => {
    const { ideas, problems } = parseAiIdeas(answer([{ kind: "food" }, { name: "Ok", category: "Nonsense", website: "javascript:alert(1)", extra: "?" }]));
    expect(problems).toEqual(["Number 1 has no name."]);
    expect(ideas[0]).toMatchObject({ category: "Other", website: "", area: "Location needed" });
  });
  it("explains what is wrong with an answer it cannot use", () => {
    expect(() => parseAiIdeas("Sorry, I cannot do that.")).toThrow(/no ideas/);
    expect(() => parseAiIdeas('```json\n{"ideas":[{"name":"x"')).toThrow(/not complete|no ideas/);
    expect(() => parseAiIdeas('{"ideas":[]}')).toThrow(/empty/);
  });
  it("offers categories that keep food as food and activities as activities after syncing", () => {
    expect(rowToItem({ id: "1", name: "Somewhere", categories: ["Treats", "Food & drink"] }).kind).toBe("food");
    expect(rowToItem({ id: "2", name: "Something", categories: ["At home"] }).kind).toBe("activity");
  });
  it("puts links or a wish in the prompt, and its own example can be read", () => {
    expect(aiPrompt("https://a.example/1")).toMatch(/what is behind these links/);
    expect(aiPrompt("rainy day near Utrecht")).toMatch(/This is what I want:\nrainy day/);
    expect(parseAiIdeas(aiPrompt("")).ideas[0].name).toBe("Paint your own mug");
  });
  it("teaches the skill file the same rules as the prompt", () => {
    const skill = readFileSync("skills/sidequest-ideas/SKILL.md", "utf8");
    expect(skill).toContain(aiRules);
    expect(skill).toContain(aiFormat);
    expect(skill).toMatch(/^---\nname: sidequest-ideas\ndescription: .{40,1000}\n---\n/);
  });
});
