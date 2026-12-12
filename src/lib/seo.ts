import type { Metadata } from "next";
import { SITE } from "@/lib/constants";

/**
 * Canonical public origin used for canonical URLs, Open Graph URLs, robots.txt and sitemap.xml.
 * Never derived from the request host or a platform preview URL, so every environment points
 * search engines at the real domain. Override with NEXT_PUBLIC_SITE_URL (no trailing slash needed).
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pixora.vinaycode.com").replace(/\/+$/, "");

/** Branded 1200x630 social preview image served from /public. */
export const OG_IMAGE = {
  url: "/og-image.jpg",
  width: 1200,
  height: 630,
  alt: "Pixora — AI image, video and clip studio",
  type: "image/jpeg",
} as const;

/** Public, indexable marketing pages. Keep in sync with src/app/(marketing) routes. */
export const PUBLIC_PAGES = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  // lastModified mirrors the "Last updated" date shown on each legal page; update both together.
  { path: "/terms", changeFrequency: "yearly", priority: 0.3, lastModified: "2026-11-11" },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3, lastModified: "2026-11-11" },
  { path: "/acceptable-use", changeFrequency: "yearly", priority: 0.3, lastModified: "2026-11-11" },
] as const satisfies ReadonlyArray<{
  path: string;
  changeFrequency: "weekly" | "yearly";
  priority: number;
  lastModified?: string;
}>;

/** Metadata that keeps a route (and its children) out of search results. */
export const NO_INDEX: Metadata["robots"] = { index: false, follow: false };

/**
 * Builds unique title/description/canonical/Open Graph/Twitter metadata for an indexable page.
 * Metadata is merged shallowly, so each page must restate the full openGraph/twitter objects.
 */
export function publicPageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  /** Use the title as-is instead of applying the root "%s · Pixora" template. */
  absoluteTitle?: boolean;
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${SITE.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE.name,
      locale: "en_US",
      url: path,
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE.url],
    },
  };
}

/** Serialises JSON-LD for a <script> tag, escaping "<" so content can never close the tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
