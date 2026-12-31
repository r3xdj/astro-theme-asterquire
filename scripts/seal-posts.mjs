import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { isDraft, categoriesOf, protectedArticles, readArticle } from '../src/lib/article-source.mjs';
import { assetRoot, protectedManifest, protectedRoot, liveSite } from '../src/lib/content-paths.mjs';
import { renderMarkdown } from '../src/lib/markdown.mjs';
import { sealHtml } from '../src/lib/protected-post.mjs';
import { categoryUrl, createLinkResolver, postUrl } from '../src/lib/site-links.mjs';

const mediaTypes = { '.png': 'image/png', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

function embedImages(html, entry) {
  const folder = entry.listed ? entry.file.slice(0, -3) : path.dirname(entry.file);
  const route = postUrl(entry.slug);
  const dataUrls = new Map();
  return html.replace(/(<(?:img|a)\b[^>]*?\b(?:src|href)\s*=\s*)(["'])([^"']+)\2/gi,
    (tag, prefix, quote, value) => {
      const url = new URL(value.replaceAll('&amp;', '&'), liveSite + route);
      if (url.origin !== liveSite) return tag;
      const pathname = decodeURIComponent(url.pathname);
      const root = '/' + entry.slug + '/';
      const offset = pathname.indexOf(root);
      if (offset < 0 || (offset > 0 && !/^\/\d{4}\/\d{2}\/\d{2}$/.test(pathname.slice(0, offset)))) return tag;
      const relative = pathname.slice(offset + root.length);
      const mime = mediaTypes[path.extname(relative).toLowerCase()];
      if (!mime) return tag;
      const file = path.resolve(folder, relative);
      if (!file.startsWith(folder + path.sep) || !existsSync(file)) throw new Error('Protected image missing in: ' + entry.relative);
      if (!dataUrls.has(file)) dataUrls.set(file, `data:${mime};base64,${readFileSync(file).toString('base64')}`);
      return prefix + quote + dataUrls.get(file) + quote;
    });
}

export async function sealProtectedPosts(publicEntries) {
  const entries = [...protectedArticles()].map(entry => ({ ...entry, ...readArticle(entry.file) })).filter(({data}) => !isDraft(data));
  const manifest = [];
  if (entries.length) {
    let passwords;
    try {
      passwords = JSON.parse(readFileSync(path.join(protectedRoot, '.post-passwords.json'), 'utf8'));
    } catch {
      throw new Error('Missing or invalid source/_protected/.post-passwords.json.');
    }
    const paths = [...publicEntries, ...entries].flatMap(({ slug, data }) => {
      const categories = categoriesOf(data.categories);
      return [postUrl(slug), ...categories.map((_, index) => categoryUrl(categories.slice(0, index + 1)))];
    });
    const resolveLink = createLinkResolver(paths);
    const usedSlugs = new Set(publicEntries.map(({ slug }) => slug.toLowerCase()));
    const publicRoot = path.join(assetRoot, '_locked');
    mkdirSync(publicRoot, { recursive: true });

    for (const entry of entries.sort((a, b) => a.slug.localeCompare(b.slug))) {
      const { slug, data, body } = entry;
      if (usedSlugs.has(slug.toLowerCase())) throw new Error('Duplicate article URL: ' + slug);
      usedSlugs.add(slug.toLowerCase());
      const password = passwords && Object.hasOwn(passwords, slug) ? passwords[slug] : undefined;
      if (typeof password !== 'string' || !password) throw new Error('Missing password for: ' + slug);
      if ('password' in data) throw new Error('Move the front matter password to .post-passwords.json: ' + entry.relative);
      const id = createHash('sha256').update(slug).digest('hex').slice(0, 24);
      const { html } = renderMarkdown(body, slug, resolveLink);
      const bundle = await sealHtml(embedImages(html, entry), password);
      writeFileSync(path.join(publicRoot, `${id}.json`), JSON.stringify(bundle));
      manifest.push({ id, slug, pinned: data.pinned === true || undefined, listed: entry.listed, title: data.title, date: data.date,
        categories: categoriesOf(data.categories), prompt: typeof data.message === 'string' && !data.message.includes(password) ? data.message : undefined });
    }
  }
  mkdirSync(path.dirname(protectedManifest), { recursive: true });
  writeFileSync(protectedManifest, JSON.stringify(manifest));
}
