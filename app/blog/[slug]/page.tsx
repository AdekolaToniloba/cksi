// DB-backed stories (ArticleLayout). Curated articles from the approved HTML live at /blog/stories/<key>.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import sanitizeHtml from "sanitize-html";
import { prisma } from "@/lib/prisma";
import { generateStructuredData, siteUrl } from "@/lib/seo";
import { articleMetadata } from "@/lib/public-seo";
import { StructuredData } from "@/components/seo/structured-data";
import { ArticleLayout } from "@/components/cksi/article-layout";

// Historic database posts are read-only (PUBLISHING.md). Render each post on
// its first request and reuse it for up to a minute instead of querying the
// database and sanitising the HTML on every view. The window matches the
// withdrawal promise in PUBLISHING.md, the same one gallery media already has.
// No paths are built at build time, so builds still need no database.
export const revalidate = 60;
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  return [];
}

const getPost = cache((slug: string) =>
  prisma.blogPost.findUnique({
    where: { slug },
    include: { author: { select: { name: true, image: true } } },
  }),
);

// Same sanitiser configuration as the previous blog post page.
const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2", "span", "div"]),
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    "*": ["class", "style"],
    img: ["src", "alt", "width", "height"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
};

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return articleMetadata(await getPost(slug));
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post || (post.status !== "PUBLISHED" && process.env.NODE_ENV === "production")) notFound();

  return (
    <>
      {post.status === "PUBLISHED" && (
        <StructuredData
          data={generateStructuredData("Article", {
            title: post.title,
            description: post.excerpt,
            author: post.author.name || "CKSI Team",
            publishedAt: post.publishedAt?.toISOString(),
            updatedAt: post.updatedAt.toISOString(),
            url: siteUrl(`/blog/${encodeURIComponent(post.slug)}`),
            image: post.imageUrl || undefined,
          })}
        />
      )}
      <ArticleLayout
        title={post.title}
        category={post.category}
        date={post.publishedAt ?? post.createdAt}
        imageUrl={post.imageUrl}
        excerpt={post.excerpt}
        html={sanitizeHtml(post.content, SANITIZE_OPTIONS)}
      />
    </>
  );
}
