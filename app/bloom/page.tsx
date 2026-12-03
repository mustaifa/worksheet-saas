import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BloomFooter, BloomHeader } from "@/components/bloom/BloomChrome";
import BloomHome from "@/components/bloom/BloomHome";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_URL } from "@/lib/site";

const TITLE = "Aethel Bloom — Picture Routines for Children with Special Needs (English & Arabic)";
const SHARE_TITLE = "Aethel Bloom — everyday routines, one small step at a time";
const DESCRIPTION =
  "Build calm, step-by-step picture routines with your own photos and your own voice. Practise brushing teeth, dressing, bedtime and more at home. English and Arabic. Free, no ads.";

export const metadata: Metadata = {
  // absolute: keep "| Practice Sheet" off Bloom's title
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/bloom" },
  openGraph: {
    type: "website",
    url: "/bloom",
    siteName: "Aethel Bloom",
    title: SHARE_TITLE,
    description: DESCRIPTION,
    locale: "en_US",
    alternateLocale: ["ar_SA"],
  },
  twitter: { card: "summary_large_image", title: SHARE_TITLE, description: DESCRIPTION },
};

export default async function BloomPage() {
  // Knowing the sign-in state on the server means the first paint already shows
  // the right buttons, instead of a "Loading…" line.
  const session = await getServerSession(authOptions).catch(() => null);
  const signedIn = !!session?.user;
  return (
    <>
      {/* Only facts that are true: free, web, English and Arabic. No ratings or reviews. */}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Aethel Bloom",
          url: `${SITE_URL}/bloom`,
          applicationCategory: "EducationalApplication",
          operatingSystem: "Web",
          inLanguage: ["en", "ar"],
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          description: DESCRIPTION,
          publisher: { "@type": "Organization", name: "Aethel Systems", url: SITE_URL },
        }}
      />
      <BloomHeader signedIn={signedIn} />
      <BloomHome signedIn={signedIn} />
      <BloomFooter />
    </>
  );
}
