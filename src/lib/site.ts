import { getCollection, type CollectionEntry } from 'astro:content';

export const SITE = {
  name: 'Waris Radji',
  url: 'https://warisradji.com',
  title: 'Waris Radji — PhD student in reinforcement learning',
  description:
    'Waris Radji is a PhD student in reinforcement learning at Inria (Scool team), working on exploration, lower bounds, goal-conditioned RL and fast JAX environments. Papers, open-source code and writing.',
  role: 'PhD student in reinforcement learning',
  affiliation: 'Inria, Scool team',
  affiliationUrl: 'https://team.inria.fr/scool/',
  ogImage: '/og.png',
  xHandle: '@riiswax',
  links: {
    scholar: 'https://scholar.google.com/citations?hl=en&user=cgHgd_gAAAAJ',
    github: 'https://github.com/riiswa',
    linkedin: 'https://www.linkedin.com/in/warisr/',
    x: 'https://x.com/riiswax',
    instagram: 'https://www.instagram.com/riiswa/',
    ris: '/ris/',
    cv: '/resume/',
  },
} as const;

export type Post = CollectionEntry<'posts'>;

export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** view-transition-name linking a post's title in lists to its page header. */
export const titleTransition = (post: Post) => `view-transition-name: t-${post.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * The Hexo permalink: /:year/:month/:day/:title/
 * Front-matter dates carry no time zone, so they parse as UTC and the UTC
 * calendar day is the one Hexo printed when it built on a UTC runner.
 */
export function postUrl(post: Post): string {
  const d = post.data.date;
  return `/${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}/${post.id}/`;
}

/** Hexo's slugize: separators become '-', case is kept (/tags/social-network/, /categories/Data-Science/). */
export function slugize(s: string): string {
  return s
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'<>,.?/]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatDate(d: Date, lang = 'en'): string {
  return d.toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function readingTime(body = ''): number {
  const text = body.replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>/g, ' ');
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

/** First paragraph of plain prose, for meta descriptions. */
export function excerpt(body = '', max = 160): string {
  const para =
    body
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .find((p) => p && !/^(#|>|<|!\[|```|\||-|\*)/.test(p)) ?? '';
  const plain = para
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= max) return plain;
  return plain.slice(0, plain.lastIndexOf(' ', max - 1)) + '…';
}

export function description(post: Post): string {
  return post.data.description ?? excerpt(post.body);
}
