import type { Metadata } from "next";
import { Hero } from "@/components/marketing/hero";
import { Features } from "@/components/marketing/features";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { Benefits } from "@/components/marketing/benefits";
import { PricingPreview } from "@/components/marketing/pricing-preview";
import { FinalCta } from "@/components/marketing/final-cta";
import { INITIAL_CREDITS, SITE } from "@/lib/constants";
import { jsonLd, publicPageMetadata, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata({
  title: SITE.title,
  description: SITE.description,
  path: "/",
  absoluteTitle: true,
});

/** Structured data describing only what the product actually offers today (no ratings or prices). */
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE.name,
      url: `${SITE_URL}/`,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png`, width: 512, height: 512 },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE.name,
      url: `${SITE_URL}/`,
      description: SITE.description,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE.name,
      url: `${SITE_URL}/`,
      description: SITE.description,
      applicationCategory: "MultimediaApplication",
      operatingSystem: "Any (web browser)",
      browserRequirements: "Requires a modern web browser with JavaScript enabled.",
      featureList: ["AI Image Generator", "AI Video Generator", "AI Video Clipper"],
      image: `${SITE_URL}/og-image.jpg`,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
        description: `Free account with ${INITIAL_CREDITS} starter credits.`,
      },
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(STRUCTURED_DATA) }} />
      <Hero />
      <Features />
      <HowItWorks />
      <Benefits />
      <PricingPreview />
      <FinalCta />
    </>
  );
}
