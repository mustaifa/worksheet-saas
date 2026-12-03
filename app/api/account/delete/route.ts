import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Deletes the signed-in account and everything in it: family profiles,
 * worksheets, Bloom routines, photos, voice clips and practice notes
 * (all linked records are removed by the database's ON DELETE CASCADE).
 * Body must be { confirm: "DELETE" }. An active paid subscription must be
 * cancelled first, so billing is never left running for a deleted account.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  if (body.confirm !== "DELETE") return NextResponse.json({ error: "Please type DELETE to confirm." }, { status: 400 });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { subscriptionStatus: true, stripeSubscriptionId: true },
  });
  if (!user) return NextResponse.json({ ok: true });
  if (user.stripeSubscriptionId && (user.subscriptionStatus === "active" || user.subscriptionStatus === "past_due")) {
    return NextResponse.json(
      { error: "Please cancel your subscription first (Dashboard → Manage billing), or email aethelsystems@gmail.com and we'll do both." },
      { status: 409 },
    );
  }

  await prisma.user.delete({ where: { id: userId } });
  console.info("Account deleted on request");
  return NextResponse.json({ ok: true });
}
