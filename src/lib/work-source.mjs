import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { readArticle, isDraft, isProtected } from './article-source.mjs';
import { sourceRoot, reservedSlugs, devBuild } from './content-paths.mjs';

// Only actual volume membership can release a manuscript and its media.
// Asterquire's local preview mirror also needs access to unbound manuscripts.
export function* workSources() {
  const manifest = join(sourceRoot, '_collections/library.json');
  const books = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')).books : [];
  const studio = devBuild && process.env.ASTERQUIRE_LIBRARY === '1';
  const visible = new Set(
    books
      .filter((b) => b.visibility === 'public')
      .flatMap((b) => b.sections.flatMap((p) => p.works.filter((w) => !w.hidden).map((w) => w.slug))),
  );
  const seen = new Set();
  for (const genre of ['poetry', 'essays', 'fiction']) {
    const dir = join(sourceRoot, '_works', genre);
    if (!existsSync(dir)) continue;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.md') || /^[._]/.test(entry.name)) continue;
      const slug = basename(entry.name, '.md');
      const key = slug.toLowerCase().normalize('NFC');
      if (seen.has(key) || reservedSlugs.has(key) || !/^[\p{L}\p{N}][\p{L}\p{N}\p{M}_-]*$/u.test(slug))
        throw Error('文庫作品代號重複或無效 · ' + slug);
      seen.add(key);
      if (!studio && !visible.has(slug)) continue;
      const file = join(dir, entry.name);
      const { data, body } = readArticle(file);
      if (isProtected(data)) throw Error('作品集限定不支援密碼欄位 · ' + slug);
      if (isDraft(data) && !studio) continue;
      if (!String(data.title ?? '').trim()) throw Error('文庫作品缺少標題 · ' + slug);
      yield { file, slug, data, body, genre };
    }
  }
}
