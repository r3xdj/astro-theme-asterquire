import { localPath, base } from '../lib/services.mjs';
import { t, site, feedLanguage } from '../lib/site';
import type { APIRoute } from 'astro';
import { presentation } from '../lib/presentation';
import { feed } from '../lib/identity';
import rss from '@astrojs/rss';
import { getPosts, liveSite } from '../lib/content';
import { publishTime } from '../lib/post-date';

export const GET: APIRoute = async ({ url }) => {
  const items = (await getPosts(false))
    .map(post => ({ post, time: publishTime(post.publishedAt) }))
    .filter(({ time }) => Number.isFinite(time))
    .sort((a, b) => b.time - a.time)
    .map(({ post, time }) => ({
      title: post.title,
      description: post.locked ? t.protectedFeed : post.description,
      link: localPath(post.url),
      pubDate: new Date(time),
      categories: [...new Set([...post.categories,...(post.tags || [])])],
    }));

  const defaults = {
    title: site.feedTitle || presentation.brand,
    description: site.feedDescription || site.description,
  };
  return rss({
    title: feed.title ?? defaults.title,
    description: feed.description || defaults.description || presentation.brand,
    site: new URL(base, import.meta.env.DEV ? url.origin : liveSite),
    items,
    customData: `<language>${feedLanguage}</language>`,
  });
};
