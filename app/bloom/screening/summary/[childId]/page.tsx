import type { Metadata } from "next";
import { featurePage } from "@/lib/bloom/features";
import { BloomFooter, BloomHeader } from "@/components/bloom/BloomChrome";
import ScreeningSummary from "@/components/bloom/ScreeningSummary";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: "Screening summary | Aethel Bloom" }, robots: { index: false, follow: false } };

export default async function SummaryPage({ params }: { params: { childId: string } }) {
  await featurePage("screening");
  return (
    <>
      <BloomHeader signedIn />
      <main data-bloom data-bloom-page className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <ScreeningSummary childId={params.childId} />
      </main>
      <BloomFooter />
    </>
  );
}
