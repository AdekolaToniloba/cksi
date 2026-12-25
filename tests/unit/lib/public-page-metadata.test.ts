import { describe, expect, it } from "vitest";
import { articleMetadata, blogIndexMetadata } from "@/lib/public-seo";

const post = {
  status: "PUBLISHED", title: "Community news", slug: "community-news",
  excerpt: "A community update", imageUrl: "https://res.cloudinary.com/example/image.jpg",
  tags: ["awareness"], publishedAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-02"), author: { name: "Example Author" },
};

describe("dynamic public page metadata", () => {
  it("does not expose draft article titles, excerpts or images in metadata", () => {
    const metadata = articleMetadata({ ...post, status: "DRAFT", title: "Private draft", excerpt: "Private text" });
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(JSON.stringify(metadata)).not.toContain("Private");
  });

  it("adds canonical, author, dates and social tags for published articles", () => {
    const metadata = articleMetadata(post);
    expect(metadata.alternates?.canonical).toBe("https://cksi.org/blog/community-news");
    expect(metadata.openGraph).toMatchObject({ type: "article", authors: ["Example Author"], modifiedTime: "2026-01-02T00:00:00.000Z" });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image" });
  });

  it("marks missing articles noindex", () => {
    expect(articleMetadata(null).robots).toEqual({ index: false, follow: false });
  });

  it("keeps internal search/filter pages out of the index", () => {
    for (const query of [{ q: "awareness" }, { category: "health" }]) {
      const metadata = blogIndexMetadata(query);
      expect(metadata.robots).toEqual({ index: false, follow: true });
      expect(metadata.alternates?.canonical).toBe("https://cksi.org/blog");
    }
  });

  it("uses self-canonicals for actual pagination and strips unrelated query parameters", () => {
    const metadata = blogIndexMetadata({ page: "2" });
    expect(metadata.alternates?.canonical).toBe("https://cksi.org/blog?page=2");
    expect(metadata.openGraph).toMatchObject({ url: "https://cksi.org/blog?page=2" });
    expect(metadata.robots).toMatchObject({ index: true });
  });
});
