import { t } from './site';
import { postTags } from './tags';
import { load } from 'cheerio/slim';
import { localPath, origin } from './services.mjs';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { penName } from './identity';
import { connectNotes } from './notes';
import { getCollection } from 'astro:content';
import { categoriesOf, isDraft } from './article-source.mjs';
import { poemAlignment } from './article-loader';
import { assetRoot, draftPreview, reservedSlugs } from './content-paths.mjs';
import { assetUrl, renderMarkdown } from './markdown.mjs';
import { categorySegments, categoryUrl, createLinkResolver, postUrl } from './site-links.mjs';
import { categoryOption, compareBranches } from './category-settings.mjs';

export { liveSite } from './content-paths.mjs';
export { categoryUrl } from './site-links.mjs';

export function categoryName(name: string) {
  return categoryOption([name]).label ?? (name === 'Fragments' ? t.pgNotes : name === 'Fiction' ? t.novels : name);
}

export interface Heading {
  id: string;
  level: number;
  text: string;
  labelHtml: string;
}

export interface Post {
  pinned?: boolean;
  novel?: { status: 'serial' | 'complete'; next?: string; scenes?: string[] };
  signature?: string;
  work?: { title: string; label?: string; creator?: string; links?: Record<string, string> };
  writtenAt?: string;
  poemAlign?: 'left' | 'center' | 'right';
  fragment?: 'postcard' | 'poem' | 'carousel' | 'photo' | 'essay';
  series?: string;
  order?: number;
  references?: string[];
  pendingChapter?: string;
  slug: string;
  url: string;
  title: string;
  date: string;
  publishedAt: string;
  description: string;
  categories: string[];
  tags?: string[];
  cover: string;
  minutes: number;
  words: number;
  html: string;
  headings: Heading[];
  draft: boolean;
  listed: boolean;
  locked?: { payloadUrl: string; prompt?: string };
}

