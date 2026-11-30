// @ts-check
import { defineConfig } from 'astro/config';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  site: 'https://warisradji.com',
  // Hexo served every page as /path/ (directory + index.html). Keep that shape
  // so every old URL, and every link pointing at one, still resolves.
  trailingSlash: 'always',
  build: { format: 'directory' },
  // Hexo-era listing pages that have no direct equivalent any more.
  redirects: {
    '/archives': '/',
    '/page/2': '/',
    '/page/3': '/',
  },
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [rehypeKatex],
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-dimmed' },
      wrap: false,
    },
  },
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
});
