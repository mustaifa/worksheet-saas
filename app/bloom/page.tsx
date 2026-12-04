import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BloomFooter, BloomHeader } from "@/components/bloom/BloomChrome";
import BloomHome from "@/components/bloom/BloomHome";
import JsonLd from "@/components/seo/JsonLd";
import { SITE_URL } from "@/lib/site";

const TITLE = "Aethel Bloom — Private Picture Routines for Everyday Tasks (English & Arabic)";
const SHARE_TITLE = "Aethel Bloom — everyday routines, one small step at a time";
const DESCRIPTION =
  "Calm, step-by-step picture routines for brushing teeth, dressing, bedtime and more, for children with special needs and any child who benefits from clear steps. Built-in pictures, your own photos and optional voice. Free, private, English and Arabic.";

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
