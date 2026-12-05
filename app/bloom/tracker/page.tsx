import type { Metadata } from "next";
import { featurePage } from "@/lib/bloom/features";
import { BloomFooter, BloomHeader } from "@/components/bloom/BloomChrome";
import Tracker from "@/components/bloom/Tracker";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: "Daily tracker | Aethel Bloom" }, robots: { index: false, follow: false } };

export default async function Page() {
  await featurePage("tracker");
  return (
    <>
      <BloomHeader signedIn />
      <main data-bloom data-bloom-page className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <Tracker />
      </main>
      <BloomFooter />
    </>
  );
}
