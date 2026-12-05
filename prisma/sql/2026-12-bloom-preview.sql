-- Aethel Bloom — preview features (switches, screening teacher sessions, Passport,
-- tracker, Growth Plans, Guide usage, expert directory).
-- Run AFTER 2026-12-screening-phase1.sql.
-- Paste into Neon → SQL Editor → Run. Safe to run more than once.
-- Additive only: 1 column on "User", 1 column on "ScreeningSession", 8 new tables.
-- Every feature starts as "admin" (only admin accounts see it).

-- 1. Pilot families and teacher sessions
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "bloomPilot" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "ScreeningSession" ADD COLUMN IF NOT EXISTS "inviteId" TEXT;

-- 2. Feature switches
CREATE TABLE IF NOT EXISTS "BloomFeatureSetting" (
    "key"       TEXT NOT NULL,
    "audience"  TEXT NOT NULL DEFAULT 'admin',
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedBy" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "BloomFeatureSetting_pkey" PRIMARY KEY ("key")
);

-- 3. Development Passport
CREATE TABLE IF NOT EXISTS "BloomObservation" (
    "id"         TEXT NOT NULL,
    "parentId"   TEXT NOT NULL,
    "childId"    TEXT NOT NULL,
    "kind"       TEXT NOT NULL,
    "text"       TEXT NOT NULL,
    "observedOn" TEXT NOT NULL,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BloomObservation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BloomObservation_parentId_idx" ON "BloomObservation"("parentId");
CREATE INDEX IF NOT EXISTS "BloomObservation_childId_idx" ON "BloomObservation"("childId");

CREATE TABLE IF NOT EXISTS "BloomGoal" (
    "id"        TEXT NOT NULL,
    "parentId"  TEXT NOT NULL,
    "childId"   TEXT NOT NULL,
    "title"     TEXT NOT NULL,
    "detail"    TEXT NOT NULL DEFAULT '',
    "source"    TEXT NOT NULL DEFAULT 'parent',
    "status"    TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BloomGoal_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BloomGoal_parentId_idx" ON "BloomGoal"("parentId");
CREATE INDEX IF NOT EXISTS "BloomGoal_childId_idx" ON "BloomGoal"("childId");

CREATE TABLE IF NOT EXISTS "BloomReport" (
    "id"         TEXT NOT NULL,
    "parentId"   TEXT NOT NULL,
    "childId"    TEXT NOT NULL,
    "title"      TEXT NOT NULL,
    "author"     TEXT NOT NULL DEFAULT '',
    "reportDate" TEXT NOT NULL DEFAULT '',
    "mime"       TEXT NOT NULL,
    "dataEnc"    BYTEA NOT NULL,
    "sizeBytes"  INTEGER NOT NULL,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BloomReport_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BloomReport_parentId_idx" ON "BloomReport"("parentId");
CREATE INDEX IF NOT EXISTS "BloomReport_childId_idx" ON "BloomReport"("childId");

-- 4. Daily tracker
CREATE TABLE IF NOT EXISTS "BloomTrackerEntry" (
    "id"            TEXT NOT NULL,
    "parentId"      TEXT NOT NULL,
    "childId"       TEXT NOT NULL,
    "day"           TEXT NOT NULL,
    "mood"          INTEGER,
    "anxiety"       INTEGER,
    "frustration"   INTEGER,
    "sleepHours"    DOUBLE PRECISION,
    "attention"     INTEGER,
    "participation" INTEGER,
    "triggers"      TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "wins"          TEXT NOT NULL DEFAULT '',
    "note"          TEXT NOT NULL DEFAULT '',
    "createdAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"     TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BloomTrackerEntry_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "BloomTrackerEntry_childId_day_key" ON "BloomTrackerEntry"("childId", "day");
CREATE INDEX IF NOT EXISTS "BloomTrackerEntry_parentId_idx" ON "BloomTrackerEntry"("parentId");

-- 5. Growth Plans
CREATE TABLE IF NOT EXISTS "BloomGrowthPlan" (
    "id"        TEXT NOT NULL,
    "parentId"  TEXT NOT NULL,
    "childId"   TEXT NOT NULL,
    "weekStart" TEXT NOT NULL,
    "focus"     TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "items"     JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BloomGrowthPlan_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "BloomGrowthPlan_childId_weekStart_key" ON "BloomGrowthPlan"("childId", "weekStart");
CREATE INDEX IF NOT EXISTS "BloomGrowthPlan_parentId_idx" ON "BloomGrowthPlan"("parentId");

-- 6. Guide usage (counts only, never the conversation)
CREATE TABLE IF NOT EXISTS "BloomGuideLog" (
    "id"        TEXT NOT NULL,
    "parentId"  TEXT NOT NULL,
    "safety"    TEXT NOT NULL DEFAULT 'ok',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BloomGuideLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BloomGuideLog_parentId_createdAt_idx" ON "BloomGuideLog"("parentId", "createdAt");

-- 7. Expert directory
CREATE TABLE IF NOT EXISTS "BloomProfessional" (
    "id"                TEXT NOT NULL,
    "name"              TEXT NOT NULL,
    "role"              TEXT NOT NULL,
    "city"              TEXT NOT NULL DEFAULT '',
    "country"           TEXT NOT NULL DEFAULT 'SA',
    "languages"         TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "bio"               TEXT NOT NULL DEFAULT '',
    "contactUrl"        TEXT NOT NULL DEFAULT '',
    "verified"          BOOLEAN NOT NULL DEFAULT false,
    "verificationNotes" TEXT NOT NULL DEFAULT '',
    "verifiedAt"        TIMESTAMP(3),
    "active"            BOOLEAN NOT NULL DEFAULT true,
    "createdAt"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"         TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BloomProfessional_pkey" PRIMARY KEY ("id")
);

-- 8. Foreign keys (added only if missing). Deleting an account or a child removes their rows.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['BloomObservation', 'BloomGoal', 'BloomReport', 'BloomTrackerEntry', 'BloomGrowthPlan'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = t || '_parentId_fkey') THEN
      EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE', t, t || '_parentId_fkey');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = t || '_childId_fkey') THEN
      EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE', t, t || '_childId_fkey');
    END IF;
  END LOOP;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BloomGuideLog_parentId_fkey') THEN
    ALTER TABLE "BloomGuideLog" ADD CONSTRAINT "BloomGuideLog_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
