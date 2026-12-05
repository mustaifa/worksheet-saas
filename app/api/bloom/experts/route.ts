import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";

export const dynamic = "force-dynamic";

/** Active professionals for parents. Verification details stay internal; parents see only verified yes/no. */
export async function GET() {
  const auth = await requireFeature("experts");
  if ("response" in auth) return auth.response;
  const experts = await prisma.bloomProfessional.findMany({
    where: { active: true },
    orderBy: [{ verified: "desc" }, { name: "asc" }],
    select: { id: true, name: true, role: true, city: true, country: true, languages: true, bio: true, contactUrl: true, verified: true },
  });
  return NextResponse.json({ experts });
}
