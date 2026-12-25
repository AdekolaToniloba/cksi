// Curated editorial articles from the approved HTML. Static site content: no DB lookup. DB posts stay on /blog/[slug].
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { generateMetadata as createMetadata } from "@/lib/seo";
import { CURATED_STORIES, STORY_BASE, getCuratedStory } from "@/components/cksi/designed-content";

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
  return createMetadata({
    title: `${story.title} | CKSI`,
    description: story.description,
    url: STORY_BASE + story.key,
    image: story.image,
    type: "article",
  });
}

export default async function CuratedStoryPage({ params }: Props) {
  const { key } = await params;
  const story = getCuratedStory(key);
  if (!story) notFound();
  const { Component } = story;
  return <Component />;
}
