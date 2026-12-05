import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, badRequest } from "@/lib/bloom/server";
import { audiences, FEATURES, FEATURE_KEYS, isAudience, isFeatureKey } from "@/lib/bloom/features";
import { requireAdmin } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

/** Admin: every feature switch, plus the pilot families. */
export async function GET() {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const a = await audiences();
  const pilots = await prisma.user
    .findMany({ where: { bloomPilot: true }, select: { id: true, email: true, name: true }, orderBy: { email: "asc" } })
    .catch(() => []);
  return NextResponse.json({
    features: FEATURE_KEYS.map((k) => ({ key: k, name: FEATURES[k].name, path: FEATURES[k].path, audience: a[k] })),
    pilots,
  });
}

/**
 * Admin: { feature, audience } changes a switch; { pilotEmail, pilot: true|false } adds or removes a pilot family.
 * Going "public" needs { confirm: "PUBLIC" }. Screening questionnaires stay gated one by one
 * by the release gate even when the Screening Centre itself is public.
 */
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));

  if (body.feature !== undefined) {
    if (!isFeatureKey(body.feature) || !isAudience(body.audience)) return badRequest("Unknown feature or audience.");
    if (body.audience === "public" && body.confirm !== "PUBLIC") return badRequest("Type PUBLIC to confirm opening this feature to every parent.");
    await prisma.bloomFeatureSetting.upsert({
      where: { key: body.feature },
      create: { key: body.feature, audience: body.audience, updatedBy: auth.adminId },
      update: { audience: body.audience, updatedBy: auth.adminId },
    });
    await audit(auth.adminId, `feature.${body.feature}.${body.audience}`, null);
    return NextResponse.json({ ok: true });
  }

  if (typeof body.pilotEmail === "string") {
    const email = body.pilotEmail.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) return badRequest("No account with that email. Ask the family to sign up first.");
    await prisma.user.update({ where: { id: user.id }, data: { bloomPilot: body.pilot === true } });
    await audit(auth.adminId, body.pilot === true ? "pilot.add" : "pilot.remove", user.id);
    return NextResponse.json({ ok: true });
  }

  return badRequest("Nothing to change.");
}
