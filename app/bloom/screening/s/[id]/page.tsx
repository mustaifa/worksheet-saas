import type { Metadata } from "next";
import { featurePage } from "@/lib/bloom/features";
import { BloomFooter, BloomHeader } from "@/components/bloom/BloomChrome";
import QuestionnaireRunner from "@/components/bloom/QuestionnaireRunner";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: "Questionnaire | Aethel Bloom" }, robots: { index: false, follow: false } };

export default async function QuestionnairePage({ params }: { params: { id: string } }) {
  await featurePage("screening");
  return (
    <>
      <BloomHeader signedIn />
      <main data-bloom data-bloom-page className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <QuestionnaireRunner id={params.id} />
      </main>
      <BloomFooter />
    </>
  );
}
