import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BloomFooter, BloomHeader } from "@/components/bloom/BloomChrome";
import BloomSafety from "@/components/bloom/BloomSafety";

export const metadata: Metadata = {
  title: { absolute: "Bloom safety and privacy — how families stay in control | Aethel Bloom" },
  description:
    "What Aethel Bloom stores, who can see it, where it is kept and how to delete it. Photos and voice are optional, private to your account and never sent to AI or analytics.",
  alternates: { canonical: "/bloom/safety" },
};

export default async function BloomSafetyPage() {
  const session = await getServerSession(authOptions).catch(() => null);
  return (
    <>
      <BloomHeader signedIn={!!session?.user} />
      <BloomSafety />
      <BloomFooter />
    </>
  );
}
