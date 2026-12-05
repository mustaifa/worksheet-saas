/**
 * Teacher invitation links.
 * - The token is 32 random bytes (256 bits), shown to the parent once.
 * - Only its SHA-256 hash is stored, so a database leak reveals no usable link.
 * - A link expires after INVITE_TTL_DAYS, works once, and can be revoked.
 */
import { createHash, randomBytes, timingSafeEqual } from "crypto";

export const INVITE_TTL_DAYS = 7;

export function hashToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function createInviteToken(now: Date = new Date()): { token: string; tokenHash: string; expiresAt: Date } {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashToken(token),
    expiresAt: new Date(now.getTime() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000),
  };
}

/** Accepts only well-formed tokens, so junk never reaches the database. */
export function isWellFormedToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

export type InviteState = "valid" | "expired" | "used" | "revoked";

export function inviteState(
  invite: { expiresAt: Date | string; usedAt: Date | string | null; revokedAt: Date | string | null },
  now: Date = new Date(),
): InviteState {
  if (invite.revokedAt) return "revoked";
  if (invite.usedAt) return "used";
  if (new Date(invite.expiresAt).getTime() <= now.getTime()) return "expired";
  return "valid";
}

/** Constant-time comparison of a presented token against a stored hash. */
export function tokenMatches(token: string, storedHash: string): boolean {
  const a = Buffer.from(hashToken(token), "hex");
  const b = Buffer.from(storedHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
