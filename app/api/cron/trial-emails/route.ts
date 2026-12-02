import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTrialReminderEmail, sendTrialEndedEmail } from "@/lib/email";
import { isFreeMode } from "@/lib/access";

// Must run on every request. Without this, Next.js treats the GET handler as
// static, executes it once at build time and serves that cached response —
// so the daily Vercel cron never actually ran.
export const dynamic = "force-dynamic";

// Accepts the secret either as "Authorization: Bearer <secret>" (sent automatically by
// Vercel Cron) or as ?key=<secret> (handy for a Hostinger hPanel cron job using wget/curl).
function isAuthorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true; // no secret configured yet — allow (dev/local convenience)
  if (req.headers.get("authorization") === `Bearer ${secret}`) return true;
  return new URL(req.url).searchParams.get("key") === secret;
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // During the free launch nobody's access ends, so "trial ending/ended"
  // emails would be wrong. Skip until paid plans are switched back on.
  if (isFreeMode()) {
    return NextResponse.json({ remindersSent: 0, endedEmailsSent: 0, skipped: "free mode" });
  }

  const now = new Date();
  const twoDaysFromNow = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

  // --- "2 days left" reminder ---
  const dueForReminder = await prisma.user.findMany({
    where: {
      subscriptionStatus: "trialing",
      trialEndsAt: { gt: now, lte: twoDaysFromNow },
      trialReminderSentAt: null,
    },
  });

  let remindersSent = 0;
  for (const user of dueForReminder) {
    const daysLeft = Math.max(1, Math.ceil((new Date(user.trialEndsAt).getTime() - now.getTime()) / (24 * 60 * 60 * 1000)));
    const result = await sendTrialReminderEmail(user.email, user.name, daysLeft);
    if (result.ok || result.skipped) {
      await prisma.user.update({ where: { id: user.id }, data: { trialReminderSentAt: now } });
      remindersSent++;
    }
  }

  // --- "trial ended" email ---
  const dueForEndedEmail = await prisma.user.findMany({
    where: {
      subscriptionStatus: "trialing",
      trialEndsAt: { lte: now },
      trialEndedEmailSentAt: null,
    },
  });

  let endedEmailsSent = 0;
  for (const user of dueForEndedEmail) {
    const result = await sendTrialEndedEmail(user.email, user.name);
    if (result.ok || result.skipped) {
      await prisma.user.update({ where: { id: user.id }, data: { trialEndedEmailSentAt: now } });
      endedEmailsSent++;
    }
  }

  return NextResponse.json({ remindersSent, endedEmailsSent });
}
