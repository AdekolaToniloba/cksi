/* Generic layout for published DB posts without a bespoke design, using the approved
   article markup from design-review/pages/screening-story.html. Body HTML is sanitised by the route. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { formatLongDate } from "@/components/cksi/format";
import { ArrowLeftIcon } from "@/components/cksi/icons";

export type ArticleLayoutProps = {
  title: string;
  category?: string | null;
  date?: Date | null;
  imageUrl?: string | null;
  excerpt?: string | null;
  html: string;
};

export function ArticleLayout({ title, category, date, imageUrl, excerpt, html }: ArticleLayoutProps) {
  const meta = ["CKSI", category, formatLongDate(date)].filter(Boolean).join(" · ");
  return (
    <article className="article">
      <div className="wrap copyhead">
        <Link className="back" href="/blog">
          <ArrowLeftIcon width="21" height="21" /> All stories
        </Link>
        <h1>{title}</h1>
        <div className="meta">{meta}</div>
      </div>
      {imageUrl && (
        <figure className="document wrap cover">
          <img className="photo" src={imageUrl} alt={title} decoding="async" loading="eager" />
        </figure>
      )}
      <div className="reading">
        {excerpt && <p className="lead">{excerpt}</p>}
        <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </article>
  );
}
