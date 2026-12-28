import { describe, expect, it } from "vitest";
import { withCloudCopies } from "./backup";

const visit = { id: "v", itemId: "i", date: "2026-01-01", rating: 0, note: "", photos: ["sb:u/i/a.jpg", "sb:u/i/b.jpg", "data:image/jpeg;base64,x"] };

describe("cloud photos in a backup", () => {
  it("keeps references the server still has and restores only the missing ones", () => {
    const [restored] = withCloudCopies([visit], { "u/i/a.jpg": "data:a", "u/i/b.jpg": "data:b" }, new Set(["u/i/a.jpg"]));
    expect(restored.photos).toEqual(["sb:u/i/a.jpg", "data:b", "data:image/jpeg;base64,x"]);
  });

  it("leaves a reference it has no copy of", () => {
    expect(withCloudCopies([visit], {}, new Set())[0].photos).toEqual(visit.photos);
  });
});
