import type { APIRoute } from 'astro';
import { render } from 'astro:content';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { SITE, description, getPosts, postUrl } from '../lib/site';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Same path and format as the Hexo feed, so existing subscribers keep working.
export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const container = await AstroContainer.create();
  const abs = (html: string) => html.replace(/(src|href)="\/(?!\/)/g, `$1="${SITE.url}/`);

  const entries = await Promise.all(
    posts.slice(0, 20).map(async (post) => {
      const url = new URL(postUrl(post), SITE.url).href;
      const { Content } = await render(post);
      const html = abs(await container.renderToString(Content));
      const updated = (post.data.updated ?? post.data.date).toISOString();
      return `  <entry>
    <title>${esc(post.data.title)}</title>
    <link href="${url}"/>
    <id>${url}</id>
    <published>${post.data.date.toISOString()}</published>
    <updated>${updated}</updated>
    <summary>${esc(description(post))}</summary>
    <content type="html">${esc(html)}</content>
${post.data.category.map((c) => `    <category term="${esc(c)}"/>`).join('\n')}
${post.data.tags.map((t) => `    <category term="${esc(t)}"/>`).join('\n')}
  </entry>`;
    }),
  );

  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(SITE.name)}</title>
  <subtitle>${esc(SITE.description)}</subtitle>
  <link href="${SITE.url}/atom.xml" rel="self"/>
  <link href="${SITE.url}/"/>
  <updated>${(posts[0]?.data.updated ?? posts[0]?.data.date ?? new Date()).toISOString()}</updated>
  <id>${SITE.url}/</id>
  <author><name>${esc(SITE.name)}</name><uri>${SITE.url}</uri></author>
${entries.join('\n')}
</feed>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
