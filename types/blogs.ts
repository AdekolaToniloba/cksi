// types/blogs.ts
import type { Prisma } from "@prisma/client";
import type { z } from "zod";
import type { blogPostSchema } from "@/utils/validation";

// Validated input type (Zod inference)
export type BlogPostInput = z.infer<typeof blogPostSchema>;

// Output type (Database inference)
export type BlogPostWithAuthor = Prisma.BlogPostGetPayload<{
  include: { author: { select: { name: true; email: true; image: true } } };
}>;
