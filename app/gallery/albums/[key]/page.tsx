// Curated albums from the approved HTML. Static site content: no DB lookup. DB events stay on /gallery/[slug].
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { generateMetadata as createMetadata } from "@/lib/seo";
import { CURATED_ALBUMS, getCuratedAlbum } from "@/components/cksi/designed-content";
import { curatedAlbumSeo } from "@/lib/seo-registry";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(CURATED_ALBUMS).map((key) => ({ key }));
}

interface Props {
  params: Promise<{ key: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  const album = getCuratedAlbum(key);
  if (!album) return {};
  return createMetadata(curatedAlbumSeo(album));
}

export default async function CuratedAlbumPage({ params }: Props) {
  const { key } = await params;
  const album = getCuratedAlbum(key);
  if (!album) notFound();
  const { Component } = album;
  return <Component />;
}
