import type { Metadata } from "next";
import { generateMetadata, SITE_URL } from "@/lib/seo";

export const PUBLIC_PAGES = {
  "/": {
    title: "CKSI | Sickle Cell Awareness and Family Support in Nigeria",
    description: "Couples and Kids Social Initiatives supports people affected by sickle cell disorder in Nigeria through awareness, genotype education, advocacy and family support.",
  },
  "/about": {
    title: "About CKSI | Our Mission and Sickle Cell Advocacy",
    description: "Learn about CKSI's mission, history and commitment to sickle cell awareness, compassionate care and stronger communities across Nigeria.",
  },
  "/about/leadership": {
    title: "Our Leadership and Board | CKSI",
    description: "Meet the team and board guiding Couples and Kids Social Initiatives in sickle cell advocacy, community education and family support in Nigeria.",
  },
  "/about/faq": {
    title: "Frequently Asked Questions | CKSI",
    description: "Find answers about CKSI, sickle cell disorder, our community programs, donations, volunteering and ways to get involved.",
  },
  "/work": {
    title: "Our Work in Nigerian Communities | CKSI",
    description: "Explore CKSI's work in health advocacy, education and community support, helping people and families affected by sickle cell disorder in Nigeria.",
  },
  "/work/places": {
    title: "Where We Work | CKSI Community Outreach",
    description: "Discover the communities where CKSI carries out outreach, health education and community initiatives in Nigeria.",
  },
  "/programs": {
    title: "Our Health, Education and Family Programs | CKSI",
    description: "Explore CKSI's healthcare, education, family support and community development programs for children and families across Nigeria.",
  },
  "/gallery": {
    title: "Community Events, Photos and Videos | CKSI Gallery",
    description: "See photos and videos from CKSI's outreach, awareness activities and community events supporting children and families in Nigeria.",
  },
  "/blog": {
    title: "Stories, News and Sickle Cell Awareness | CKSI Blog",
    description: "Read CKSI's latest stories, organisation news and updates on sickle cell awareness, community outreach and family support in Nigeria.",
  },
  "/contact": {
    title: "Contact Our Team | CKSI",
    description: "Contact Couples and Kids Social Initiatives about our programs, sickle cell advocacy, volunteering, donations or partnership opportunities.",
  },
  "/donate": {
    title: "Donate to Sickle Cell Awareness and Family Support | CKSI",
    description: "Support CKSI's sickle cell awareness, advocacy and community programs. Help improve the lives of children and families affected by sickle cell disorder in Nigeria.",
  },
  "/volunteer": {
    title: "Volunteer for Community Outreach in Nigeria | CKSI",
    description: "Volunteer with CKSI and contribute your skills to sickle cell awareness, health education and community support for children and families in Nigeria.",
  },
  "/partnerships": {
    title: "Partner with CKSI | Community and Corporate Partnerships",
    description: "Partner with CKSI to support sickle cell advocacy, health education and community initiatives. Explore collaboration opportunities for businesses and organisations.",
  },
} as const;

export type PublicPagePath = keyof typeof PUBLIC_PAGES;

export function publicPageMetadata(path: PublicPagePath): Metadata {
  return generateMetadata({ ...PUBLIC_PAGES[path], url: path });
}

export function blogIndexMetadata(query: { q?: string; category?: string; page?: string }): Metadata {
  const metadata = publicPageMetadata("/blog");
  if (query.q || query.category) {
    return { ...metadata, robots: { index: false, follow: true } };
  }
  const page = Number(query.page);
  if (Number.isInteger(page) && page > 1) {
    const title = `Stories and News — Page ${page} | CKSI Blog`;
    const url = `${SITE_URL}/blog?page=${page}`;
    return {
      ...metadata,
      title: { absolute: title },
      alternates: { canonical: url },
      openGraph: { ...metadata.openGraph, title, url },
      twitter: { ...metadata.twitter, title },
    };
  }
  return metadata;
}

interface ArticleMetadataInput {
  status: string;
  title: string;
  slug: string;
  excerpt: string;
  imageUrl: string | null;
  tags: string[];
  publishedAt: Date | null;
  updatedAt: Date;
  author: { name: string | null };
}

export function articleMetadata(post: ArticleMetadataInput | null): Metadata {
  if (!post || post.status !== "PUBLISHED") {
    return { title: "Post Not Found | CKSI", robots: { index: false, follow: false } };
  }
  return generateMetadata({
    title: post.title,
    description: post.excerpt,
    url: `/blog/${encodeURIComponent(post.slug)}`,
    image: post.imageUrl || undefined,
    type: "article",
    publishedTime: post.publishedAt?.toISOString(),
    modifiedTime: post.updatedAt.toISOString(),
    authors: [post.author.name || "CKSI Team"],
    keywords: post.tags,
  });
}
