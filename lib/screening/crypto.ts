/**
 * Application-level encryption for screening answers (AES-256-GCM).
 *
 * The key lives only in the hosting environment as SCREENING_ENC_KEY
 * (32 random bytes, base64). Generate one with:
 *   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
 *
 * Each value is bound to its row id (additional authenticated data), so an
 * encrypted answer set copied onto another session will not decrypt.
 * Layout: [1 byte version][12 byte IV][16 byte tag][ciphertext].
 */
import { createCipheriv, createDecipheriv, randomBytes } from "crypto";

const VERSION = 1;

export function keyFromEnv(env: Record<string, string | undefined> = process.env): Buffer {
  const raw = env.SCREENING_ENC_KEY;
  if (!raw) throw new Error("SCREENING_ENC_KEY is not set");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("SCREENING_ENC_KEY must be 32 bytes, base64-encoded");
  return key;
}

export function encryptJson(value: unknown, rowId: string, key: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(rowId, "utf8"));
  const body = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([Buffer.from([VERSION]), iv, cipher.getAuthTag(), body]);
}

/** Throws if the data was changed, belongs to another row, or the key is wrong. */
export function decryptJson<T = unknown>(blob: Uint8Array, rowId: string, key: Buffer): T {
  const buf = Buffer.from(blob);
  if (buf.length < 29 || buf[0] !== VERSION) throw new Error("Unsupported encrypted data");
  const iv = buf.subarray(1, 13);
  const tag = buf.subarray(13, 29);
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.from(rowId, "utf8"));
  decipher.setAuthTag(tag);
  const text = Buffer.concat([decipher.update(buf.subarray(29)), decipher.final()]).toString("utf8");
  return JSON.parse(text) as T;
}
