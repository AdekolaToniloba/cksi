/* A published DB story without a bespoke design, using the approved .field-feature markup
   from design-review/pages/stories.html. */
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { ArrowRightIcon } from "@/components/cksi/icons";

export type StoryFeaturePost = {
  slug: string;
  title: string;
  excerpt?: string | null;
  imageUrl?: string | null;
  category?: string | null;
};

export function StoryFeature({ post }: { post: StoryFeaturePost }) {
  return (
    <section className="wrap pad field-feature">
      <figure className="document ">
        {post.imageUrl && <img className="photo" src={post.imageUrl} alt={post.title} decoding="async" loading="lazy" />}
      </figure>
      <div>
        {post.category && <div className="eyebrow">{post.category}</div>}
        <h2>{post.title}</h2>
        {post.excerpt && <p>{post.excerpt}</p>}
        <Link href={"/blog/" + encodeURIComponent(post.slug)} className="textlink">
          <span>Read the story</span>
          <ArrowRightIcon width="21" height="21" />
        </Link>
      </div>
    </section>
  );
}
