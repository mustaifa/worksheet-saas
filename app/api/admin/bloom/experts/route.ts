import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, badRequest, notFound } from "@/lib/bloom/server";
import { cleanExpert } from "@/lib/bloom/experts";
import { requireAdmin } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

/** Admin: all professionals, including inactive ones. */
export async function GET() {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const experts = await prisma.bloomProfessional.findMany({ orderBy: [{ role: "asc" }, { name: "asc" }] });
  return NextResponse.json({ experts });
}

/** Admin: add a professional (body as in lib/bloom/experts.ts). */
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const data = cleanExpert(await req.json().catch(() => ({})));
  if (!data.name || !data.role) return badRequest("Name and role are required.");
  const { role, ...rest } = data;
  const expert = await prisma.bloomProfessional.create({ data: { ...rest, role, verifiedAt: data.verified ? new Date() : null } });
  await audit(auth.adminId, data.verified ? "expert.create.verified" : "expert.create", expert.id);
  return NextResponse.json({ expert });
}

/** Admin: update { id, ...fields }. Turning "verified" on needs verification notes. */
export async function PATCH(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const existing = typeof body.id === "string" ? await prisma.bloomProfessional.findUnique({ where: { id: body.id } }) : null;
  if (!existing) return notFound();
  const data = cleanExpert({ ...existing, ...body });
  if (body.verified === true && !data.verified) return badRequest("Record what was checked (at least a sentence) before marking as verified.");
  if (!data.name || !data.role) return badRequest("Name and role are required.");
  const { role, ...rest } = data;
  const expert = await prisma.bloomProfessional.update({
    where: { id: existing.id },
    data: { ...rest, role, verifiedAt: data.verified ? existing.verifiedAt ?? new Date() : null },
  });
  if (expert.verified !== existing.verified) await audit(auth.adminId, expert.verified ? "expert.verify" : "expert.unverify", expert.id);
  return NextResponse.json({ expert });
}

/** Admin: DELETE { id } */
export async function DELETE(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const res = await prisma.bloomProfessional.deleteMany({ where: { id: typeof body.id === "string" ? body.id : "" } });
  if (!res.count) return notFound();
  await audit(auth.adminId, "expert.delete", body.id);
  return NextResponse.json({ ok: true });
}
