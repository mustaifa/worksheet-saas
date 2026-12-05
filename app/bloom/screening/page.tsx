import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BloomFooter, BloomHeader } from "@/components/bloom/BloomChrome";
import ScreeningCentre from "@/components/bloom/ScreeningCentre";

export const metadata: Metadata = {
  title: { absolute: "Bloom Child Screening Centre — guided screening, not diagnosis | Aethel Bloom" },
  description:
    "A calm, guided place for parents to organise what they notice about their child using recognised questionnaires, reviewed by clinicians, in English and Arabic. Screening is not a diagnosis.",
  alternates: { canonical: "/bloom/screening" },
  // Not indexed until the first questionnaire is approved and live.
  robots: { index: false, follow: true },
};

export default async function ScreeningCentrePage() {
  const session = await getServerSession(authOptions).catch(() => null);
  return (
    <>
      <BloomHeader signedIn={!!session?.user} />
      <ScreeningCentre signedIn={!!session?.user} />
      <BloomFooter />
    </>
  );
}
