import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { audit, notFound } from "@/lib/bloom/server";
import { decryptJson } from "@/lib/screening/crypto";
import { encKey, keyMissing } from "@/lib/screening/store";

export const dynamic = "force-dynamic";

type Params = { params: { id: string } };

/** Download one report (decrypted on the fly, never cached). */
export async function GET(_req: Request, { params }: Params) {
  const auth = await requireFeature("passport");
  if ("response" in auth) return auth.response;
  const key = encKey();
  if (!key) return keyMissing();
  const r = await prisma.bloomReport.findFirst({ where: { id: params.id, parentId: auth.parentId } });
  if (!r || !r.dataEnc.length) return notFound();
  const bytes = Buffer.from(decryptJson<string>(r.dataEnc, r.id, key), "base64");
  await audit(auth.parentId, "passport.report.download", r.id);
  const ext = r.mime === "application/pdf" ? "pdf" : r.mime === "image/png" ? "png" : "jpg";
  const safeName = r.title.replace(/[^\p{L}\p{N} _-]/gu, "").trim().slice(0, 60) || "report";
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": r.mime,
      "Content-Disposition": `attachment; filename="report.${ext}"; filename*=UTF-8''${encodeURIComponent(safeName)}.${ext}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function DELETE(_req: Request, { params }: Params) {
  const auth = await requireFeature("passport");
  if ("response" in auth) return auth.response;
  const res = await prisma.bloomReport.deleteMany({ where: { id: params.id, parentId: auth.parentId } });
  if (!res.count) return notFound();
  await audit(auth.parentId, "passport.report.delete", params.id);
  return NextResponse.json({ ok: true });
}
