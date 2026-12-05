-- Bloom Child Screening Centre — Phase 1 (registry, consent, sessions, teacher invites)
-- Paste into Neon → SQL Editor → Run. Safe to run more than once.
-- Additive only: adds 1 column to "ChildProfile" and 5 new tables.
-- Nothing existing is renamed, changed or dropped.
-- No questionnaire content is inserted: instruments are registered by an admin
-- in /admin/screening and stay hidden until licence and clinical approval are recorded.

-- 1. Child profile: birth month only ("YYYY-MM"), for age eligibility
ALTER TABLE "ChildProfile" ADD COLUMN IF NOT EXISTS "birthMonth" TEXT;

-- 2. Instrument registry
CREATE TABLE IF NOT EXISTS "ScreeningInstrument" (
    "id"                 TEXT NOT NULL,
    "key"                TEXT NOT NULL,
    "name"               TEXT NOT NULL,
    "area"               TEXT NOT NULL,
    "respondent"         TEXT NOT NULL,
    "minAgeMonths"       INTEGER NOT NULL,
    "maxAgeMonths"       INTEGER NOT NULL,
    "licenceStatus"      TEXT NOT NULL DEFAULT 'unknown',
    "licenceNotes"       TEXT NOT NULL DEFAULT '',
    "clinicalApprover"   TEXT NOT NULL DEFAULT '',
    "clinicalApprovedAt" TIMESTAMP(3),
    "status"             TEXT NOT NULL DEFAULT 'draft',
    "createdAt"          TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"          TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ScreeningInstrument_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ScreeningInstrument_key_key" ON "ScreeningInstrument"("key");

-- 3. Frozen instrument versions
CREATE TABLE IF NOT EXISTS "ScreeningInstrumentVersion" (
    "id"                TEXT NOT NULL,
    "instrumentId"      TEXT NOT NULL,
    "version"           INTEGER NOT NULL,
    "definition"        JSONB NOT NULL,
    "languagesApproved" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "publishedAt"       TIMESTAMP(3),
    "createdAt"         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ScreeningInstrumentVersion_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ScreeningInstrumentVersion_instrumentId_version_key"
    ON "ScreeningInstrumentVersion"("instrumentId", "version");

-- 4. Parent consent per child
CREATE TABLE IF NOT EXISTS "ScreeningConsent" (
    "id"          TEXT NOT NULL,
    "parentId"    TEXT NOT NULL,
    "childId"     TEXT NOT NULL,
    "textVersion" TEXT NOT NULL,
    "givenAt"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "withdrawnAt" TIMESTAMP(3),
    CONSTRAINT "ScreeningConsent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ScreeningConsent_parentId_idx" ON "ScreeningConsent"("parentId");
CREATE INDEX IF NOT EXISTS "ScreeningConsent_childId_idx" ON "ScreeningConsent"("childId");

-- 5. Questionnaire sessions (answers encrypted by the app)
CREATE TABLE IF NOT EXISTS "ScreeningSession" (
    "id"          TEXT NOT NULL,
    "parentId"    TEXT NOT NULL,
    "childId"     TEXT NOT NULL,
    "versionId"   TEXT NOT NULL,
    "respondent"  TEXT NOT NULL,
    "language"    TEXT NOT NULL DEFAULT 'en',
    "status"      TEXT NOT NULL DEFAULT 'in_progress',
    "answersEnc"  BYTEA,
    "result"      JSONB,
    "startedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),
    CONSTRAINT "ScreeningSession_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ScreeningSession_parentId_idx" ON "ScreeningSession"("parentId");
CREATE INDEX IF NOT EXISTS "ScreeningSession_childId_idx" ON "ScreeningSession"("childId");

-- 6. Teacher invitations (only a hash of the token is stored)
CREATE TABLE IF NOT EXISTS "ScreeningInvite" (
    "id"        TEXT NOT NULL,
    "parentId"  TEXT NOT NULL,
    "childId"   TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt"    TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ScreeningInvite_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ScreeningInvite_tokenHash_key" ON "ScreeningInvite"("tokenHash");
CREATE INDEX IF NOT EXISTS "ScreeningInvite_parentId_idx" ON "ScreeningInvite"("parentId");

-- 7. Foreign keys (added only if missing)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ScreeningInstrumentVersion_instrumentId_fkey') THEN
    ALTER TABLE "ScreeningInstrumentVersion" ADD CONSTRAINT "ScreeningInstrumentVersion_instrumentId_fkey"
      FOREIGN KEY ("instrumentId") REFERENCES "ScreeningInstrument"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ScreeningConsent_parentId_fkey') THEN
    ALTER TABLE "ScreeningConsent" ADD CONSTRAINT "ScreeningConsent_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ScreeningConsent_childId_fkey') THEN
    ALTER TABLE "ScreeningConsent" ADD CONSTRAINT "ScreeningConsent_childId_fkey"
      FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ScreeningSession_parentId_fkey') THEN
    ALTER TABLE "ScreeningSession" ADD CONSTRAINT "ScreeningSession_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ScreeningSession_childId_fkey') THEN
    ALTER TABLE "ScreeningSession" ADD CONSTRAINT "ScreeningSession_childId_fkey"
      FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ScreeningSession_versionId_fkey') THEN
    ALTER TABLE "ScreeningSession" ADD CONSTRAINT "ScreeningSession_versionId_fkey"
      FOREIGN KEY ("versionId") REFERENCES "ScreeningInstrumentVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ScreeningInvite_parentId_fkey') THEN
    ALTER TABLE "ScreeningInvite" ADD CONSTRAINT "ScreeningInvite_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ScreeningInvite_childId_fkey') THEN
    ALTER TABLE "ScreeningInvite" ADD CONSTRAINT "ScreeningInvite_childId_fkey"
      FOREIGN KEY ("childId") REFERENCES "ChildProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ScreeningInvite_versionId_fkey') THEN
    ALTER TABLE "ScreeningInvite" ADD CONSTRAINT "ScreeningInvite_versionId_fkey"
      FOREIGN KEY ("versionId") REFERENCES "ScreeningInstrumentVersion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
