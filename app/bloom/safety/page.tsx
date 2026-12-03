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
  openGraph: {
    type: "website",
    url: "/bloom/safety",
    siteName: "Aethel Bloom",
    title: "Bloom safety and privacy — how families stay in control",
    description: "What Aethel Bloom stores, who can see it, where it is kept and how to delete it.",
    images: [{ url: "/bloom/opengraph-image", width: 1200, height: 630, alt: "Aethel Bloom — calm, step-by-step picture routines for home practice" }],
  },
  twitter: { card: "summary_large_image", title: "Bloom safety and privacy", description: "What Aethel Bloom stores, who can see it, and how to delete it.", images: ["/bloom/opengraph-image"] },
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
