import { NextResponse } from "next/server";
import { FEATURES, visibleFeatures } from "@/lib/bloom/features";

export const dynamic = "force-dynamic";

/** The Bloom features the signed-in user may see (used to show navigation links). */
export async function GET() {
  const keys = await visibleFeatures();
  return NextResponse.json({ features: keys.map((k) => ({ key: k, path: FEATURES[k].path })) });
}
