import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireFeature } from "@/lib/bloom/features";
import { badRequest } from "@/lib/bloom/server";
import { describeAnthropicError } from "@/lib/aiHealth";
import { BLOCKED_REPLY, cleanHistory, CRISIS_REPLY, GUIDE_DAILY_LIMIT, isCrisis, screenReply, systemPrompt } from "@/lib/bloom/guide";
import { ageInMonths } from "@/lib/screening/age";
import { ownChild } from "@/lib/screening/server";

export const dynamic = "force-dynamic";

/**
 * POST { messages: [{ role, content }], childId?, lang }
 * The conversation is not stored. Only a usage row (time + safety outcome) is kept.
 */
export async function POST(req: Request) {
  const auth = await requireFeature("guidance");
  if ("response" in auth) return auth.response;
  const body = await req.json().catch(() => ({}));
  const lang = body.lang === "ar" ? "ar" : "en";
  const messages = cleanHistory(body.messages);
  const last = messages[messages.length - 1];
  if (!last || last.role !== "user" || !last.content.trim()) return badRequest("Type a question first.");

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const used = await prisma.bloomGuideLog.count({ where: { parentId: auth.parentId, createdAt: { gte: since } } });
  if (used >= GUIDE_DAILY_LIMIT) return NextResponse.json({ error: "You've reached today's limit for Bloom Guide. Please try again tomorrow." }, { status: 429 });

  // 1. Crisis check on everything the parent wrote in this conversation's latest turn.
  if (isCrisis(last.content)) {
    await prisma.bloomGuideLog.create({ data: { parentId: auth.parentId, safety: "crisis_routed" } });
    return NextResponse.json({ reply: CRISIS_REPLY[lang], safety: "crisis" });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Bloom Guide is not connected to an AI provider yet (ANTHROPIC_API_KEY is missing)." }, { status: 503 });

  const child = body.childId ? await ownChild(auth.parentId, body.childId) : null;
  const age = child ? ageInMonths(child.birthMonth) : null;
  const model = process.env.BLOOM_GUIDE_MODEL || process.env.ANTHROPIC_MODEL || "claude-haiku-4-5-20251001";

  let reply = "";
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 900, system: systemPrompt(lang, age === null ? null : Math.floor(age / 12)), messages }),
    });
    if (!res.ok) {
      console.error("Bloom Guide API error:", await describeAnthropicError(res));
      return NextResponse.json({ error: "Bloom Guide is having trouble answering right now. Please try again later." }, { status: 502 });
    }
    const data = await res.json();
    reply = ((data.content || []) as { type: string; text?: string }[]).filter((b) => b.type === "text").map((b) => b.text || "").join("\n").trim();
  } catch (err) {
    console.error("Bloom Guide request failed:", err);
    return NextResponse.json({ error: "Could not reach Bloom Guide right now." }, { status: 502 });
  }

  // 3. Output check.
  const safe = screenReply(reply);
  await prisma.bloomGuideLog.create({ data: { parentId: auth.parentId, safety: safe ? "ok" : "output_blocked" } });
  return NextResponse.json({ reply: safe ?? BLOCKED_REPLY[lang], safety: safe ? "ok" : "blocked", remaining: GUIDE_DAILY_LIMIT - used - 1 });
}
