import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { audit, badRequest, cleanText, notFound } from "@/lib/bloom/server";
import { isDay } from "@/lib/bloom/day";
import { encryptJson } from "@/lib/screening/crypto";
import { encKey, keyMissing } from "@/lib/screening/store";
import { ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

const REPORT_MAX_BYTES = 2 * 1024 * 1024; // 2 MB per file
const REPORT_FAMILY_QUOTA = 20 * 1024 * 1024; // 20 MB per family while reports live in the database
const MIMES = ["application/pdf", "image/jpeg", "image/png"];

function looksLike(mime: string, b: Uint8Array) {
  const ascii = (from: number, len: number) => String.fromCharCode(...Array.from(b.slice(from, from + len)));
  if (mime === "application/pdf") return ascii(0, 5) === "%PDF-";
  if (mime === "image/jpeg") return b[0] === 0xff && b[1] === 0xd8;
  if (mime === "image/png") return b[0] === 0x89 && ascii(1, 3) === "PNG";
  return false;
}

/**
 * Upload a professional report as the raw request body:
 *   POST /api/bloom/passport/reports?childId=..&title=..&author=..&reportDate=YYYY-MM-DD
 *   Content-Type: application/pdf | image/jpeg | image/png
 * The file is encrypted before it is stored.
 */
export async function POST(req: Request) {
  const auth = await requireFeature("passport");
  if ("response" in auth) return auth.response;
  const key = encKey();
  if (!key) return keyMissing();

  const url = new URL(req.url);
  const child = await ownChild(auth.parentId, url.searchParams.get("childId"));
  if (!child) return notFound();
  const title = cleanText(url.searchParams.get("title"), 160);
  if (!title) return badRequest("Give the report a title.");

  const mime = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!MIMES.includes(mime)) return badRequest("Upload a PDF, JPEG or PNG file.");
  if (Number(req.headers.get("content-length") || 0) > REPORT_MAX_BYTES) return badRequest("Files can be up to 2 MB.");
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length || bytes.length > REPORT_MAX_BYTES) return badRequest("Files can be up to 2 MB.");
  if (!looksLike(mime, bytes)) return badRequest("This file does not look like a valid PDF or image.");

  const used = await prisma.bloomReport.aggregate({ where: { parentId: auth.parentId }, _sum: { sizeBytes: true } });
  if ((used._sum.sizeBytes || 0) + bytes.length > REPORT_FAMILY_QUOTA) return badRequest("Report storage is full (20 MB). Delete an older report first.");

  const reportDate = url.searchParams.get("reportDate");
  const row = await prisma.bloomReport.create({
    data: {
      parentId: auth.parentId,
      childId: child.id,
      title,
      author: cleanText(url.searchParams.get("author"), 160),
      reportDate: isDay(reportDate) ? reportDate : "",
      mime,
      sizeBytes: bytes.length,
      dataEnc: Buffer.alloc(0),
    },
    select: { id: true },
  });
  // Encrypt with the row id as associated data, then store.
  const sealed = encryptJson(Buffer.from(bytes).toString("base64"), row.id, key);
  await prisma.bloomReport.update({ where: { id: row.id }, data: { dataEnc: sealed } });
  await audit(auth.parentId, "passport.report.upload", row.id);
  return NextResponse.json({ id: row.id });
}
