import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const list = z
  .union([z.string(), z.array(z.string()), z.null()])
  .optional()
  .transform((v) => (v == null ? [] : Array.isArray(v) ? v : [v]));

const posts = defineCollection({
  loader: glob({
    pattern: '*.md',
    base: './src/content/posts',
    // The file name is the URL slug, exactly as Hexo used it (case included):
    // /2020/12/29/automatically-detect-banned-Instagram-hashtags/
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    tags: list,
    category: list,
    thumbnail: z.string().optional(),
    lang: z.string().default('en'),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
