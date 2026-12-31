import { localPath } from '../lib/services.mjs';
import { site as config, feedLanguage } from '../lib/site';
import type { APIRoute } from 'astro';
import { presentation } from '../lib/presentation';
import { getPosts, liveSite } from '../lib/content';
import { articleAuthor, feed } from '../lib/identity';
import { esc } from '../lib/markdown.mjs';
import { publishTime } from '../lib/post-date';

export const GET: APIRoute = async ({ site, url }) => {
  const origin = import.meta.env.DEV ? url.origin : site?.origin ?? liveSite;
  const posts = (await getPosts(false)).map(post => ({ post, time: publishTime(post.publishedAt) }))
    .filter(({ time }) => Number.isFinite(time)).sort((a, b) => b.time - a.time);
  const iso = (time: number) => new Date(time).toISOString();
  const feedUrl = esc(new URL(localPath('/atom.xml'), origin).href);
  const entries = posts.map(({ post, time }) => {
    const entryUrl = esc(new URL(localPath(post.url), origin).href);
    return `<entry><title>${esc(post.title)}</title><id>${entryUrl}</id><link href="${entryUrl}"/>` +
      `<updated>${iso(time)}</updated><summary>${esc(post.description)}</summary></entry>`;
  });
  const title = feed.title ? `<title>${esc(feed.title)}</title><id>` : `<title>${esc(config.feedTitle || presentation.brand)}</title><id>`;
  const description = feed.description || config.feedDescription || config.description;
  const subtitle = description ? `<subtitle>${esc(description)}</subtitle>` : '';
  const channelAuthor = esc(config.feedAuthor);
  const author = `<author><name>${feed.author ? esc(feed.author) : channelAuthor || esc(articleAuthor)}</name></author>`;
  const xml = `<?xml version="1.0" encoding="utf-8"?><feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${feedLanguage}">` +
    `${title}${feedUrl}</id><link href="${feedUrl}" rel="self"/>` +
    `<updated>${iso(posts[0]?.time ?? 0)}</updated>${subtitle}${author}${entries.join('')}</feed>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' } });
};
