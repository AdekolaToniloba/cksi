/* Curated static content from the approved HTML (routes.json keys). These pages are site content, not DB records:
   they live at /gallery/albums/<key> and /blog/stories/<key> and never query the database. DB records keep
   /gallery/[slug] and /blog/[slug]. `sourceSlug` is the slug the original site used, so DB copies can be deduped. */
import type { ComponentType } from "react";
import { ScreeningStoryPage } from "./pages/screening-story";
import { FamiliesStoryPage } from "./pages/families-story";
import { WalkPage } from "./pages/walk";
import { IwayaPage } from "./pages/iwaya";
import { UnilagPage } from "./pages/unilag";
import { IgandoPage } from "./pages/igando";
import { YabaPage } from "./pages/yaba";
import { LasuPage } from "./pages/lasu";
import { QuizPage } from "./pages/quiz";

export type CuratedEntry = {
  key: string;
  sourceSlug: string;
  title: string;
  description: string;
  /** Social preview image (raster only). */
  image?: string;
  /** Lower-cased text used by /blog search and category filters. */
  search: string;
  category: string;
  Component: ComponentType;
};

export const ALBUM_BASE = "/gallery/albums/";
export const STORY_BASE = "/blog/stories/";

export const CURATED_ALBUMS = {
  walk: {
    key: "walk",
    sourceSlug: "red-umbrella-walk-2025",
    title: "Red Umbrella Walk",
    description: "On 22 June 2024, CKSI joined sickle cell advocates under red umbrellas in the streets of Lagos to stop the stigma.",
    image: "/cksi/archive-217.jpg",
    search: "red umbrella walk lagos stigma",
    category: "Advocacy",
    Component: WalkPage,
  },
  igando: {
    key: "igando",
    sourceSlug: "igando",
    title: "A sign in Igando",
    description: "Photographs from the Red Campus Tour stop in Igando, Lagos.",
    image: "/cksi/medium-389.jpg",
    search: "red campus tour igando",
    category: "Red Campus Tour",
    Component: IgandoPage,
  },
  iwaya: {
    key: "iwaya",
    sourceSlug: "iwaya-genotype-testing",
    title: "A day in Iwaya",
    description: "Photographs and a short film from CKSI's community genotype testing day in Iwaya, Lagos, on 25 May 2025.",
    image: "/cksi/medium-463.jpg",
    search: "iwaya lagos genotype testing community",
    category: "Community testing",
    Component: IwayaPage,
  },
  yaba: {
    key: "yaba",
    sourceSlug: "yaba",
    title: "A classroom in Yaba",
    description: "Photographs and a short film from the Red Campus Tour at the College of Health Technology, Yaba.",
    image: "/cksi/medium-725.jpg",
    search: "red campus tour yaba classroom",
    category: "Red Campus Tour",
    Component: YabaPage,
  },
  lasu: {
    key: "lasu",
    sourceSlug: "lasu",
    title: "On air at LASU",
    description: "Photographs from the Red Campus Tour radio conversation at Lagos State University.",
    image: "/cksi/medium-263.jpg",
    search: "red campus tour lasu lagos state university radio",
    category: "Red Campus Tour",
    Component: LasuPage,
  },
  unilag: {
    key: "unilag",
    sourceSlug: "unilag-free-genotype-testing",
    title: "Testing day at UNILAG",
    description: "Open discussion and free genotype testing with CKSI at the University of Lagos.",
    image: "/cksi/medium-786.jpg",
    search: "unilag university of lagos genotype testing",
    category: "Community testing",
    Component: UnilagPage,
  },
  quiz: {
    key: "quiz",
    sourceSlug: "quiz",
    title: "The school quiz and debate",
    description: "Students, hosts and guests at CKSI's World Sickle Cell Day school quiz and debate.",
    image: "/cksi/medium-150.jpg",
    search: "world sickle cell day schools quiz debate",
    category: "Schools",
    Component: QuizPage,
  },
} satisfies Record<string, CuratedEntry>;

export const CURATED_STORIES = {
  "families-story": {
    key: "families-story",
    sourceSlug: "building-stronger-families-our-fight-against-sickle-cell",
    title: "Back in class",
    description: "A five-year-old kept missing school. His parents needed help finding a specialist and paying for medicine.",
    search: "back in class family story lagos school specialist medicine",
    category: "Family story",
    Component: FamiliesStoryPage,
  },
  "screening-story": {
    key: "screening-story",
    sourceSlug: "bridging-the-gap-cksi-brings-critical-genetic-testing-to-iwaya-community",
    title: "What happens after a genotype test?",
    description: "In March 2025, a medical team brought screening and counselling into Iwaya. Read how they helped residents plan their next steps.",
    image: "/cksi/medium-489.jpg",
    search: "what happens after a genotype test iwaya community testing screening counselling",
    category: "Community testing",
    Component: ScreeningStoryPage,
  },
} satisfies Record<string, CuratedEntry>;

export type AlbumKey = keyof typeof CURATED_ALBUMS;
export type StoryKey = keyof typeof CURATED_STORIES;

export const albumPath = (key: AlbumKey) => ALBUM_BASE + key;
export const storyPath = (key: StoryKey) => STORY_BASE + key;

/** Exact totals from the approved gallery.html collection bar. */
export const CURATED_ALBUM_TOTALS = { albums: 7, frames: 102, films: 3 } as const;

export const CURATED_ALBUM_SOURCE_SLUGS: readonly string[] = Object.values(CURATED_ALBUMS).map((entry) => entry.sourceSlug);
export const CURATED_STORY_SOURCE_SLUGS: readonly string[] = Object.values(CURATED_STORIES).map((entry) => entry.sourceSlug);

export function getCuratedAlbum(key: string): CuratedEntry | undefined {
  return Object.prototype.hasOwnProperty.call(CURATED_ALBUMS, key) ? CURATED_ALBUMS[key as AlbumKey] : undefined;
}

export function getCuratedStory(key: string): CuratedEntry | undefined {
  return Object.prototype.hasOwnProperty.call(CURATED_STORIES, key) ? CURATED_STORIES[key as StoryKey] : undefined;
}
