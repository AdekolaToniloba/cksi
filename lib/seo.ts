// utils/seo.ts
import type { Metadata } from "next";

export const SITE_URL = "https://cksi.org";
export const SITE_NAME = "Couples and Kids Social Initiatives";
export const SITE_DESCRIPTION =
  "Sickle cell awareness, advocacy and community support for children and families in Nigeria.";
export const DEFAULT_IMAGE = `${SITE_URL}/cksi-logo.png`;

export function siteUrl(path: string = "/"): string {
  const url = new URL(path, SITE_URL);
  // Canonicals always use the production origin, without tracking parameters.
  return new URL(url.pathname, SITE_URL).href;
}

interface SEOConfig {
  title: string;
  description: string;
  keywords?: string[];
  image?: string;
  url?: string;
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  index?: boolean;
  follow?: boolean;
}

export function generateMetadata(config: SEOConfig): Metadata {
  const {
    title,
    description,
    keywords = [],
    image = DEFAULT_IMAGE,
    url = SITE_URL,
    type = "website",
    publishedTime,
    modifiedTime,
    authors = ["CKSI Team"],
    index = true,
    follow = true,
  } = config;

  const fullTitle = title.includes("CKSI") ? title : `${title} - CKSI`;
  const canonical = siteUrl(url);
  const imageUrl = new URL(image, SITE_URL).href;

  return {
    title: { absolute: fullTitle },
    description,
    keywords: keywords.length ? keywords : undefined,
    authors: authors.map((name) => ({ name })),
    creator: "CKSI",
    publisher: "CKSI",
    applicationName: "CKSI",
    icons: { icon: [{ url: "/cksi-logo.png", type: "image/png", sizes: "500x500" }] },

    openGraph: {
      title: fullTitle,
      description,
      url: canonical,
      siteName: SITE_NAME,
      images: [
        {
          url: imageUrl,
          ...(imageUrl === DEFAULT_IMAGE ? { width: 500, height: 500 } : {}),
          alt: title,
        },
      ],
      locale: "en_NG",
      type,
      ...(type === "article" ? { publishedTime, modifiedTime, authors } : {}),
    },

    twitter: {
      card: imageUrl === DEFAULT_IMAGE ? "summary" : "summary_large_image",
      title: fullTitle,
      description,
      images: [{ url: imageUrl, alt: title }],
    },

    robots: {
      index,
      follow,
      googleBot: {
        index,
        follow,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },

    alternates: {
      canonical,
    },

    category: "Non-profit Organization",
  };
}

export function generateStructuredData(
  type: "Organization" | "Article" | "Event",
  data: Record<string, unknown>
): Record<string, unknown> {
  const baseData = {
    "@context": "https://schema.org",
  };

  switch (type) {
    case "Organization":
      return {
        ...baseData,
        "@type": "Organization",
        "@id": `${SITE_URL}/#organization`,
        name: SITE_NAME,
        alternateName: "CKSI",
        url: SITE_URL,
        logo: DEFAULT_IMAGE,
        description: SITE_DESCRIPTION,
        foundingDate: "2010",
        ...data,
      };

    case "Article":
      return {
        ...baseData,
        "@type": "Article",
        headline: data.title,
        description: data.description,
        author: {
          "@type": data.author && data.author !== "CKSI Team" ? "Person" : "Organization",
          name: data.author || "CKSI Team",
        },
        publisher: {
          "@type": "Organization",
          "@id": `${SITE_URL}/#organization`,
          name: SITE_NAME,
          logo: {
            "@type": "ImageObject",
            url: DEFAULT_IMAGE,
          },
        },
        datePublished: data.publishedAt,
        dateModified: data.updatedAt,
        mainEntityOfPage: data.url,
        image: data.image,
      };

    case "Event":
      return {
        ...baseData,
        "@type": "Event",
        name: data.title,
        description: data.description,
        startDate: data.startDate,
        endDate: data.endDate,
        location: {
          "@type": "Place",
          name: data.location,
          address: data.address,
        },
        organizer: {
          "@type": "Organization",
          name: "CKSI",
          url: SITE_URL,
        },
        image: data.image,
      };

    default:
      return baseData;
  }
}

/** Prevent user-authored titles/content from closing a JSON-LD script element. */
export function serializeStructuredData(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
