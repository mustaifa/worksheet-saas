import { prisma } from "@/lib/prisma";
import { audiences } from "@/lib/bloom/features";
import { ageInMonths } from "./age";
import { instrumentReady } from "./gate";
import { hashToken, inviteState, isWellFormedToken } from "./invite";
import { hasConsent } from "./store";

/**
 * Looks up a teacher link. Returns only what the teacher needs: the child's first
 * name, an age in years, and the questionnaire. Never the parent's details,
 * other children or other results.
 */
export async function loadInvite(token: unknown) {
  if (!isWellFormedToken(token)) return { error: "invalid" as const };
  const a = await audiences();
  if (a.screening === "off") return { error: "invalid" as const };

  const invite = await prisma.screeningInvite.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      child: { select: { id: true, name: true, birthMonth: true } },
      version: { include: { instrument: true } },
    },
  });
  if (!invite) return { error: "invalid" as const };
  const state = inviteState(invite);
  if (state !== "valid") return { error: state };
  if (!(await hasConsent(invite.parentId, invite.childId))) return { error: "revoked" as const };
  if (!instrumentReady(invite.version.instrument, invite.version).ok) return { error: "paused" as const };

  const age = ageInMonths(invite.child.birthMonth);
  return {
    invite,
    child: { firstName: invite.child.name.split(/\s+/)[0], ageYears: age === null ? null : Math.floor(age / 12) },
  };
}
