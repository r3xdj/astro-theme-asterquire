import { base, routePath } from './src/lib/services.mjs';
import settings from './src/lib/site.json' with {type:'json'};
import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import { disabledRoute } from './src/lib/page-policy.mjs';
import sitemap from '@astrojs/sitemap';
import pagefind from 'astro-pagefind';
import { devBuild, draftPreview, developmentOutput, liveSite, protectedManifest, publicDir } from './src/lib/content-paths.mjs';

const outDir = devBuild ? developmentOutput : './dist';

let lockedPaths;
function includeInSitemap(page) {
  const path = decodeURIComponent(routePath(new URL(page).pathname));
  if (path === '/stickies/') return false;
  if (path.startsWith('/library/collections/')) return false;
  lockedPaths ??= new Set(Object.values(JSON.parse(readFileSync(protectedManifest, 'utf8')))
    .map(({ slug }) => '/' + slug + '/'));
  return !disabledRoute(path) && !lockedPaths.has(path) && !/^\/(?:map\/(?:series|knowledge)|404(?:\.html)?|(?:archives\/)?page\/\d+)(?:\/|$)/.test(path);
}

export default defineConfig({
  output: 'static',
  site: liveSite, base,
  outDir,
  redirects: {
    ...(!settings.tags ? { '/tags': base + 'categories/' } : {}),
  },
  server: { host: draftPreview ? '127.0.0.1' : false },
  integrations: [
    pagefind({ indexConfig: { excludeSelectors: ['.katex-html', 'annotation', '.novel[data-season]'] } }),
    sitemap({ filter: includeInSitemap }),
  ],
  markdown: { syntaxHighlight: false },
  vite: {
    build: { outDir },
    // Studio links node_modules into its isolated preview. Keep font and
    // stylesheet URLs inside that mirror without widening Vite's file access.
    resolve: { preserveSymlinks: devBuild || process.env.ASTERQUIRE_LIBRARY === '1' },
    server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.astro/**', '**/_posts/**', '**/_drafts/**', '**/_works/**', '**/_demo/**', '**/src/lib/appearance.json', '**/_protected/**', '**/source/stickies/**'] } },
  },
  devToolbar: { enabled: false },
  trailingSlash: 'always',
  publicDir,
});
