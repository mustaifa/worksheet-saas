import { describe, expect, it } from "vitest";
import { allowed, AUDIENCES, DEFAULT_AUDIENCE, FEATURE_KEYS, type Viewer } from "@/lib/bloom/featureRules";

const visitor: Viewer = { userId: null, role: null, pilot: false };
const parent: Viewer = { userId: "u1", role: "user", pilot: false };
const pilot: Viewer = { userId: "u2", role: "user", pilot: true };
const admin: Viewer = { userId: "u3", role: "admin", pilot: false };

describe("feature switches", () => {
  it("defaults every feature to admin only", () => {
    expect(DEFAULT_AUDIENCE).toBe("admin");
    expect(FEATURE_KEYS).toEqual(["screening", "passport", "tracker", "growth", "guidance", "experts"]);
  });

  it.each([
    ["off", [false, false, false, false]],
    ["admin", [false, false, false, true]],
    ["pilot", [false, false, true, true]],
    ["public", [false, true, true, true]],
  ] as const)("audience %s → visitor, parent, pilot, admin", (audience, expected) => {
    expect([visitor, parent, pilot, admin].map((v) => allowed(audience, v))).toEqual(expected);
  });

  it("never lets a signed-out visitor in, whatever the audience", () => {
    for (const a of AUDIENCES) expect(allowed(a, visitor)).toBe(false);
  });

  it("treats an unknown audience as closed", () => {
    expect(allowed("everyone" as never, admin)).toBe(false);
  });
});
