import { describe, expect, it } from "vitest";
import { sceneFor } from "./scene";

const scene = (name: string, category = "Other", area = "Location needed", kind: "activity" | "food" = "activity") => sceneFor({ name, category, area, kind });

describe("the drawing for an idea without a place", () => {
  it("goes by the name first", () => {
    expect(scene("Wijnglazen beschilderen", "Workshops & tastings", "Thuis")).toBe("brush");
    expect(scene("DIY cocktail infusion kits", "At home", "Thuis")).toBe("glass");
    expect(scene("Puzzelproeverij", "Workshops & tastings")).toBe("puzzle");
    expect(scene("VR escape room", "Games & challenges")).toBe("puzzle");
  });
  it("then by where it is, its kind and its category", () => {
    expect(scene("Blokarten", "Active & adventure", "Strand")).toBe("waves");
    expect(scene("ScareMail", "At home", "Thuis")).toBe("house");
    expect(scene("Noodle bar", "Restaurant", "Location needed", "food")).toBe("plate");
    expect(scene("Something high", "Active & adventure")).toBe("mountain");
    expect(scene("Something else")).toBe("flag");
  });
});
