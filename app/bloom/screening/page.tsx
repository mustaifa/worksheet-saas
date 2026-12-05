import type { Metadata } from "next";
import { featurePage } from "@/lib/bloom/features";
import { BloomFooter, BloomHeader } from "@/components/bloom/BloomChrome";
import ScreeningCentre from "@/components/bloom/ScreeningCentre";

export const metadata: Metadata = {
  title: { absolute: "Bloom Child Screening Centre — guided screening, not diagnosis | Aethel Bloom" },
  description:
    "A calm, guided place for parents to organise what they notice about their child using recognised questionnaires, reviewed by clinicians, in English and Arabic. Screening is not a diagnosis.",
  alternates: { canonical: "/bloom/screening" },
  // Not indexed until the first questionnaire is approved and live.
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ScreeningCentrePage() {
  await featurePage("screening"); // 404 unless this account may see the Screening Centre
  return (
    <>
      <BloomHeader signedIn />
      <ScreeningCentre signedIn />
      <BloomFooter />
    </>
  );
}
