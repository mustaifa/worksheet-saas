import type { Metadata } from "next";
import { featurePage } from "@/lib/bloom/features";
import { BloomFooter, BloomHeader } from "@/components/bloom/BloomChrome";
import Passport from "@/components/bloom/Passport";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { absolute: "Development Passport | Aethel Bloom" }, robots: { index: false, follow: false } };

export default async function Page() {
  await featurePage("passport");
  return (
    <>
      <BloomHeader signedIn />
      <main data-bloom data-bloom-page className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <Passport />
      </main>
      <BloomFooter />
    </>
  );
}
