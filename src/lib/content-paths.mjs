import path from 'node:path';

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
export { origin as liveSite } from './services.mjs';