// Resolve against the public deployment, not the dev server or the current request.
function shareImageUrl(src: string, slug: string) {
  if (!src || /^(?:data:|\/\/)|[\\\x00-\x1f]/i.test(src)) return;
  try {
    const url = new URL(src, new URL(postUrl(slug), origin));
    if (url.username || url.password || /\.svgz?$/i.test(url.pathname)) return;
    if (/^https:\/\//i.test(src)) return url.href;
    if (url.origin !== origin || /^[a-z][\w+.-]*:/i.test(src)) return;

    const file = decodeURIComponent(url.pathname);
    if (/[\\:\0]/.test(file) || file.split('/').includes('..') || !/\.(?:png|jpe?g|webp|gif|avif)$/i.test(file)) return;
    if (!statSync(join(assetRoot, file), { throwIfNoEntry: false })?.isFile()) return;
    url.pathname = localPath(url.pathname);
    return url.href;
  } catch {
    // A malformed URL or missing asset should not prevent trying the next image.
    return;
  }
}

export function postShareImage(post: Post) {
  if (post.draft || post.locked || !post.listed) return;
  const cover = shareImageUrl(post.cover, post.slug);
  if (cover) return cover;
  if (!post.html.includes('<img')) return;
  const body = load(post.html, {}, false);
  for (const image of body('img[src]').toArray()) {
    if (body(image).closest('[hidden], [aria-hidden="true"], [role="presentation"]').length) continue;
    const url = shareImageUrl(image.attribs.src, post.slug);
    if (url) return url;
  }
}

const previewingDrafts = import.meta.env.DEV && draftPreview;
const slugOf = (id: string) => id.split('/').at(-1)!;
const dateOf = (value: Date | string | undefined) => value instanceof Date ? value.toISOString() : value ?? '';

async function loadCatalog() {
  const [entries, protectedEntries] = await Promise.all([getCollection('articles'), getCollection('protectedArticles')]);
  const articles = entries.map(entry => ({
    ...entry, slug: slugOf(entry.id), draft: entry.id.startsWith('_drafts/') || isDraft(entry.data),
  })).filter(entry => previewingDrafts || !entry.draft);
  const catalog = [...articles, ...protectedEntries.map(entry => ({ ...entry, slug: entry.data.slug }))];
  const seen = new Set<string>();
  for (const { slug } of catalog) {
    const key = slug.toLowerCase().normalize('NFC');
    if (seen.has(key) || reservedSlugs.has(key)) throw new Error('Duplicate or reserved article URL: ' + slug);
    seen.add(key);
  }
  const paths = catalog.flatMap(({ slug, data }) => {
    const categories = categoriesOf(data.categories);
    return [postUrl(slug), ...categories.map((_: string, index: number) => categoryUrl(categories.slice(0, index + 1)))];
  });
  return { articles, protectedEntries, resolveLink: createLinkResolver(paths) };
}

let catalog: ReturnType<typeof loadCatalog> | undefined;
const getCatalog = () => catalog ??= loadCatalog();

export async function getLinkResolver() {
  return (await getCatalog()).resolveLink;
}

async function renderPosts(): Promise<Post[]> {
  const { articles, protectedEntries, resolveLink } = await getCatalog();
  const posts: Post[] = articles.map(({ slug, data, body = '', draft }) => {
    // Replace only the legacy hand-written directory, keeping the Markdown intact.
    const directory = data.series ? body.match(/^\s*# 系列文章目錄\n\n(?:第[一二三]篇：\[[^\n]+\n)+/) : null;
    const pendingChapter = directory?.[0].match(/\[([^\]]+)\]\(#系列文章目錄\)：撰寫中/)?.[1];
    if (directory) body = body.slice(directory[0].length);
    const text = body.replace(/\$\$[\s\S]*?\$\$/g, '').replace(/```[\s\S]*?```/g, '');
    const han = text.match(/\p{Script=Han}/gu)?.length ?? 0;
    const tokens = text.match(/[A-Za-z0-9]+/g)?.length ?? 0;
    const minutes = Math.max(1, Math.ceil(han / 280 + tokens / 210));
    const publishedAt = dateOf(data.date);
    return {
      pinned: data.pinned, novel: data.novel, work: data.work, writtenAt: data.writtenAt,
      signature: data.fragment === 'poem' || data.fragment === 'essay' ? penName : undefined,
      fragment: data.fragment, tags: postTags(data.tags),
      poemAlign: poemAlignment('poemAlign' in data ? data.poemAlign : undefined, slug),
      series: data.series, order: data.order, pendingChapter,
      slug, minutes, words: han + tokens, draft, listed: true, url: postUrl(slug), title: data.title, publishedAt,
      description: data.description ?? '', date: publishedAt.slice(0, 10), categories: categoriesOf(data.categories),
      cover: assetUrl(slug, data.cover), ...renderMarkdown(body, slug, resolveLink, (src: string) =>
        src.startsWith(postUrl(slug)) && !existsSync(join(assetRoot, decodeURIComponent(src.split(/[?#]/)[0])))),
    };
  });
  for (const { id, data } of protectedEntries) {
    const publishedAt = dateOf(data.date);
    posts.push({
      pinned: data.pinned, slug: data.slug, url: postUrl(data.slug), title: data.title, publishedAt, date: publishedAt.slice(0, 10),
      description: t.password, categories: categoriesOf(data.categories),
      cover: '', minutes: 0, words: 0, html: '', headings: [], draft: false, listed: data.listed,
      locked: { payloadUrl: `/_locked/${id}.json`, prompt: data.prompt },
    });
  }
  connectNotes(posts);
  return posts.sort(comparePosts);
}

function comparePosts(a: Post, b: Post) {
  return Number(b.draft) - Number(a.draft) || b.date.localeCompare(a.date) ||
    a.title.localeCompare(b.title, 'zh-Hant');
}

let renderedPosts: ReturnType<typeof renderPosts> | undefined;
export const getRoutedPosts = () => renderedPosts ??= renderPosts();

export async function getPosts(includeDrafts = previewingDrafts) {
  return (await getRoutedPosts()).filter(post => post.listed && (includeDrafts || !post.draft));
}

export interface Topic {
  names: string[];
  name: string;
  path: string;
  url: string;
  posts: Post[];
}

export async function getCategories(): Promise<Topic[]> {
  const groups = new Map<string, Topic>();
  const routes = new Map<string, string>();
  for (const post of await getPosts()) {
    const paths = post.categories.map((_, index) => post.categories.slice(0, index + 1));
    for (const names of paths) {
      const route = categorySegments(names).join('/');
      const key = route.normalize('NFC').toLowerCase();
      const previous = routes.get(key);
      if (previous && previous !== names.join('/')) throw new Error(`分類網址重複：${previous}、${names.join('/')} → ${route}`);
      routes.set(key, names.join('/'));
      if (!groups.has(route)) groups.set(route, {
        names, name: names.at(-1)!, path: route, url: categoryUrl(names), posts: [],
      });
      groups.get(route)!.posts.push(post);
    }
  }
  return [...groups.values()].sort((a, b) => compareBranches(a.names,b.names));
}
