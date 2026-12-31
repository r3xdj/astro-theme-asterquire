import { defineMiddleware } from 'astro:middleware'
import { disabledRoute } from './lib/page-policy.mjs'
import { base, localPath, routePath } from './lib/services.mjs'
import { load } from 'cheerio/slim'

// Keep content links independent of the deployment path, including rendered Markdown.
// Astro already prefixes the generated bundles and Pagefind sets its own bundle-path.
export const onRequest = defineMiddleware(async ({ url, redirect }, next) => {
  if (disabledRoute(routePath(url.pathname))) return redirect(base + '#articles', 302)
  const response = await next()
  if (base === '/' || !response.headers.get('content-type')?.includes('text/html')) return response
  const $ = load(await response.text(), { xml: { xmlMode: false, decodeEntities: false } })
  for (const name of ['href','src','poster','action','data-locked-post','data-page-base','data-post-url','data-light','data-dark']) {
    $('[' + name + ']').each((_, element) => {
      if (!('attribs' in element)) return
      const current = element.attribs[name]
      if (!current.startsWith(base + '_astro/')) element.attribs[name] = localPath(current)
    })
  }
  const cssURLs = (css: string) => css.replace(/url\((['"]?)\/(?!\/)/g, (_, quote) => 'url(' + quote + base)
  $('[style]').each((_, node) => { node.attribs.style = cssURLs(node.attribs.style) })
  $('style').each((_, node) => { $(node).text(cssURLs($(node).text())) })
  const headers = new Headers(response.headers)
  headers.delete('content-length')
  return new Response($.html(), { status: response.status, headers })
})
