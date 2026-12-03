-- Aethel Bloom — Phase 2 (practice notes: the "Track" step)
-- Paste into Neon → SQL Editor → Run. Safe to run more than once.
-- Additive only: adds 1 new table. Nothing existing is changed or dropped.

CREATE TABLE IF NOT EXISTS "BloomPracticeLog" (
    "id"        TEXT NOT NULL,
    "parentId"  TEXT NOT NULL,
    "routineId" TEXT NOT NULL,
    "entries"   JSONB NOT NULL,
    "note"      TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BloomPracticeLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BloomPracticeLog_parentId_idx" ON "BloomPracticeLog"("parentId");
CREATE INDEX IF NOT EXISTS "BloomPracticeLog_routineId_idx" ON "BloomPracticeLog"("routineId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomPracticeLog_parentId_fkey') THEN
    ALTER TABLE "BloomPracticeLog" ADD CONSTRAINT "BloomPracticeLog_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomPracticeLog_routineId_fkey') THEN
    ALTER TABLE "BloomPracticeLog" ADD CONSTRAINT "BloomPracticeLog_routineId_fkey"
      FOREIGN KEY ("routineId") REFERENCES "BloomRoutine"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
