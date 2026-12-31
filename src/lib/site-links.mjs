import site from './site.json' with {type:'json'};
import { liveSite, reservedSlugs } from './content-paths.mjs';
import { categoryOption } from './category-settings.mjs';

export const postUrl = slug => '/' + slug.split('/').map(encodeURIComponent).join('/') + '/';
export const categorySlug = name => name === 'C++' ? 'C-plus-plus' : name.trim().replace(/\s+/g, '-');
export const categorySegments = names => names.map((name, i) =>
  categoryOption(names.slice(0, i + 1)).slug ?? categorySlug(name));
export const categoryUrl = names => '/categories/' + categorySegments(names).map(encodeURIComponent).join('/') + '/';

export function createLinkResolver(urls) {
  const routes = new Map([...urls].map(url => [decodeURIComponent(url).replace(/\/$/, ''), url]));
  return href => {
    const legacy = href.startsWith(liveSite + '/');
    if (!legacy && (!href.startsWith('/') || href.startsWith('//'))) return href;
    const [, pathname, suffix] = /^(\/[^?#]*)(.*)$/.exec(legacy ? href.slice(liveSite.length) : href) ?? [];
    if (!pathname) return href;
    let decoded;
    try { decoded = decodeURIComponent(pathname).replace(/\/$/, ''); } catch { return href; }
    if (!site.tags && /^\/tags(?:\/|$)/.test(decoded)) return '/categories/' + suffix;
    const current = decoded.replace(/^\/\d{4}\/\d{2}\/\d{2}(?=\/)/, '');
    if (routes.has(current)) return routes.get(current) + suffix;
    if (current !== decoded) return liveSite + postUrl(current.slice(1)) + suffix;
    if (!decoded || /^\/(?:img|games|archives)(?:\/|$)/.test(decoded) || reservedSlugs.has(decoded.slice(1))) {
      return pathname + suffix;
    }
    return href;
  };
}
