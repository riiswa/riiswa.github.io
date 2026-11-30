import type { APIRoute } from 'astro';
import { SITE, getPosts, postUrl } from '../lib/site';
import { scholar } from '../lib/publications';

// Kept at /sitemap.xml, the path already submitted to search engines.
// Tag and category pages are noindex, so they stay out.
export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const latest = posts[0]?.data.updated ?? posts[0]?.data.date;
  const urls = [
    { loc: '/', lastmod: latest },
    { loc: '/research/', lastmod: new Date(scholar.updated) },
    ...posts.map((p) => ({ loc: postUrl(p), lastmod: p.data.updated ?? p.data.date })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${new URL(u.loc, SITE.url).href}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod.toISOString().slice(0, 10)}</lastmod>` : ''}
  </url>`,
  )
  .join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
