-- Aethel Bloom — Phase 1 (routine builder)
-- Paste into Neon → SQL Editor → Run. Safe to run more than once.
-- Additive only: adds 2 columns to "ChildProfile" and 4 new tables.
-- Nothing existing is renamed, changed or dropped.

-- 1. Child profile: language + interests (optional)
ALTER TABLE "ChildProfile" ADD COLUMN IF NOT EXISTS "language" TEXT NOT NULL DEFAULT 'en';
ALTER TABLE "ChildProfile" ADD COLUMN IF NOT EXISTS "interests" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

-- 2. Media (compressed photos and voice clips, private to the parent)
CREATE TABLE IF NOT EXISTS "BloomMedia" (
    "id"        TEXT NOT NULL,
    "parentId"  TEXT NOT NULL,
    "kind"      TEXT NOT NULL,
    "mime"      TEXT NOT NULL,
    "data"      BYTEA NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BloomMedia_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BloomMedia_parentId_idx" ON "BloomMedia"("parentId");

-- 3. Routines
CREATE TABLE IF NOT EXISTS "BloomRoutine" (
    "id"          TEXT NOT NULL,
    "parentId"    TEXT NOT NULL,
    "childId"     TEXT,
    "title"       TEXT NOT NULL,
    "titleAr"     TEXT NOT NULL DEFAULT '',
    "templateKey" TEXT,
    "createdAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"   TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BloomRoutine_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BloomRoutine_parentId_idx" ON "BloomRoutine"("parentId");

-- 4. Steps
CREATE TABLE IF NOT EXISTS "BloomStep" (
    "id"        TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "position"  INTEGER NOT NULL,
    "text"      TEXT NOT NULL DEFAULT '',
    "textAr"    TEXT NOT NULL DEFAULT '',
    "photoId"   TEXT,
    "audioId"   TEXT,
    "skipped"   BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "BloomStep_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BloomStep_routineId_idx" ON "BloomStep"("routineId");

-- 5. Audit log
CREATE TABLE IF NOT EXISTS "BloomAuditLog" (
    "id"        TEXT NOT NULL,
    "parentId"  TEXT NOT NULL,
    "action"    TEXT NOT NULL,
    "targetId"  TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BloomAuditLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BloomAuditLog_parentId_idx" ON "BloomAuditLog"("parentId");

-- 6. Foreign keys (added only if missing)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomMedia_parentId_fkey') THEN
    ALTER TABLE "BloomMedia" ADD CONSTRAINT "BloomMedia_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomRoutine_parentId_fkey') THEN
    ALTER TABLE "BloomRoutine" ADD CONSTRAINT "BloomRoutine_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomRoutine_childId_fkey') THEN
    ALTER TABLE "BloomRoutine" ADD CONSTRAINT "BloomRoutine_childId_fkey"
      FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomStep_routineId_fkey') THEN
    ALTER TABLE "BloomStep" ADD CONSTRAINT "BloomStep_routineId_fkey"
      FOREIGN KEY ("routineId") REFERENCES "BloomRoutine"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomStep_photoId_fkey') THEN
    ALTER TABLE "BloomStep" ADD CONSTRAINT "BloomStep_photoId_fkey"
      FOREIGN KEY ("photoId") REFERENCES "BloomMedia"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomStep_audioId_fkey') THEN
    ALTER TABLE "BloomStep" ADD CONSTRAINT "BloomStep_audioId_fkey"
      FOREIGN KEY ("audioId") REFERENCES "BloomMedia"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomAuditLog_parentId_fkey') THEN
    ALTER TABLE "BloomAuditLog" ADD CONSTRAINT "BloomAuditLog_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
