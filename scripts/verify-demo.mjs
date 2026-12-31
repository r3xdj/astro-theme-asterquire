import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { load } from 'cheerio/slim'
import pkg from '../package.json' with {type:'json'}
import { base, origin } from '../src/lib/services.mjs'

const read = file => fs.readFileSync(path.join('dist',file),'utf8')
const missing = load(read('404.html'))
assert.match(missing('meta[name=robots]').attr('content'),/noindex/)
assert.equal(missing('[rel=canonical]').length,0)
const home = load(read('index.html'))
assert.equal(home('html').attr('lang'),'zh-TW')
assert.equal(home('.footer-credit a').last().text(),'Asterquire Theme v'+pkg.asterquire.version)
assert.equal(home('.footer-credit a').last().attr('href'),'https://github.com/r3xdj/astro-theme-asterquire')
assert.equal(home('[data-design-studio], [data-giscus], [data-contribution-player]').length,0)
assert(home('[data-article-results] .entry').length > 1)
assert(read('polar-paper/index.html').includes('katex'))
assert(read('clock-dots/index.html').includes('code-toolbar'))
assert(read('library/collections/before-dawn/index.html').includes('留白'))
assert(read('map/index.html').includes('data-relation="series"'))
assert(read('rss.xml').includes(origin+base+'polar-paper/'))
assert(read('atom.xml').includes(origin+base+'clock-dots/'))
assert(read('sitemap-0.xml').includes(origin+base+'library/'))
assert(read('pagefind/pagefind.js').length > 0)
assert(read('vendor/NOTICE.txt').includes('Open Font License'))
for(const file of fs.readdirSync('dist',{recursive:true})) {
  assert(!/(?:\.map$|\.post-passwords|_drafts|_protected|library[\\/]preview|_locked)/i.test(file),file)
  if (!file.endsWith('.html')) continue
  const $ = load(read(file))
  $('a[href], img[src], link[href], script[src]').each((_,node) => {
    const link = node.attribs.href || node.attribs.src
    if (!link?.startsWith('/')) return
    assert(link.startsWith(base),file+' → '+link)
    const local = decodeURIComponent(new URL(link,origin).pathname).slice(base.length)
    assert(fs.existsSync(path.join('dist',local,!local || local.endsWith('/') ? 'index.html' : '')),file+' → '+link)
  })
}
console.log('Static routes, content, notices, feeds and local links verified.')
