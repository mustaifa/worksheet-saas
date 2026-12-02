-- Aethel Bloom — step pictures (OpenMoji picture library)
-- Paste into Neon → SQL Editor → Run. Additive and safe to run more than once.
ALTER TABLE "BloomStep" ADD COLUMN IF NOT EXISTS "picture" TEXT;
