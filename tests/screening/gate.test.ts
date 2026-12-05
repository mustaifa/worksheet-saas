import { describe, expect, it } from "vitest";
import { canApprove, instrumentReady, releaseCheck } from "@/lib/screening/gate";
import { ageInMonths, isBirthMonth } from "@/lib/screening/age";
import { publishedVersion, readyInstrument } from "./fixtures";

const ctx = { language: "en", ageMonths: 96 };

describe("releaseCheck", () => {
  it("releases a fully approved instrument for an eligible child", () => {
    expect(releaseCheck(readyInstrument, publishedVersion(), ctx)).toEqual({ ok: true, reasons: [] });
  });

  it.each([
    ["licence requested", { licenceStatus: "requested" }, "licence_not_granted"],
    ["licence unknown", { licenceStatus: "unknown" }, "licence_not_granted"],
    ["licence refused", { licenceStatus: "refused" }, "licence_not_granted"],
    ["no clinician", { clinicalApprover: "  " }, "no_clinical_approval"],
    ["no approval date", { clinicalApprovedAt: null }, "no_clinical_approval"],
    ["draft", { status: "draft" }, "not_approved"],
    ["disabled", { status: "disabled" }, "not_approved"],
  ])("blocks when %s", (_label, change, reason) => {
    const r = releaseCheck({ ...readyInstrument, ...change }, publishedVersion(), ctx);
    expect(r.ok).toBe(false);
    expect(r.reasons).toContain(reason);
  });

  it("blocks without a published version", () => {
    expect(releaseCheck(readyInstrument, null, ctx).reasons).toContain("no_published_version");
    expect(releaseCheck(readyInstrument, { ...publishedVersion(), publishedAt: null }, ctx).reasons).toContain("no_published_version");
  });

  it("blocks a published version whose definition is invalid", () => {
    const v = publishedVersion();
    (v.definition as { items: unknown[] }).items = [];
    expect(releaseCheck(readyInstrument, v, ctx).reasons).toContain("definition_invalid");
  });

  it("blocks a language that is not approved", () => {
    const v = { ...publishedVersion(), languagesApproved: ["en"] };
    expect(releaseCheck(readyInstrument, v, { ...ctx, language: "ar" }).reasons).toEqual(["language_not_approved"]);
  });

  it("blocks when the age is unknown or outside the approved range, inclusive at both ends", () => {
    expect(releaseCheck(readyInstrument, publishedVersion(), { ...ctx, ageMonths: null }).reasons).toEqual(["age_unknown"]);
    expect(releaseCheck(readyInstrument, publishedVersion(), { ...ctx, ageMonths: 71 }).reasons).toEqual(["age_out_of_range"]);
    expect(releaseCheck(readyInstrument, publishedVersion(), { ...ctx, ageMonths: 156 }).reasons).toEqual(["age_out_of_range"]);
    expect(releaseCheck(readyInstrument, publishedVersion(), { ...ctx, ageMonths: 72 }).ok).toBe(true);
    expect(releaseCheck(readyInstrument, publishedVersion(), { ...ctx, ageMonths: 155 }).ok).toBe(true);
  });

  it("reports every failing reason at once", () => {
    const r = releaseCheck({ ...readyInstrument, licenceStatus: "unknown", status: "draft", clinicalApprover: "" }, null, { language: "ar", ageMonths: null });
    expect(r.reasons).toEqual(["licence_not_granted", "no_clinical_approval", "not_approved", "no_published_version", "age_unknown"]);
  });
});

describe("instrumentReady and canApprove", () => {
  it("instrumentReady ignores child and language", () => {
    expect(instrumentReady(readyInstrument, publishedVersion()).ok).toBe(true);
  });

  it("canApprove needs a granted licence and a recorded clinician approval", () => {
    expect(canApprove(readyInstrument)).toBe(true);
    expect(canApprove({ ...readyInstrument, licenceStatus: "requested" })).toBe(false);
    expect(canApprove({ ...readyInstrument, clinicalApprover: "" })).toBe(false);
    expect(canApprove({ ...readyInstrument, clinicalApprovedAt: null })).toBe(false);
  });
});

describe("age from birth month", () => {
  const now = new Date("2026-12-05T12:00:00Z");

  it("counts whole months", () => {
    expect(ageInMonths("2018-12", now)).toBe(96);
    expect(ageInMonths("2018-11", now)).toBe(97);
    expect(ageInMonths("2026-12", now)).toBe(0);
  });

  it("returns null for invalid or future months", () => {
    expect(ageInMonths("2018-13", now)).toBeNull();
    expect(ageInMonths("2018-1", now)).toBeNull();
    expect(ageInMonths("2027-01", now)).toBeNull();
    expect(ageInMonths(null, now)).toBeNull();
    expect(isBirthMonth("1989-05")).toBe(false);
  });
});
