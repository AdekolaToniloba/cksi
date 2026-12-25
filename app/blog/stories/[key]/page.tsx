// Curated editorial articles from the approved HTML. Static site content: no DB lookup. DB posts stay on /blog/[slug].
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { generateMetadata as createMetadata } from "@/lib/seo";
import { CURATED_STORIES, getCuratedStory } from "@/components/cksi/designed-content";
import { curatedStorySeo } from "@/lib/seo-registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(CURATED_STORIES).map((key) => ({ key }));
}

interface Props {
  params: Promise<{ key: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const story = getCuratedStory(key);
  if (!story) return {};
  return createMetadata(curatedStorySeo(story));
}

export default async function CuratedStoryPage({ params }: Props) {
  const { key } = await params;
  const story = getCuratedStory(key);
  if (!story) notFound();
  const { Component } = story;
  return <Component />;
}
