import { describe, expect, it } from "vitest";
import { cleanPhotoLink, photoSearchUrl, webPhotos, withPhoto } from "./photoLink";

describe("photo links", () => {
  it("searches for the name with its town, without repeating it", () => {
    expect(decodeURIComponent(photoSearchUrl("Pottery night", "Breda"))).toMatch(/q=Pottery night Breda$/);
    expect(decodeURIComponent(photoSearchUrl("Lab Eindhoven", "Eindhoven"))).toMatch(/q=Lab Eindhoven$/);
    expect(decodeURIComponent(photoSearchUrl("Moss kit (small)", "Thuis"))).toMatch(/q=Moss kit small$/);
  });
  it("takes the picture out of a Google result link and makes a link safe", () => {
    expect(cleanPhotoLink("https://www.google.com/imgres?imgurl=https%3A%2F%2Fa.nl%2Fb.jpg&x=1")).toBe("https://a.nl/b.jpg");
    expect(cleanPhotoLink(" http://a.nl/pic_(1).jpg ")).toBe("https://a.nl/pic_%281%29.jpg");
    expect(cleanPhotoLink("javascript:alert(1)")).toBe("");
    expect(cleanPhotoLink("hello")).toBe("");
  });
  it("puts a new photo first and leaves the old files that are not links", () => {
    expect(webPhotos(["/notion-photos/a.jpg", "https://a.nl/1.jpg"])).toEqual(["https://a.nl/1.jpg"]);
    expect(withPhoto(["/notion-photos/a.jpg"], "https://a.nl/2.jpg")).toEqual(["https://a.nl/2.jpg", "/notion-photos/a.jpg"]);
    expect(withPhoto(["https://a.nl/1.jpg", "/notion-photos/a.jpg"], "")).toEqual(["/notion-photos/a.jpg"]);
  });
});
