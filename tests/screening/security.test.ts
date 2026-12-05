import { randomBytes } from "crypto";
import { describe, expect, it } from "vitest";
import { decryptJson, encryptJson, keyFromEnv } from "@/lib/screening/crypto";
import { createInviteToken, hashToken, inviteState, isWellFormedToken, tokenMatches, INVITE_TTL_DAYS } from "@/lib/screening/invite";

describe("answer encryption", () => {
  const key = randomBytes(32);
  const answers = { s1: 2, s2: 0, note: "fixture only" };

  it("round-trips for the same row", () => {
    const blob = encryptJson(answers, "session_1", key);
    expect(decryptJson(blob, "session_1", key)).toEqual(answers);
  });

  it("does not store the answers in readable form", () => {
    const blob = encryptJson(answers, "session_1", key);
    expect(blob.toString("utf8")).not.toContain("fixture only");
  });

  it("uses a fresh IV each time", () => {
    expect(encryptJson(answers, "r", key).equals(encryptJson(answers, "r", key))).toBe(false);
  });

  it("rejects data copied to another row", () => {
    const blob = encryptJson(answers, "session_1", key);
    expect(() => decryptJson(blob, "session_2", key)).toThrow();
  });

  it("rejects a wrong key", () => {
    const blob = encryptJson(answers, "session_1", key);
    expect(() => decryptJson(blob, "session_1", randomBytes(32))).toThrow();
  });

  it("rejects tampered data", () => {
    const blob = encryptJson(answers, "session_1", key);
    blob[blob.length - 1] ^= 0xff;
    expect(() => decryptJson(blob, "session_1", key)).toThrow();
  });

  it("requires a 32-byte key", () => {
    expect(() => keyFromEnv({})).toThrow(/not set/);
    expect(() => keyFromEnv({ SCREENING_ENC_KEY: randomBytes(16).toString("base64") })).toThrow(/32 bytes/);
    expect(keyFromEnv({ SCREENING_ENC_KEY: key.toString("base64") }).equals(key)).toBe(true);
  });
});

describe("teacher invite tokens", () => {
  const now = new Date("2026-12-05T12:00:00Z");

  it("creates 256-bit tokens and stores only a hash", () => {
    const { token, tokenHash, expiresAt } = createInviteToken(now);
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
    expect(isWellFormedToken(token)).toBe(true);
    expect(tokenHash).toBe(hashToken(token));
    expect(tokenHash).not.toContain(token);
    expect(expiresAt.getTime() - now.getTime()).toBe(INVITE_TTL_DAYS * 86_400_000);
  });

  it("never repeats a token", () => {
    const seen = new Set(Array.from({ length: 200 }, () => createInviteToken().token));
    expect(seen.size).toBe(200);
  });

  it("matches only the right token", () => {
    const { token, tokenHash } = createInviteToken(now);
    expect(tokenMatches(token, tokenHash)).toBe(true);
    expect(tokenMatches(createInviteToken().token, tokenHash)).toBe(false);
  });

  it("rejects malformed tokens before any lookup", () => {
    expect(isWellFormedToken("short")).toBe(false);
    expect(isWellFormedToken("x".repeat(43) + "'")).toBe(false);
    expect(isWellFormedToken(undefined)).toBe(false);
  });

  it("is valid once, until expiry, unless revoked", () => {
    const base = { expiresAt: new Date(now.getTime() + 1000), usedAt: null, revokedAt: null };
    expect(inviteState(base, now)).toBe("valid");
    expect(inviteState({ ...base, usedAt: now }, now)).toBe("used");
    expect(inviteState({ ...base, revokedAt: now }, now)).toBe("revoked");
    expect(inviteState({ ...base, expiresAt: now }, now)).toBe("expired");
  });
});
