import type { Metadata } from "next";
import ProgressSummary from "@/components/bloom/ProgressSummary";

export const metadata: Metadata = { title: { absolute: "Practice summary · Aethel Bloom" }, robots: { index: false, follow: false } };

export default function BloomSummaryPage({ params }: { params: { id: string } }) {
  return <ProgressSummary id={params.id} />;
}
