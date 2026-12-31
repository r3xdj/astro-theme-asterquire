import { z } from 'zod';
import raw from './services.json' with { type: 'json' };

const siteUrl = z.url({protocol:/^https?$/}).refine(value => {
  const url = new URL(value);
  return !url.username && !url.password && !url.search && !url.hash && url.pathname === '/';
}, 'Use an origin for siteUrl. Set the subdirectory in base.');
const basePath = z.string().regex(/^\/(?:[A-Za-z0-9_-]+\/)*$/);
const id = z.string().regex(/^[A-Za-z0-9_=-]*$/);
const giscus = z.object({
  repo: z.string().regex(/^(?:[A-Za-z0-9-]+\/[\w.-]+)?$/),
  repoId: id, categoryId: id,
  lang: z.enum(['zh-TW','en','auto']),
  mapping: z.enum(['pathname','title','url']),
}).refine(({repo,repoId,categoryId}) => !!repo === !!repoId && !!repoId === !!categoryId,
  'Set all three Giscus identifiers or leave them all empty.');
export const serviceSchema = z.object({
  siteUrl,
  base: basePath,
  icon: z.string().regex(/^\/(?!\/)[^\\<>"\s]+$/),
  contributions: z.union([z.literal(''), z.url({protocol:/^https$/}).refine(url => url.includes('{theme}'))]),
  giscus,
  readerKey: z.string().min(1).optional(),
  themeKey: z.string().min(1).optional(),
});
export const services = serviceSchema.parse(raw);
export const origin = new URL(siteUrl.parse(process.env.SITE_URL || services.siteUrl)).origin;
export const base = basePath.parse(process.env.SITE_BASE || services.base);
export const localPath = path => base === '/' || !/^\/(?!\/)/.test(path) ? path : base + path.slice(1);
export const routePath = path => path.startsWith(base) ? '/' + path.slice(base.length) : path;
services.themeKey ??= 'asterquire-theme:' + base;
services.readerKey ??= 'asterquire:reader:' + base + ':';
