import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseChangelog } from "./changelog";

// The versions that may follow this one: a fix or change, something new, or a new start.
const next = (version: string) => {
  const [major, minor, patch] = version.split(".").map(Number);
  return [`${major}.${minor}.${patch + 1}`, `${major}.${minor + 1}.0`, `${major + 1}.0.0`];
};

describe("changelog", () => {
  it("reads versions, dates and wrapped bullets", () => {
    expect(parseChangelog("# x\n\n## 1.0.1 — 2 May 2027\n\n- One that\n  wraps.\n- Two.\n\n## 1.0.0\n- Start.")).toEqual([
      { version: "1.0.1", date: "2 May 2027", items: ["One that wraps.", "Two."] },
      { version: "1.0.0", date: "", items: ["Start."] },
    ]);
  });

  it("describes the version being built", () => {
    const { version } = JSON.parse(readFileSync("package.json", "utf8"));
    const release = parseChangelog(readFileSync("public/changelog.md", "utf8")).find((entry) => entry.version === version);
    expect(release?.items.length).toBeGreaterThan(0);
  });

  it("raises one number at a time since 1.0.0, and builds the newest", () => {
    const versions = parseChangelog(readFileSync("public/changelog.md", "utf8")).map((entry) => entry.version);
    expect(versions[0]).toBe(JSON.parse(readFileSync("package.json", "utf8")).version);
    const since = versions.slice(0, versions.indexOf("1.0.0") + 1).reverse();
    since.slice(1).forEach((version, index) => expect(next(since[index])).toContain(version));
  });
});
