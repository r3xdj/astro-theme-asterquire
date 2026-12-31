import path from 'node:path';
import { existsSync, readdirSync } from 'node:fs';

export const projectRoot = process.cwd();
export const devBuild = process.env.BLOG_DEV_BUILD === '1';
export const draftPreview = devBuild && process.env.BLOG_PREVIEW_DRAFTS === '1';
export const developmentOutput = draftPreview ? '.astro/blog-drafts' : '.astro/blog-dev';
export const publicDir = devBuild ? `${developmentOutput}-assets` : '.generated-assets';
export const assetRoot = path.join(projectRoot, publicDir);
export const sourceRoot = path.join(projectRoot, 'source');
export const protectedRoot = path.join(sourceRoot, '_protected');
export const protectedManifest = `${devBuild ? developmentOutput : '.astro/blog-build'}-protected.json`;
export const reservedSlugs = new Set([
  'library', 'about', 'projects', 'links', 'goals', 'resources', 'map', 'archives', 'categories', 'tags', '404', 'stickies',
]);
// An HTML bundle is copied after rendering. Do not silently replace a post at
// the same URL. Match case-insensitively on all platforms, including Linux CI.
const pages = path.join(sourceRoot, 'public');
if (existsSync(pages)) {
  for (const entry of readdirSync(pages, { withFileTypes: true })) {
    if (entry.isFile() && /\.html$/i.test(entry.name)) {
      reservedSlugs.add(entry.name.slice(0, -5).toLowerCase().normalize('NFC'));
    } else if (entry.isDirectory() && existsSync(path.join(pages, entry.name, 'index.html'))) {
      reservedSlugs.add(entry.name.toLowerCase().normalize('NFC'));
    }
  }
}
export { origin as liveSite } from './services.mjs';
