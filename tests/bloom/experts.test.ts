import { describe, expect, it } from "vitest";
import { cleanExpert, safeContactUrl } from "@/lib/bloom/experts";

describe("expert directory", () => {
  it("never marks a professional verified without recorded notes", () => {
    expect(cleanExpert({ name: "Dr Test (fixture)", role: "speech", verified: true }).verified).toBe(false);
    expect(cleanExpert({ name: "Dr Test (fixture)", role: "speech", verified: true, verificationNotes: "short" }).verified).toBe(false);
    expect(cleanExpert({ name: "Dr Test (fixture)", role: "speech", verified: true, verificationNotes: "SCFHS register checked 5 Dec 2026" }).verified).toBe(true);
  });

  it("accepts only https, mailto and tel contact links", () => {
    expect(safeContactUrl("https://example.com/clinic")).toBe("https://example.com/clinic");
    expect(safeContactUrl("http://example.com")).toBe("");
    expect(safeContactUrl("javascript:alert(1)")).toBe("");
    expect(safeContactUrl("mailto:clinic@example.com")).toBe("mailto:clinic@example.com");
    expect(safeContactUrl("tel:+966 11 000 0000")).toBe("tel:+966 11 000 0000");
  });

  it("rejects unknown roles and keeps only en/ar languages", () => {
    const e = cleanExpert({ name: "X", role: "astrologer", languages: ["ar", "fr", "en"] });
    expect(e.role).toBeNull();
    expect(e.languages).toEqual(["ar", "en"]);
  });
});
