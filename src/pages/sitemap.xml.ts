import { localPath } from '../lib/services.mjs';
import type { APIRoute } from 'astro';
import { liveSite } from '../lib/content-paths.mjs';
import { esc } from '../lib/markdown.mjs';

export const GET: APIRoute = ({ site }) => new Response(
  '<?xml version="1.0" encoding="utf-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
  `<sitemap><loc>${esc(new URL(localPath('/sitemap-0.xml'), site ?? liveSite).href)}</loc></sitemap></sitemapindex>`,
  { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
);
