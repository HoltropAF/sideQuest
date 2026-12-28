import { describe, expect, it } from "vitest";
import { readShared } from "./shared";

const share = (fields: Record<string, string>) => readShared(`?${new URLSearchParams(fields)}`);

describe("shared from another app", () => {
  it("does nothing on a normal start", () => { expect(readShared("")).toBeNull(); expect(readShared("?x=1")).toBeNull(); });
  it("takes the link out of the text, without its tracking", () => {
    expect(share({ shared_text: "https://www.instagram.com/p/abc/?igsh=zzz" })).toEqual({ name: "Idea from instagram.com", website: "https://www.instagram.com/p/abc/", note: "" });
  });
  it("keeps the title as the name and the rest as the note", () => {
    expect(share({ shared_title: "Paper museum", shared_text: "Look at this one https://paper.example/visit?utm_source=x&day=2" })).toEqual({ name: "Paper museum", website: "https://paper.example/visit?day=2", note: "Look at this one" });
  });
  it("never takes a script for a link", () => { expect(share({ shared_url: "javascript:alert(1)", shared_title: "Hi" })).toMatchObject({ name: "Hi", website: "" }); });
});
