import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, badRequest, cleanText } from "@/lib/bloom/server";
import { instrumentReady } from "@/lib/screening/gate";
import { AREAS, RESPONDENTS, latestPublishedVersion, oneOf, requireAdmin } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

/** Admin: every instrument with its release-gate status. */
export async function GET() {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  const rows = await prisma.screeningInstrument.findMany({
    orderBy: [{ area: "asc" }, { name: "asc" }],
    include: { versions: { select: { id: true, version: true, publishedAt: true, languagesApproved: true }, orderBy: { version: "desc" } } },
  });
  const instruments = await Promise.all(
    rows.map(async (r) => {
      const published = await latestPublishedVersion(r.id);
      return { ...r, gate: instrumentReady(r, published) };
    }),
  );
  return NextResponse.json({ instruments });
}

/** Admin: register a new instrument. It always starts as a hidden draft. */
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  const body = await req.json().catch(() => ({}));
  const key = cleanText(body.key, 64).toLowerCase();
  const name = cleanText(body.name, 160);
  const minAgeMonths = Number(body.minAgeMonths);
  const maxAgeMonths = Number(body.maxAgeMonths);

  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(key)) return badRequest("Key: lowercase letters, digits and dashes.");
  if (!name) return badRequest("Name is required.");
  if (!oneOf(AREAS, body.area)) return badRequest("Unknown area.");
  if (!oneOf(RESPONDENTS, body.respondent)) return badRequest("Unknown respondent.");
  if (!Number.isInteger(minAgeMonths) || !Number.isInteger(maxAgeMonths) || minAgeMonths < 0 || maxAgeMonths < minAgeMonths || maxAgeMonths > 252) {
    return badRequest("Age range must be whole months, 0–252, min ≤ max.");
  }
  if (await prisma.screeningInstrument.findUnique({ where: { key }, select: { id: true } })) {
    return badRequest("An instrument with this key already exists.");
  }

  const instrument = await prisma.screeningInstrument.create({
    data: { key, name, area: body.area, respondent: body.respondent, minAgeMonths, maxAgeMonths, status: "draft", licenceStatus: "unknown" },
  });
  await audit(auth.adminId, "instrument.create", instrument.id);
  return NextResponse.json({ instrument });
}
