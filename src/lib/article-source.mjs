import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { protectedRoot } from './content-paths.mjs';

// Keep dates as strings in both article frontmatter and the sticky board.
export function readYaml(text) {
  return yaml.load(text, { schema: yaml.JSON_SCHEMA });
}

export function readArticle(file) {
  const text = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const header = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
  if (!header) throw new Error('Missing front matter: ' + file);
  return { data: readYaml(header[1]), body: text.slice(header[0].length) };
}

export function* markdownFiles(directory) {
  if (!existsSync(directory)) return;
  for (const entry of readdirSync(directory, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const file = path.join(entry.parentPath, entry.name);
    const relative = path.relative(directory, file);
    if (relative.split(path.sep).some(part => /^[._]/.test(part))) continue;
    yield { file, relative, slug: path.basename(entry.name, '.md') };
  }
}

export function* protectedArticles() {
  for (const entry of markdownFiles(path.join(protectedRoot, '_posts'))) {
    yield { ...entry, listed: true };
  }
  for (const entry of markdownFiles(protectedRoot)) {
    if (path.basename(entry.relative) !== 'index.md' || entry.relative === 'index.md') continue;
    const slug = path.dirname(entry.relative).split(path.sep).join('/');
    yield { ...entry, slug, listed: false };
  }
}

export const isDraft = data => Boolean(data.draft) || data.published === false;
export const isProtected = data => data.password != null || Boolean(data.encrypt);
export const categoriesOf = value => Array.isArray(value) ? value : value ? [value] : [];
