import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const plain = (sql: string) => sql.replace(/--.*$/gm, "").replace(/\s+/g, " ");
const table = (sql: string) => /create table if not exists public\.sidequest_visits \((.*?)\);/.exec(plain(sql))?.[1];

describe("the set-up files", () => {
  it("make the same visits table for a new project and for an older one", () => {
    const fresh = table(readFileSync("public/setup.sql", "utf8"));
    expect(fresh).toBeTruthy();
    expect(table(readFileSync("scripts/sidequest-visits.sql", "utf8"))).toBe(fresh);
  });
  it("keep the author's database out of everything but one guarded place", () => {
    const source = readFileSync("src/supabase.ts", "utf8");
    expect(source).toMatch(/const author = ownerBuild \? \{ url: "https:\/\/[a-z]+\.supabase\.co"/);
    for (const file of ["public/setup.html", "public/setup.sql", "README.md", ".env.example"]) expect(readFileSync(file, "utf8")).not.toMatch(/[a-z]{20}\.supabase\.co/);
  });
});
